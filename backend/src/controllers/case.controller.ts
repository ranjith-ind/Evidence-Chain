import { Request, Response, NextFunction } from 'express'
import { DatabaseEvidenceService } from '../services/database-evidence.service'
import { AppError } from '../middleware/error-handler'

export class CaseController {
  private dbService: DatabaseEvidenceService

  constructor(dbService = new DatabaseEvidenceService()) {
    this.dbService = dbService
  }

  /**
   * POST /api/cases
   * Create a new legal / investigation case.
   */
  public create = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { caseNumber, title, description, createdByWallet } = req.body

      if (!caseNumber || typeof caseNumber !== 'string' || caseNumber.trim() === '') {
        throw new AppError('Missing required parameter: caseNumber', 400)
      }

      if (!title || typeof title !== 'string' || title.trim() === '') {
        throw new AppError('Missing required parameter: title', 400)
      }

      const newCase = await this.dbService.createCase(
        caseNumber.trim(),
        title.trim(),
        description,
        createdByWallet,
      )

      res.status(201).json({
        id: newCase.id,
        caseNumber: newCase.caseNumber,
        title: newCase.title,
        description: newCase.description,
        createdBy: newCase.createdBy,
        status: newCase.status,
        createdAt: newCase.createdAt,
      })
    } catch (err: any) {
      if (err.code === 'P2002') {
        next(new AppError(`Case number '${req.body.caseNumber}' already exists`, 409))
      } else {
        next(err)
      }
    }
  }

  /**
   * GET /api/cases
   * List all investigation cases.
   */
  public list = async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const cases = await this.dbService.listCases()
      res.status(200).json(cases)
    } catch (err) {
      next(err)
    }
  }

  /**
   * GET /api/cases/:caseId
   * Get single case details with evidence items.
   */
  public getById = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const caseId = req.params.caseId
      const found = await this.dbService.getCaseByNumberOrId(caseId)

      if (!found) {
        throw new AppError(`CASE_NOT_FOUND: Case '${caseId}' not found`, 404)
      }

      res.status(200).json(found)
    } catch (err) {
      next(err)
    }
  }
}
