import { Router } from 'express'
import { x402Controller } from '../controllers/x402.controller'
import { uploadMiddleware } from '../middleware/upload-validation'

const router = Router()

/**
 * Commercial Paid Verification Endpoint (x402-compatible Algorand-native payment layer).
 * POST /api/x402/verify
 */
router.post(
  '/verify',
  uploadMiddleware.single('file'),
  (req, res, next) => x402Controller.verifyEvidencePaid(req, res, next),
)

export default router
