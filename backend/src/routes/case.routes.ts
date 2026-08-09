import { Router } from 'express'
import { CaseController } from '../controllers/case.controller'

export function createCaseRouter(controller = new CaseController()): Router {
  const router = Router()

  // 1. Create a new case
  router.post('/', controller.create)

  // 2. List cases
  router.get('/', controller.list)

  // 3. Get single case by ID or caseNumber
  router.get('/:caseId', controller.getById)

  return router
}
