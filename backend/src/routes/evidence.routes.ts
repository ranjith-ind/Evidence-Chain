import { Router } from 'express'
import { EvidenceController } from '../controllers/evidence.controller'
import { uploadMiddleware } from '../middleware/upload-validation'

export function createEvidenceRouter(controller = new EvidenceController()): Router {
  const router = Router()

  // 1. Prepare evidence (file upload + caseId -> SHA-256 + IPFS + evidenceId)
  router.post('/prepare', uploadMiddleware.single('file'), controller.prepare)

  // 2. Register evidence on Algorand blockchain (accepts ONLY { evidenceId })
  router.post('/register', controller.register)

  // 3. Read-only verification (candidate file + evidenceId -> SHA-256 vs on-chain hash)
  router.post('/verify', uploadMiddleware.single('file'), controller.verify)

  // 4. Read registered evidence record from Algorand
  router.get('/:evidenceId', controller.getOnChain)

  return router
}
