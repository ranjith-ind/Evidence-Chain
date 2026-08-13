import crypto from 'crypto'
import { HasherService } from '../utils/hashing.service'
import { getIpfsService } from './ipfs.service'
import { DatabaseEvidenceService } from './database-evidence.service'
import { EvidenceRegistryService } from './evidence-registry.service'

export class EvidenceService {
  private registryService: EvidenceRegistryService
  private dbService: DatabaseEvidenceService

  constructor(
    registryService = new EvidenceRegistryService(),
    dbService = new DatabaseEvidenceService(),
  ) {
    this.registryService = registryService
    this.dbService = dbService
  }

  /**
   * Step 1: Prepare Evidence (Hash + IPFS + Save to PostgreSQL as PREPARED).
   * Strict Rule: Requires existing Case in PostgreSQL. Throws 404 CASE_NOT_FOUND if missing.
   */
  public async prepareEvidence(
    fileBuffer: Buffer,
    caseId: string,
    fileName: string,
    mimeType: string,
    uploaderAddress?: string,
  ) {
    if (!caseId || caseId.trim() === '') {
      const err = new Error('Missing caseId parameter')
      ;(err as any).statusCode = 400
      throw err
    }

    if (!fileBuffer || fileBuffer.length === 0) {
      const err = new Error('Empty file buffer provided')
      ;(err as any).statusCode = 400
      throw err
    }

    // 1. Calculate SHA-256 from exact bytes
    const sha256Hash = HasherService.hashBuffer(fileBuffer)

    // 2. Upload exact bytes to IPFS
    const ipfsService = getIpfsService()
    const ipfsCid = await ipfsService.uploadEvidence(fileBuffer, { caseId, fileName })

    // 3. Generate unique evidence ID
    const randomSuffix = crypto.randomBytes(4).toString('hex')
    const evidenceId = `ev_${Date.now()}_${randomSuffix}`

    // 4. Store in PostgreSQL database (validates case pre-existence)
    const record = await this.dbService.createPreparedEvidence({
      evidenceId,
      caseId: caseId.trim(),
      fileName,
      mimeType,
      fileSize: fileBuffer.length,
      sha256Hash,
      ipfsCid,
      uploaderAddress,
    })

    return {
      evidenceId: record.evidenceId,
      caseId: caseId.trim(),
      sha256Hash: record.sha256Hash,
      ipfsCid: record.ipfsCid,
      fileName: record.fileName,
      fileSize: record.fileSize,
      mimeType: record.mimeType,
      status: record.status,
      createdAt: record.createdAt,
    }
  }

  /**
   * Step 2: Register Evidence on Algorand Blockchain.
   * Reads trusted hash/CID from PostgreSQL.
   * Idempotent: If already REGISTERED, returns already registered status without re-submitting transaction.
   * On failure: Status remains PREPARED in PostgreSQL.
   */
  public async registerEvidenceOnChain(evidenceId: string): Promise<{
    evidenceId: string
    txId: string
    appId: bigint
    status: 'REGISTERED'
    alreadyRegistered?: boolean
  }> {
    if (!evidenceId || evidenceId.trim() === '') {
      const err = new Error('Missing evidenceId parameter')
      ;(err as any).statusCode = 400
      throw err
    }

    const prepared = await this.dbService.getEvidenceByEvidenceId(evidenceId.trim())

    if (!prepared) {
      const err = new Error(`Prepared evidence record not found for evidenceId: ${evidenceId}`)
      ;(err as any).statusCode = 404
      throw err
    }

    // Check if already registered in database
    if (prepared.status === 'REGISTERED') {
      return {
        evidenceId,
        txId: prepared.registrationTxId || 'ALREADY_REGISTERED',
        appId: BigInt(process.env.EVIDENCE_REGISTRY_APP_ID || '1006'),
        status: 'REGISTERED',
        alreadyRegistered: true,
      }
    }

    // Submit registration to Algorand smart contract
    const result = await this.registryService.registerEvidence(
      prepared.evidenceId,
      prepared.case.caseNumber || prepared.caseId,
      prepared.sha256Hash,
      prepared.ipfsCid,
    )

    // Upon on-chain success, update PostgreSQL row status to REGISTERED
    await this.dbService.markEvidenceRegistered(evidenceId, result.txId)

    return {
      evidenceId,
      txId: result.txId,
      appId: result.appId,
      status: 'REGISTERED',
    }
  }

  /**
   * Step 3: Read-Only & IPFS-Free Evidence Verification against Algorand on-chain hash.
   * Persists verification result in PostgreSQL verification_records.
   */
  public async verifyEvidence(
    evidenceId: string,
    candidateBuffer: Buffer,
    verifierAddress?: string,
  ): Promise<{
    evidenceId: string
    calculatedHash: string
    registeredHash: string
    verified: boolean
    result: 'AUTHENTIC' | 'TAMPERED'
    uploader?: string
    currentCustodian?: string
    onChainStatus?: string
  }> {
    if (!evidenceId || evidenceId.trim() === '') {
      const err = new Error('Missing evidenceId parameter')
      ;(err as any).statusCode = 400
      throw err
    }

    if (!candidateBuffer || candidateBuffer.length === 0) {
      const err = new Error('Empty file buffer provided for verification')
      ;(err as any).statusCode = 400
      throw err
    }

    // 1. Calculate candidate SHA-256 hash
    const calculatedHash = HasherService.hashBuffer(candidateBuffer)

    // 2. Query registered evidence on-chain (read-only)
    const onChainRecord = await this.registryService.getEvidence(evidenceId)

    if (!onChainRecord) {
      const err = new Error(`Evidence ID ${evidenceId} not found on Algorand blockchain`)
      ;(err as any).statusCode = 404
      throw err
    }

    const registeredHash = onChainRecord.evidenceHash
    const isMatch = calculatedHash === registeredHash
    const verifyResult = isMatch ? 'AUTHENTIC' : 'TAMPERED'

    // 3. Persist verification result in PostgreSQL
    await this.dbService.recordVerification({
      evidenceId,
      calculatedHash,
      registeredHash,
      result: verifyResult,
      verifierAddress,
    })

    return {
      evidenceId,
      calculatedHash,
      registeredHash,
      verified: isMatch,
      result: verifyResult,
      uploader: onChainRecord.uploader,
      currentCustodian: onChainRecord.currentCustodian,
      onChainStatus: onChainRecord.status,
    }
  }
}
