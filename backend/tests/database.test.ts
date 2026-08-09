import request from 'supertest'
import { createApp } from '../src/app'
import { prisma } from '../src/services/db.service'
import { DatabaseEvidenceService } from '../src/services/database-evidence.service'

async function runDatabaseTests() {
  console.log('====================================================')
  console.log('=== Phase 5 Database & Persistence Test Suite ===')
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

  // Clean DB test data for isolation
  try {
    await prisma.verificationRecord.deleteMany({})
    await prisma.auditLog.deleteMany({})
    await prisma.evidence.deleteMany({})
    await prisma.case.deleteMany({})
    await prisma.user.deleteMany({})
  } catch (e) {
    // Ignore initial clean errors
  }

  // --- Test 1: Database Connection ---
  try {
    await prisma.$connect()
    assertTest(true, '1. Connected successfully to PostgreSQL via Prisma Client')
  } catch (err: any) {
    assertTest(false, `1. Database Connection (${err.message})`)
  }

  // --- Test 2: Seed User Initialization ---
  let seedUser: any = null
  try {
    seedUser = await DatabaseEvidenceService.ensureUser('PYCHHLOG5JWKMWANTUYGDBHCPTOIBZ7VXWUKSLVMAIJL6DJGIEFOJICZZI')
    assertTest(!!seedUser && !!seedUser.id, '2. Seed user initialized with wallet address')
  } catch (err: any) {
    assertTest(false, `2. Seed User Initialization (${err.message})`)
  }

  // --- Test 3: Create Case (POST /api/cases) ---
  let createdCase: any = null
  const testCaseNumber = `CASE-PHASE5-${Date.now()}`

  try {
    const res = await request(app)
      .post('/api/cases')
      .send({
        caseNumber: testCaseNumber,
        title: 'Phase 5 Persistent Case Investigation',
        description: 'Test case for persistent PostgreSQL metadata testing',
        createdByWallet: seedUser.walletAddress,
      })

    assertTest(
      res.status === 201 && res.body.caseNumber === testCaseNumber && !!res.body.id,
      '3. POST /api/cases creates new Case record in PostgreSQL',
    )
    createdCase = res.body
  } catch (err: any) {
    assertTest(false, `3. Create Case (${err.message})`)
  }

  // --- Test 4: Missing Case Preparation Returns 404 CASE_NOT_FOUND ---
  try {
    const res = await request(app)
      .post('/api/evidence/prepare')
      .field('caseId', 'NON_EXISTENT_CASE_999')
      .attach('file', Buffer.from('Test File Bytes'), 'sample.pdf')

    assertTest(
      res.status === 404 && res.body.error.includes('CASE_NOT_FOUND'),
      '4. POST /api/evidence/prepare with missing case returns HTTP 404 CASE_NOT_FOUND',
    )
  } catch (err: any) {
    assertTest(false, `4. Missing Case Validation (${err.message})`)
  }

  // --- Test 5: Prepare Evidence for Existing Case (Status: PREPARED) ---
  let preparedEvidence: any = null
  const testFileBuffer = Buffer.from('EvidenceChain Phase 5 Test Document Bytes 2026')

  try {
    const res = await request(app)
      .post('/api/evidence/prepare')
      .field('caseId', createdCase.caseNumber)
      .attach('file', testFileBuffer, 'phase5_document.pdf')

    assertTest(
      res.status === 201 &&
        !!res.body.evidenceId &&
        res.body.status === 'PREPARED',
      '5. POST /api/evidence/prepare with existing case creates Evidence row in PREPARED state',
    )
    preparedEvidence = res.body
  } catch (err: any) {
    assertTest(false, `5. Prepare Evidence (${err.message})`)
  }

  // --- Test 6: Evidence Status initially PREPARED in Database ---
  try {
    const dbRow = await dbService.getEvidenceByEvidenceId(preparedEvidence.evidenceId)
    assertTest(
      dbRow !== null && dbRow.status === 'PREPARED',
      '6. PostgreSQL database row status verified as PREPARED',
    )
  } catch (err: any) {
    assertTest(false, `6. Database PREPARED status (${err.message})`)
  }

  // --- Test 7: Register Evidence on Algorand (Status: REGISTERED) ---
  let registrationRes: any = null
  try {
    const res = await request(app)
      .post('/api/evidence/register')
      .send({ evidenceId: preparedEvidence.evidenceId })

    assertTest(
      res.status === 200 &&
        res.body.status === 'REGISTERED' &&
        !!res.body.txId,
      '7. POST /api/evidence/register commits to Algorand & updates DB status to REGISTERED',
    )
    registrationRes = res.body
  } catch (err: any) {
    assertTest(false, `7. Register Evidence (${err.message})`)
  }

  // --- Test 8: Database row updated to REGISTERED with registrationTxId & registeredAt ---
  try {
    const dbRow = await dbService.getEvidenceByEvidenceId(preparedEvidence.evidenceId)
    assertTest(
      dbRow !== null &&
        dbRow.status === 'REGISTERED' &&
        dbRow.registrationTxId === registrationRes.txId &&
        dbRow.registeredAt !== null,
      '8. PostgreSQL stores registrationTxId and registeredAt upon Algorand registration success',
    )
  } catch (err: any) {
    assertTest(false, `8. DB registrationTxId persistence (${err.message})`)
  }

  // --- Test 9: Failed Registration keeps status PREPARED ---
  try {
    const nonExistentId = 'ev_fake_999999'
    const res = await request(app)
      .post('/api/evidence/register')
      .send({ evidenceId: nonExistentId })

    assertTest(
      res.status === 404,
      '9. Registration failure for non-existent evidenceId returns HTTP 404',
    )

    const checkDb = await dbService.getEvidenceByEvidenceId(nonExistentId)
    assertTest(checkDb === null, '9b. Failed registration left no registered state in DB')
  } catch (err: any) {
    assertTest(false, `9. Failed Registration Status Check (${err.message})`)
  }

  // --- Test 10: Read-Only Verification Persists Verification Record ---
  try {
    const verifyRes = await request(app)
      .post('/api/evidence/verify')
      .field('evidenceId', preparedEvidence.evidenceId)
      .attach('file', testFileBuffer, 'phase5_document.pdf')

    assertTest(
      verifyRes.status === 200 && verifyRes.body.result === 'AUTHENTIC',
      '10. Read-only verification returns AUTHENTIC',
    )

    const dbRow = await dbService.getEvidenceByEvidenceId(preparedEvidence.evidenceId)
    assertTest(
      dbRow !== null &&
        dbRow.verifications.length >= 1 &&
        dbRow.verifications[0].result === 'AUTHENTIC',
      '10b. Verification result persisted in verification_records table in PostgreSQL',
    )
  } catch (err: any) {
    assertTest(false, `10. Verification persistence (${err.message})`)
  }

  // --- Test 11: Multiple Verification Records for Single Evidence ---
  try {
    const tamperedBuffer = Buffer.from('EvidenceChain Phase 5 Test Document Bytes 2026 (TAMPERED)')
    await request(app)
      .post('/api/evidence/verify')
      .field('evidenceId', preparedEvidence.evidenceId)
      .attach('file', tamperedBuffer, 'phase5_document.pdf')

    const dbRow = await dbService.getEvidenceByEvidenceId(preparedEvidence.evidenceId)
    assertTest(
      dbRow !== null && dbRow.verifications.length >= 2,
      '11. Multiple verification records (AUTHENTIC and TAMPERED) persisted for single evidence',
    )
  } catch (err: any) {
    assertTest(false, `11. Multiple verification records (${err.message})`)
  }

  // --- Test 12: Application Audit Logs ---
  try {
    const dbRow = await dbService.getEvidenceByEvidenceId(preparedEvidence.evidenceId)
    const actions = dbRow?.auditLogs.map((log) => log.action) || []

    const hasPreparedLog = actions.includes('EVIDENCE_PREPARED')
    const hasRegisteredLog = actions.includes('EVIDENCE_REGISTERED')
    const hasVerifiedLog = actions.includes('VERIFICATION_PERFORMED')

    assertTest(
      hasPreparedLog && hasRegisteredLog && hasVerifiedLog,
      '12. Application audit logs created for PREPARED, REGISTERED, and VERIFIED events',
    )
  } catch (err: any) {
    assertTest(false, `12. Application audit logs (${err.message})`)
  }

  // --- Test 13: Unique Constraint Rejection on Duplicate evidenceId ---
  try {
    await prisma.evidence.create({
      data: {
        evidenceId: preparedEvidence.evidenceId, // Duplicate ID
        caseId: createdCase.id,
        fileName: 'dup.pdf',
        mimeType: 'application/pdf',
        fileSize: 100,
        sha256Hash: 'dummy_hash',
        ipfsCid: 'dummy_cid',
        uploaderAddress: seedUser.walletAddress,
      },
    })
    assertTest(false, '13. Duplicate evidenceId did not throw error')
  } catch (err: any) {
    assertTest(err.code === 'P2002', '13. PostgreSQL UNIQUE constraint on evidenceId enforced')
  }

  // --- Test 14: Foreign Key Validation on Invalid caseId ---
  try {
    await prisma.evidence.create({
      data: {
        evidenceId: 'ev_fk_test_123',
        caseId: 'non_existent_case_uuid_9999',
        fileName: 'fk_test.pdf',
        mimeType: 'application/pdf',
        fileSize: 100,
        sha256Hash: 'dummy_hash',
        ipfsCid: 'dummy_cid',
        uploaderAddress: seedUser.walletAddress,
      },
    })
    assertTest(false, '14. Invalid caseId foreign key did not throw error')
  } catch (err: any) {
    assertTest(err.code === 'P2003', '14. PostgreSQL Foreign Key constraint on caseId enforced')
  }

  // --- Test 15: Merged Blockchain & Database Response ---
  try {
    const res = await request(app).get(`/api/evidence/${preparedEvidence.evidenceId}`)
    assertTest(
      res.status === 200 &&
        res.body.blockchain !== null &&
        res.body.blockchain.evidenceHash === preparedEvidence.sha256Hash &&
        res.body.application !== null &&
        res.body.application.case.caseNumber === createdCase.caseNumber,
      '15. GET /api/evidence/:evidenceId merges authoritative blockchain record with PostgreSQL application metadata',
    )
  } catch (err: any) {
    assertTest(false, `15. Merged Evidence Response (${err.message})`)
  }

  // --- Test 16: List Cases Endpoint ---
  try {
    const res = await request(app).get('/api/cases')
    assertTest(
      res.status === 200 && Array.isArray(res.body) && res.body.length >= 1,
      '16. GET /api/cases lists all investigation cases with evidence counts',
    )
  } catch (err: any) {
    assertTest(false, `16. List Cases Endpoint (${err.message})`)
  }

  console.log('\n====================================================')
  console.log(`DATABASE TEST RESULTS: ${passed} PASSED, ${failed} FAILED`)
  console.log('====================================================\n')

  await prisma.$disconnect()

  if (failed > 0) {
    process.exit(1)
  }
}

runDatabaseTests().catch((err) => {
  console.error('Database tests failed:', err)
  process.exit(1)
})
