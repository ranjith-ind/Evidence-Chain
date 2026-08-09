import express, { Application } from 'express'
import cors from 'cors'
import { createEvidenceRouter } from './routes/evidence.routes'
import { createCaseRouter } from './routes/case.routes'
import x402Router from './routes/x402.routes'
import { EvidenceController } from './controllers/evidence.controller'
import { errorHandler } from './middleware/error-handler'

export function createApp(): Application {
  const app = express()

  // Middleware
  app.use(cors())
  app.use(express.json())
  app.use(express.urlencoded({ extended: true }))

  // Health check endpoint
  app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'OK', timestamp: new Date().toISOString() })
  })

  // Dashboard Stats endpoint
  const evidenceController = new EvidenceController()
  app.get('/api/stats', evidenceController.getStats)

  // API routes
  app.use('/api/cases', createCaseRouter())
  app.use('/api/evidence', createEvidenceRouter())
  app.use('/api/x402', x402Router)

  // Global error handler
  app.use(errorHandler)

  return app
}
