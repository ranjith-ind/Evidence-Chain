import { prisma } from './db.service'
import { UserRole, CaseStatus, EvidenceStatus, VerificationResult } from '@prisma/client'

export const DEFAULT_DEV_WALLET = 'PYCHHLOG5JWKMWANTUYGDBHCPTOIBZ7VXWUKSLVMAIJL6DJGIEFOJICZZI'

export class DatabaseEvidenceService {
  /**
   * Ensure seed user exists for unauthenticated development wallet identities.
   */
  public static async ensureUser(walletAddress = DEFAULT_DEV_WALLET, role = UserRole.INVESTIGATOR) {
    const existing = await prisma.user.findUnique({
      where: { walletAddress },
    })

    if (existing) return existing

    return prisma.user.create({
      data: {
        walletAddress,
        role,
      },
    })
  }

  /**
   * Create a new legal / forensic investigation Case.
   */
  public async createCase(
    caseNumber: string,
    title: string,
    description?: string,
    createdByWallet = DEFAULT_DEV_WALLET,
  ) {
    const user = await DatabaseEvidenceService.ensureUser(createdByWallet)

    const newCase = await prisma.case.create({
      data: {
        caseNumber: caseNumber.trim(),
        title: title.trim(),
        description: description?.trim(),
        createdBy: user.id,
        status: CaseStatus.OPEN,
      },
    })

    await this.logAudit('CASE_CREATED', createdByWallet, undefined, {
      caseId: newCase.id,
      caseNumber: newCase.caseNumber,
    })

    return newCase
  }

  /**
   * Find a case by ID or caseNumber.
   */
  public async getCaseByNumberOrId(caseIdOrNumber: string) {
    if (!caseIdOrNumber) return null

    // Check by ID first
    let foundCase = await prisma.case.findUnique({
      where: { id: caseIdOrNumber },
      include: { evidence: true, creator: true },
    })

    // If not found, check by caseNumber
    if (!foundCase) {
      foundCase = await prisma.case.findUnique({
        where: { caseNumber: caseIdOrNumber },
        include: { evidence: true, creator: true },
      })
    }

    return foundCase
  }

  /**
   * List all active cases.
   */
  public async listCases() {
    return prisma.case.findMany({
      orderBy: { createdAt: 'desc' },
      include: { evidence: true, creator: true },
    })
  }

  /**
   * Step 1: Create Prepared Evidence Row (PREPARED state).
   * STRICT REQUIREMENT: Requires an existing Case in PostgreSQL. If Case is missing, throws 'CASE_NOT_FOUND'.
   */
  public async createPreparedEvidence(data: {
    evidenceId: string
    caseId: string
    fileName: string
    mimeType: string
    fileSize: number
    sha256Hash: string
    ipfsCid: string
    uploaderAddress?: string
  }) {
    const targetCase = await this.getCaseByNumberOrId(data.caseId)
    if (!targetCase) {
      const err = new Error(`CASE_NOT_FOUND: Case '${data.caseId}' does not exist in database`)
      ;(err as any).statusCode = 404
      throw err
    }

    const uploaderAddr = data.uploaderAddress || DEFAULT_DEV_WALLET
    const user = await DatabaseEvidenceService.ensureUser(uploaderAddr)

    const evidenceRow = await prisma.evidence.create({
      data: {
        evidenceId: data.evidenceId,
        caseId: targetCase.id,
        fileName: data.fileName,
        mimeType: data.mimeType,
        fileSize: data.fileSize,
        sha256Hash: data.sha256Hash,
        ipfsCid: data.ipfsCid,
        status: EvidenceStatus.PREPARED,
        uploaderAddress: uploaderAddr,
        uploaderUserId: user.id,
      },
    })

    await this.logAudit('EVIDENCE_PREPARED', uploaderAddr, evidenceRow.evidenceId, {
      caseId: targetCase.id,
      caseNumber: targetCase.caseNumber,
      ipfsCid: data.ipfsCid,
      sha256Hash: data.sha256Hash,
    })

    return evidenceRow
  }

  /**
   * Get evidence record by unique evidenceId.
   */
  public async getEvidenceByEvidenceId(evidenceId: string) {
    return prisma.evidence.findUnique({
      where: { evidenceId },
      include: { case: true, verifications: true, auditLogs: true },
    })
  }

  /**
   * Step 2: Update Evidence Row upon successful Algorand smart contract registration.
   */
  public async markEvidenceRegistered(evidenceId: string, registrationTxId: string) {
    const updated = await prisma.evidence.update({
      where: { evidenceId },
      data: {
        status: EvidenceStatus.REGISTERED,
        registrationTxId,
        registeredAt: new Date(),
      },
    })

    await this.logAudit('EVIDENCE_REGISTERED', updated.uploaderAddress, evidenceId, {
      registrationTxId,
      status: 'REGISTERED',
    })

    return updated
  }

  /**
   * Step 3: Record Read-Only Evidence Verification Result in PostgreSQL.
   */
  public async recordVerification(data: {
    evidenceId: string
    calculatedHash: string
    registeredHash: string
    result: 'AUTHENTIC' | 'TAMPERED'
    verifierAddress?: string
    requestSource?: string
  }) {
    const verifierAddr = data.verifierAddress || DEFAULT_DEV_WALLET

    const record = await prisma.verificationRecord.create({
      data: {
        evidenceId: data.evidenceId,
        calculatedHash: data.calculatedHash,
        registeredHash: data.registeredHash,
        result: data.result === 'AUTHENTIC' ? VerificationResult.AUTHENTIC : VerificationResult.TAMPERED,
        verifierAddress: verifierAddr,
        requestSource: data.requestSource || 'API_ENDPOINT',
      },
    })

    await this.logAudit('VERIFICATION_PERFORMED', verifierAddr, data.evidenceId, {
      result: data.result,
      calculatedHash: data.calculatedHash,
      registeredHash: data.registeredHash,
    })

    return record
  }

  /**
   * Log application-level audit event in PostgreSQL.
   */
  public async logAudit(
    action: string,
    actorAddress: string,
    evidenceId?: string,
    metadata?: any,
  ) {
    return prisma.auditLog.create({
      data: {
        action,
        actorAddress,
        evidenceId,
        metadata: metadata ? metadata : undefined,
      },
    })
  }

  /**
   * Compute real dashboard metrics from PostgreSQL.
   */
  public async getStats() {
    const totalCases = await prisma.case.count()
    const totalEvidence = await prisma.evidence.count()
    const registeredEvidence = await prisma.evidence.count({ where: { status: EvidenceStatus.REGISTERED } })
    const preparedEvidence = await prisma.evidence.count({ where: { status: EvidenceStatus.PREPARED } })
    const authenticVerifications = await prisma.verificationRecord.count({ where: { result: VerificationResult.AUTHENTIC } })
    const tamperedVerifications = await prisma.verificationRecord.count({ where: { result: VerificationResult.TAMPERED } })

    return {
      totalCases,
      totalEvidence,
      registeredEvidence,
      preparedEvidence,
      authenticVerifications,
      tamperedVerifications,
    }
  }
}
