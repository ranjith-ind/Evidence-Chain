import { Request, Response, NextFunction } from 'express'
import { EvidenceService } from '../services/evidence.service'
import { DatabaseEvidenceService } from '../services/database-evidence.service'
import { AppError } from '../middleware/error-handler'

export class EvidenceController {
  private evidenceService: EvidenceService
  private dbService: DatabaseEvidenceService

  constructor(
    evidenceService = new EvidenceService(),
    dbService = new DatabaseEvidenceService(),
  ) {
    this.evidenceService = evidenceService
    this.dbService = dbService
  }

  /**
   * POST /api/evidence/prepare
   * Requires existing Case in PostgreSQL. Returns 404 CASE_NOT_FOUND if Case missing.
   * Computes SHA-256, uploads to IPFS, inserts Evidence row with PREPARED status.
   */
  public prepare = async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.file || !req.file.buffer || req.file.buffer.length === 0) {
        throw new AppError('File upload required and file cannot be empty (0 bytes)', 400)
      }

      const caseId = req.body.caseId
      if (!caseId || typeof caseId !== 'string' || caseId.trim() === '') {
        throw new AppError('Missing required parameter: caseId', 400)
      }

      const uploaderAddress = req.body.uploaderAddress || (req.headers['x-wallet-address'] as string)

      const result = await this.evidenceService.prepareEvidence(
        req.file.buffer,
        caseId.trim(),
        req.file.originalname || 'evidence.bin',
        req.file.mimetype || 'application/octet-stream',
        uploaderAddress,
      )

      res.status(201).json({
        evidenceId: result.evidenceId,
        caseId: result.caseId,
        sha256Hash: result.sha256Hash,
        ipfsCid: result.ipfsCid,
        fileName: result.fileName,
        fileSize: result.fileSize,
        mimeType: result.mimeType,
        status: result.status,
        createdAt: result.createdAt,
      })
    } catch (err: any) {
      if (err.message && err.message.includes('CASE_NOT_FOUND')) {
        next(new AppError(err.message, 404))
      } else {
        next(err)
      }
    }
  }

  /**
   * POST /api/evidence/register
   * Accepts EXACTLY { evidenceId: string }. Rejects unknown/additional fields with HTTP 400.
   * Reads trusted hash/CID from PostgreSQL. Submits registerEvidence transaction to Algorand.
   * Updates PostgreSQL status to REGISTERED on success; remains PREPARED on failure.
   */
  public register = async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.body || typeof req.body !== 'object') {
        throw new AppError('Invalid JSON body', 400)
      }

      const bodyKeys = Object.keys(req.body)
      const allowedKeys = ['evidenceId']
      const extraKeys = bodyKeys.filter((key) => !allowedKeys.includes(key))

      if (extraKeys.length > 0) {
        throw new AppError(
          `Security Exception: POST /api/evidence/register accepts ONLY { evidenceId }. Extra fields rejected: [${extraKeys.join(', ')}]`,
          400,
        )
      }

      const evidenceId = req.body.evidenceId
      if (!evidenceId || typeof evidenceId !== 'string' || evidenceId.trim() === '') {
        throw new AppError('Missing required parameter: evidenceId', 400)
      }

      const result = await this.evidenceService.registerEvidenceOnChain(evidenceId.trim())

      res.status(200).json({
        evidenceId: result.evidenceId,
        txId: result.txId,
        appId: result.appId.toString(),
        status: result.status,
        alreadyRegistered: result.alreadyRegistered || false,
      })
    } catch (err: any) {
      if (err.statusCode === 404 || (err.message && err.message.includes('not found for evidenceId'))) {
        next(new AppError(err.message, 404))
      } else {
        next(err)
      }
    }
  }

  /**
   * POST /api/evidence/verify
   * Candidate file + evidenceId → SHA-256 → Read on-chain hash → Return AUTHENTIC or TAMPERED.
   * Persists verification result in PostgreSQL verification_records.
   * Read-only and IPFS-free.
   */
  public verify = async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.file || !req.file.buffer || req.file.buffer.length === 0) {
        throw new AppError('Candidate evidence file required for verification', 400)
      }

      const evidenceId = req.body.evidenceId
      if (!evidenceId || typeof evidenceId !== 'string' || evidenceId.trim() === '') {
        throw new AppError('Missing required parameter: evidenceId', 400)
      }

      const verifierAddress = req.body.verifierAddress || (req.headers['x-wallet-address'] as string)

      const result = await this.evidenceService.verifyEvidence(
        evidenceId.trim(),
        req.file.buffer,
        verifierAddress,
      )

      res.status(200).json({
        evidenceId: result.evidenceId,
        calculatedHash: result.calculatedHash,
        registeredHash: result.registeredHash,
        verified: result.verified,
        result: result.result,
        uploader: result.uploader,
        currentCustodian: result.currentCustodian,
        onChainStatus: result.onChainStatus,
      })
    } catch (err: any) {
      if (err.statusCode === 404 || (err.message && err.message.includes('not found on Algorand'))) {
        next(new AppError(err.message, 404))
      } else {
        next(err)
      }
    }
  }

  /**
   * GET /api/evidence/:evidenceId
   * Reads authoritative blockchain record from Algorand and merges with PostgreSQL application metadata.
   */
  public getOnChain = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const evidenceId = req.params.evidenceId
      if (!evidenceId || evidenceId.trim() === '') {
        throw new AppError('Missing evidenceId parameter', 400)
      }

      const trimmedId = evidenceId.trim()
      const dbRecord = await this.dbService.getEvidenceByEvidenceId(trimmedId)

      let blockchainRecord: any = null
      try {
        blockchainRecord = await this.evidenceService['registryService'].getEvidence(trimmedId)
      } catch {
        // Not on-chain yet
      }

      if (!dbRecord && !blockchainRecord) {
        throw new AppError(`Evidence record '${trimmedId}' not found`, 404)
      }

      res.status(200).json({
        evidenceId: trimmedId,
        caseId: dbRecord?.case?.caseNumber || blockchainRecord?.caseId,
        status: dbRecord?.status || blockchainRecord?.status,
        blockchain: blockchainRecord
          ? {
              evidenceId: blockchainRecord.evidenceId,
              caseId: blockchainRecord.caseId,
              evidenceHash: blockchainRecord.evidenceHash,
              ipfsCid: blockchainRecord.ipfsCid,
              uploader: blockchainRecord.uploader,
              currentCustodian: blockchainRecord.currentCustodian,
              createdAt: blockchainRecord.createdAt.toString(),
              status: blockchainRecord.status,
            }
          : null,
        application: dbRecord
          ? {
              id: dbRecord.id,
              fileName: dbRecord.fileName,
              mimeType: dbRecord.mimeType,
              fileSize: dbRecord.fileSize,
              sha256Hash: dbRecord.sha256Hash,
              ipfsCid: dbRecord.ipfsCid,
              status: dbRecord.status,
              uploaderAddress: dbRecord.uploaderAddress,
              registrationTxId: dbRecord.registrationTxId,
              registeredAt: dbRecord.registeredAt,
              createdAt: dbRecord.createdAt,
              case: dbRecord.case,
              verifications: dbRecord.verifications,
              auditLogs: dbRecord.auditLogs,
            }
          : null,
      })
    } catch (err: any) {
      next(err)
    }
  }

  /**
   * POST /api/evidence/:evidenceId/transfer-custody
   * Transfers custody of evidence on Algorand smart contract.
   */
  public transferCustody = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const evidenceId = req.params.evidenceId
      const { newCustodian, actionReason } = req.body

      if (!newCustodian || typeof newCustodian !== 'string' || newCustodian.trim() === '') {
        throw new AppError('Missing required parameter: newCustodian', 400)
      }

      if (!actionReason || typeof actionReason !== 'string' || actionReason.trim() === '') {
        throw new AppError('Missing required parameter: actionReason', 400)
      }

      const registryService = this.evidenceService['registryService']
      const count = await registryService.getCustodyCount(evidenceId)

      const result = await registryService.transferCustody(
        evidenceId,
        newCustodian.trim(),
        actionReason.trim(),
        count,
      )

      await this.dbService.logAudit('CUSTODY_TRANSFERRED', newCustodian.trim(), evidenceId, {
        txId: result.txId,
        actionReason,
      })

      res.status(200).json({
        evidenceId,
        txId: result.txId,
        newCustodian: newCustodian.trim(),
        actionReason: actionReason.trim(),
      })
    } catch (err: any) {
      next(err)
    }
  }

  /**
   * GET /api/evidence/:evidenceId/custody
   * Reads complete chain of custody timeline from Algorand smart contract box storage.
   */
  public getCustodyTimeline = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const evidenceId = req.params.evidenceId
      const registryService = this.evidenceService['registryService']

      const history = await registryService.getCustodyHistory(evidenceId)

      res.status(200).json({
        evidenceId,
        custodyCount: history.length,
        timeline: history,
      })
    } catch (err: any) {
      next(err)
    }
  }

  /**
   * GET /api/stats
   * Computes real dashboard summary metrics from PostgreSQL database.
   */
  public getStats = async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const stats = await this.dbService.getStats()
      res.status(200).json(stats)
    } catch (err: any) {
      next(err)
    }
  }
}
