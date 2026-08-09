import request from 'supertest'
import { createApp } from '../src/app'
import { PreparedEvidenceStore } from '../src/services/prepared-store.service'
import { EvidenceRegistryService } from '../src/services/evidence-registry.service'

async function runEvidenceApiTests() {
  console.log('====================================================')
  console.log('=== EvidenceChain Backend API Test Suite ===')
  console.log('====================================================\n')

  const app = createApp()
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

  // --- Test 1: Health Check ---
  try {
    const res = await request(app).get('/health')
    assertTest(res.status === 200 && res.body.status === 'OK', '1. Health check endpoint')
  } catch (err: any) {
    assertTest(false, `1. Health check endpoint (${err.message})`)
  }

  // --- Test 2: Prepare Evidence ---
  let preparedEvidenceId = ''
  const testFileBuffer = Buffer.from('Official Evidence File Bytes 2026 - Case Alpha')
  const testCaseId = `CASE-API-${Date.now()}`

  try {
    // Create case first (Phase 5 requirement)
    await request(app)
      .post('/api/cases')
      .send({ caseNumber: testCaseId, title: 'API Integration Test Case' })

    const res = await request(app)
      .post('/api/evidence/prepare')
      .field('caseId', testCaseId)
      .attach('file', testFileBuffer, 'evidence_alpha.pdf')

    assertTest(
      res.status === 201 &&
        !!res.body.evidenceId &&
        res.body.caseId === testCaseId &&
        !!res.body.sha256Hash &&
        !!res.body.ipfsCid &&
        res.body.status === 'PREPARED',
      '2. POST /api/evidence/prepare generates evidenceId, hash, and IPFS CID in PREPARED state',
    )
    preparedEvidenceId = res.body.evidenceId
  } catch (err: any) {
    assertTest(false, `2. POST /api/evidence/prepare (${err.message})`)
  }

  // --- Test 3: Register Rejects Extra/Override Fields (Security Enforcement) ---
  try {
    const res = await request(app)
      .post('/api/evidence/register')
      .send({
        evidenceId: preparedEvidenceId,
        sha256Hash: 'fake_override_hash_attempt',
        ipfsCid: 'fake_cid_attempt',
      })

    assertTest(
      res.status === 400 &&
        res.body.error.includes('accepts ONLY { evidenceId }'),
      '3. Security Test: POST /api/evidence/register rejects client-supplied hash/CID overrides with HTTP 400',
    )
  } catch (err: any) {
    assertTest(false, `3. Register rejects extra fields (${err.message})`)
  }

  // --- Test 4: Register Evidence on Algorand Blockchain ---
  try {
    const res = await request(app)
      .post('/api/evidence/register')
      .send({ evidenceId: preparedEvidenceId })

    assertTest(
      res.status === 200 &&
        res.body.evidenceId === preparedEvidenceId &&
        !!res.body.txId &&
        res.body.status === 'REGISTERED',
      '4. POST /api/evidence/register commits server-trusted evidence to Algorand LocalNet',
    )
  } catch (err: any) {
    assertTest(false, `4. Register evidence (${err.message})`)
  }

  // --- Test 5: Registration Idempotency ---
  try {
    const res = await request(app)
      .post('/api/evidence/register')
      .send({ evidenceId: preparedEvidenceId })

    assertTest(
      res.status === 200 && res.body.alreadyRegistered === true,
      '5. Registration Idempotency: Re-registering REGISTERED item returns alreadyRegistered: true without submitting tx',
    )
  } catch (err: any) {
    assertTest(false, `5. Registration idempotency (${err.message})`)
  }

  // --- Test 6: Query On-Chain Evidence ---
  try {
    const res = await request(app).get(`/api/evidence/${preparedEvidenceId}`)
    assertTest(
      res.status === 200 &&
        res.body.evidenceId === preparedEvidenceId &&
        res.body.caseId === testCaseId &&
        res.body.status === 'REGISTERED',
      '6. GET /api/evidence/:evidenceId retrieves registered on-chain record',
    )
  } catch (err: any) {
    assertTest(false, `6. Query on-chain evidence (${err.message})`)
  }

  // --- Test 7: Read-Only Verification - Authentic File Bytes ---
  try {
    const res = await request(app)
      .post('/api/evidence/verify')
      .field('evidenceId', preparedEvidenceId)
      .attach('file', testFileBuffer, 'evidence_alpha.pdf')

    assertTest(
      res.status === 200 &&
        res.body.verified === true &&
        res.body.result === 'AUTHENTIC',
      '7. POST /api/evidence/verify returns AUTHENTIC (verified: true) for matching candidate bytes',
    )
  } catch (err: any) {
    assertTest(false, `7. Verification AUTHENTIC (${err.message})`)
  }

  // --- Test 8: Read-Only Verification - Tampered File Bytes ---
  try {
    const tamperedBuffer = Buffer.from('Official Evidence File Bytes 2026 - Case Alpha (TAMPERED BYTE)')
    const res = await request(app)
      .post('/api/evidence/verify')
      .field('evidenceId', preparedEvidenceId)
      .attach('file', tamperedBuffer, 'evidence_alpha.pdf')

    assertTest(
      res.status === 200 &&
        res.body.verified === false &&
        res.body.result === 'TAMPERED',
      '8. POST /api/evidence/verify returns TAMPERED (verified: false) for altered candidate bytes',
    )
  } catch (err: any) {
    assertTest(false, `8. Verification TAMPERED (${err.message})`)
  }

  // --- Test 9: Rejection of Executable Files ---
  try {
    const res = await request(app)
      .post('/api/evidence/prepare')
      .field('caseId', testCaseId)
      .attach('file', Buffer.from('echo malware'), 'malware.exe')

    assertTest(
      res.status === 400 && res.body.error.includes('forbidden'),
      '9. Security Test: Executable files (.exe) are rejected by upload validation middleware',
    )
  } catch (err: any) {
    assertTest(false, `9. Executable file rejection (${err.message})`)
  }

  // --- Test 10: Rejection of Empty Files (0 bytes) ---
  try {
    const res = await request(app)
      .post('/api/evidence/prepare')
      .field('caseId', testCaseId)
      .attach('file', Buffer.alloc(0), 'empty.txt')

    assertTest(
      res.status === 400 && res.body.error.includes('file cannot be empty'),
      '10. Security Test: Empty files (0 bytes) are rejected with HTTP 400',
    )
  } catch (err: any) {
    assertTest(false, `10. Empty file rejection (${err.message})`)
  }

  // --- Test 11: Missing Required Parameters ---
  try {
    const res = await request(app)
      .post('/api/evidence/prepare')
      .attach('file', testFileBuffer, 'sample.pdf')

    assertTest(
      res.status === 400 && res.body.error.includes('Missing required parameter: caseId'),
      '11. Missing caseId parameter returns HTTP 400 Bad Request',
    )
  } catch (err: any) {
    assertTest(false, `11. Missing parameter rejection (${err.message})`)
  }

  // --- Test 12: Registration Failure Preserves PREPARED State ---
  try {
    const nonExistentId = 'ev_non_existent_99999'
    const res = await request(app)
      .post('/api/evidence/register')
      .send({ evidenceId: nonExistentId })

    assertTest(
      res.status === 404 && res.body.error.includes('not found'),
      '12. Non-existent evidenceId registration returns HTTP 404',
    )

    const checkPrepared = PreparedEvidenceStore.getPrepared(nonExistentId)
    assertTest(checkPrepared === undefined, '12b. Non-existent evidence was not marked registered')
  } catch (err: any) {
    assertTest(false, `12. Registration failure state check (${err.message})`)
  }

  // --- Test 13: Runtime Method-Specific Box References Verification ---
  try {
    const registryService = new EvidenceRegistryService()
    const count = await registryService.getCustodyCount(preparedEvidenceId)
    const entry0 = await registryService.getCustodyEntry(preparedEvidenceId, 0n)

    const isBoxRefOk =
      count === 1n &&
      entry0 !== undefined &&
      entry0.actionReason === 'INITIAL_REGISTRATION'

    assertTest(isBoxRefOk, '13. Method-specific box references resolved correctly at runtime on LocalNet')
  } catch (err: any) {
    assertTest(false, `13. Method-specific box references (${err.message})`)
  }

  console.log('\n====================================================')
  console.log(`API TEST RESULTS: ${passed} PASSED, ${failed} FAILED`)
  console.log('====================================================\n')

  if (failed > 0) {
    process.exit(1)
  }
}

runEvidenceApiTests().catch((err) => {
  console.error('Evidence API tests failed:', err)
  process.exit(1)
})
