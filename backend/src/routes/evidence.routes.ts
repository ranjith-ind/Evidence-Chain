import { Router } from 'express'
import { EvidenceController } from '../controllers/evidence.controller'
import { uploadMiddleware } from '../middleware/upload-validation'

export function createEvidenceRouter(controller = new EvidenceController()): Router {
  const router = Router()

  // 1. Prepare evidence (Validate Case + SHA-256 + IPFS + Save to PostgreSQL as PREPARED)
  router.post('/prepare', uploadMiddleware.single('file'), controller.prepare)

  // 2. Register evidence on Algorand Smart Contract (Accepts ONLY { evidenceId })
  router.post('/register', controller.register)

  // 3. Verify candidate evidence file against Algorand on-chain hash (Read-Only)
  router.post('/verify', uploadMiddleware.single('file'), controller.verify)

  // 4. Transfer custody of registered evidence on Algorand smart contract
  router.post('/:evidenceId/transfer-custody', controller.transferCustody)

  // 5. Get complete chain of custody timeline from Algorand box storage
  router.get('/:evidenceId/custody', controller.getCustodyTimeline)

  // 6. Get evidence details (Authoritative Blockchain + PostgreSQL Application Metadata)
  router.get('/:evidenceId', controller.getOnChain)

  return router
}
