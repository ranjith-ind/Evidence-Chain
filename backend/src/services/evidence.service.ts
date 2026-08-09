import crypto from 'crypto'
import { HasherService } from '../utils/hashing.service'
import { getIpfsService } from './ipfs.service'
import { PreparedEvidenceStore, PreparedEvidenceRecord } from './prepared-store.service'
import { EvidenceRegistryService } from './evidence-registry.service'

export class EvidenceService {
  private registryService: EvidenceRegistryService

  constructor(registryService = new EvidenceRegistryService()) {
    this.registryService = registryService
  }

  /**
   * Step 1: Prepare Evidence (Hash + IPFS + Save to PreparedEvidenceStore as PREPARED).
   */
  public async prepareEvidence(
    fileBuffer: Buffer,
    caseId: string,
    fileName: string,
    mimeType: string,
  ): Promise<PreparedEvidenceRecord> {
    if (!caseId || caseId.trim() === '') {
      throw new Error('Missing caseId parameter')
    }

    if (!fileBuffer || fileBuffer.length === 0) {
      throw new Error('Empty file buffer provided')
    }

    // 1. Calculate SHA-256 from exact bytes
    const sha256Hash = HasherService.hashBuffer(fileBuffer)

    // 2. Upload exact bytes to IPFS
    const ipfsService = getIpfsService()
    const ipfsCid = await ipfsService.uploadEvidence(fileBuffer, { caseId, fileName })

    // 3. Generate unique evidence ID
    const randomSuffix = crypto.randomBytes(4).toString('hex')
    const evidenceId = `ev_${Date.now()}_${randomSuffix}`

    const record: PreparedEvidenceRecord = {
      evidenceId,
      caseId: caseId.trim(),
      sha256Hash,
      ipfsCid,
      fileName,
      fileSize: fileBuffer.length,
      mimeType,
      status: 'PREPARED',
      createdAt: Date.now(),
    }

    // 4. Store in server-trusted PreparedEvidenceStore
    PreparedEvidenceStore.savePrepared(record)

    return record
  }

  /**
   * Step 2: Register Evidence on Algorand Blockchain.
   * Accepts ONLY evidenceId. Uses trusted server-stored hash and IPFS CID.
   * Idempotent: If already REGISTERED, returns already registered status without re-submitting transaction.
   */
  public async registerEvidenceOnChain(evidenceId: string): Promise<{
    evidenceId: string
    txId: string
    appId: bigint
    status: 'REGISTERED'
    alreadyRegistered?: boolean
  }> {
    if (!evidenceId || evidenceId.trim() === '') {
      throw new Error('Missing evidenceId parameter')
    }

    const prepared = PreparedEvidenceStore.getPrepared(evidenceId)

    // Check if already registered in PreparedEvidenceStore
    if (prepared && prepared.status === 'REGISTERED') {
      return {
        evidenceId,
        txId: 'ALREADY_REGISTERED',
        appId: BigInt(process.env.EVIDENCE_REGISTRY_APP_ID || '1027'),
        status: 'REGISTERED',
        alreadyRegistered: true,
      }
    }

    // Check on-chain to prevent duplicate registration attempt
    try {
      const onChainRecord = await this.registryService.getEvidence(evidenceId)
      if (onChainRecord && onChainRecord.evidenceId === evidenceId) {
        PreparedEvidenceStore.markRegistered(evidenceId)
        return {
          evidenceId,
          txId: 'ALREADY_REGISTERED_ON_CHAIN',
          appId: BigInt(process.env.EVIDENCE_REGISTRY_APP_ID || '1027'),
          status: 'REGISTERED',
          alreadyRegistered: true,
        }
      }
    } catch {
      // Record not on-chain yet; proceed with registration
    }

    if (!prepared) {
      throw new Error(`Prepared evidence record not found for evidenceId: ${evidenceId}`)
    }

    // Submit registration to Algorand smart contract
    const result = await this.registryService.registerEvidence(
      prepared.evidenceId,
      prepared.caseId,
      prepared.sha256Hash,
      prepared.ipfsCid,
    )

    // Upon on-chain success, update state to REGISTERED
    PreparedEvidenceStore.markRegistered(evidenceId)

    return {
      evidenceId,
      txId: result.txId,
      appId: result.appId,
      status: 'REGISTERED',
    }
  }

  /**
   * Step 3: Read-Only & IPFS-Free Evidence Verification against Algorand on-chain hash.
   */
  public async verifyEvidence(
    evidenceId: string,
    candidateBuffer: Buffer,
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
      throw new Error('Missing evidenceId parameter')
    }

    if (!candidateBuffer || candidateBuffer.length === 0) {
      throw new Error('Empty file buffer provided for verification')
    }

    // 1. Calculate candidate SHA-256 hash
    const calculatedHash = HasherService.hashBuffer(candidateBuffer)

    // 2. Query registered evidence on-chain (read-only)
    const onChainRecord = await this.registryService.getEvidence(evidenceId)

    if (!onChainRecord) {
      throw new Error(`Evidence ID ${evidenceId} not found on Algorand blockchain`)
    }

    const registeredHash = onChainRecord.evidenceHash
    const isMatch = calculatedHash === registeredHash

    return {
      evidenceId,
      calculatedHash,
      registeredHash,
      verified: isMatch,
      result: isMatch ? 'AUTHENTIC' : 'TAMPERED',
      uploader: onChainRecord.uploader,
      currentCustodian: onChainRecord.currentCustodian,
      onChainStatus: onChainRecord.status,
    }
  }
}
