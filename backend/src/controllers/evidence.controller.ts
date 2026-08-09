import { Request, Response, NextFunction } from 'express'
import { EvidenceService } from '../services/evidence.service'
import { AppError } from '../middleware/error-handler'

export class EvidenceController {
  private evidenceService: EvidenceService

  constructor(evidenceService = new EvidenceService()) {
    this.evidenceService = evidenceService
  }

  /**
   * POST /api/evidence/prepare
   * Accepts evidence file + caseId. Returns SHA-256, IPFS CID, and generated evidenceId.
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

      const result = await this.evidenceService.prepareEvidence(
        req.file.buffer,
        caseId.trim(),
        req.file.originalname || 'evidence.bin',
        req.file.mimetype || 'application/octet-stream',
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
      })
    } catch (err) {
      next(err)
    }
  }

  /**
   * POST /api/evidence/register
   * Accepts EXACTLY { evidenceId: string }. Rejects unknown/additional fields with HTTP 400.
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
      if (err.message && err.message.includes('not found for evidenceId')) {
        next(new AppError(err.message, 404))
      } else {
        next(err)
      }
    }
  }

  /**
   * POST /api/evidence/verify
   * Candidate file + evidenceId → SHA-256 → Read on-chain hash → Return AUTHENTIC or TAMPERED.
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

      const result = await this.evidenceService.verifyEvidence(
        evidenceId.trim(),
        req.file.buffer,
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
      if (err.message && err.message.includes('not found on Algorand')) {
        next(new AppError(err.message, 404))
      } else {
        next(err)
      }
    }
  }

  /**
   * GET /api/evidence/:evidenceId
   * Fetch registered evidence record directly from Algorand.
   */
  public getOnChain = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const evidenceId = req.params.evidenceId
      if (!evidenceId || evidenceId.trim() === '') {
        throw new AppError('Missing evidenceId parameter', 400)
      }

      const record = await this.evidenceService['registryService'].getEvidence(evidenceId.trim())
      if (!record) {
        throw new AppError(`Evidence record ${evidenceId} not found on-chain`, 404)
      }

      res.status(200).json({
        evidenceId: record.evidenceId,
        caseId: record.caseId,
        evidenceHash: record.evidenceHash,
        ipfsCid: record.ipfsCid,
        uploader: record.uploader,
        createdAt: record.createdAt.toString(),
        status: record.status,
        currentCustodian: record.currentCustodian,
      })
    } catch (err: any) {
      next(new AppError(err.message || 'Evidence record not found', 404))
    }
  }
}
