import request from 'supertest'
import { createApp } from '../src/app'
import { prisma } from '../src/services/db.service'
import { DatabaseEvidenceService } from '../src/services/database-evidence.service'

async function runPhase6BackendEndpointTests() {
  console.log('====================================================')
  console.log('=== Phase 6 Backend Endpoints Test Suite ===')
  console.log('====================================================\n')

  const app = createApp()
  const dbService = new DatabaseEvidenceService()

  let passed = 0
  let failed = 0

  function assertTest(condition: boolean, name: string) {
    if (condition) {
      console.log(`✅ PASS: ${name}`)
      passed++
    } else {
      console.error(`❌ FAIL: ${name}`)
      failed++
    }
  }

  // --- Test 1: GET /api/stats returns real PostgreSQL summary metrics ---
  try {
    const res = await request(app).get('/api/stats')
    assertTest(
      res.status === 200 &&
        typeof res.body.totalCases === 'number' &&
        typeof res.body.totalEvidence === 'number' &&
        typeof res.body.registeredEvidence === 'number' &&
        typeof res.body.authenticVerifications === 'number',
      '1. GET /api/stats returns real PostgreSQL database metrics',
    )
  } catch (err: any) {
    assertTest(false, `1. GET /api/stats (${err.message})`)
  }

  // --- Test 2: Prepare + Register Evidence for Custody Transfer ---
  const caseId = `CASE-CUSTODY-${Date.now()}`
  let preparedEvidenceId = ''

  try {
    await request(app)
      .post('/api/cases')
      .send({ caseNumber: caseId, title: 'Custody Test Case' })

    const prepRes = await request(app)
      .post('/api/evidence/prepare')
      .field('caseId', caseId)
      .attach('file', Buffer.from('Custody Test Evidence Bytes 2026'), 'custody_file.pdf')

    preparedEvidenceId = prepRes.body.evidenceId

    await request(app)
      .post('/api/evidence/register')
      .send({ evidenceId: preparedEvidenceId })

    assertTest(!!preparedEvidenceId, '2. Prepared and registered evidence on LocalNet for custody transfer testing')
  } catch (err: any) {
    assertTest(false, `2. Prepare & Register (${err.message})`)
  }

  // --- Test 3: POST /api/evidence/:evidenceId/transfer-custody ---
  const newCustodian = 'F5IYZGPCK4YWJSMSCSVO3GBJE47N5LRJROMYYUBHWB5VFMAMTGEHVBF3UQ'
  const actionReason = 'Transferring custody to forensic evidence locker #4'

  try {
    const res = await request(app)
      .post(`/api/evidence/${preparedEvidenceId}/transfer-custody`)
      .send({
        newCustodian,
        actionReason,
      })

    assertTest(
      res.status === 200 &&
        res.body.evidenceId === preparedEvidenceId &&
        res.body.newCustodian === newCustodian &&
        !!res.body.txId,
      '3. POST /api/evidence/:evidenceId/transfer-custody updates smart contract custody on LocalNet',
    )
  } catch (err: any) {
    assertTest(false, `3. Transfer Custody Endpoint (${err.message})`)
  }

  // --- Test 4: GET /api/evidence/:evidenceId/custody ---
  try {
    const res = await request(app).get(`/api/evidence/${preparedEvidenceId}/custody`)
    assertTest(
      res.status === 200 &&
        res.body.evidenceId === preparedEvidenceId &&
        res.body.custodyCount >= 2 &&
        Array.isArray(res.body.timeline) &&
        res.body.timeline.length >= 2,
      '4. GET /api/evidence/:evidenceId/custody returns full smart contract custody timeline',
    )
  } catch (err: any) {
    assertTest(false, `4. Get Custody Timeline Endpoint (${err.message})`)
  }

  console.log('\n====================================================')
  console.log(`PHASE 6 ENDPOINTS TEST RESULTS: ${passed} PASSED, ${failed} FAILED`)
  console.log('====================================================\n')

  await prisma.$disconnect()

  if (failed > 0) {
    process.exit(1)
  }
}

runPhase6BackendEndpointTests().catch((err) => {
  console.error('Phase 6 Endpoint Tests Failed:', err)
  process.exit(1)
})
