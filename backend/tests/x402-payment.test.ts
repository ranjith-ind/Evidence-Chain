import request from 'supertest'
import { createApp } from '../src/app'
import { prisma } from '../src/services/db.service'
import { AlgorandClient, algos } from '@algorandfoundation/algokit-utils'
import { x402Service, X402Service } from '../src/services/x402.service'
import { HasherService } from '../src/utils/hashing.service'
import algosdk from 'algosdk'

async function runPhase7X402Tests() {
  console.log('====================================================')
  console.log('=== Phase 7 x402 Payment & Verification Test Suite ===')
  console.log('====================================================\n')

  const app = createApp()
  const algorand = AlgorandClient.fromEnvironment()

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

  // Setup test environment
  const deployerAccount = await algorand.account.fromEnvironment('DEPLOYER')
  try {
    const dispenser = await algorand.account.localNetDispenser()
    await algorand.send.payment({
      sender: dispenser.addr,
      receiver: deployerAccount.addr.toString(),
      amount: algos(50),
    })
  } catch {}

  // Ensure deployer user exists in DB
  await prisma.user.upsert({
    where: { walletAddress: deployerAccount.addr.toString() },
    update: {},
    create: {
      walletAddress: deployerAccount.addr.toString(),
      role: 'INVESTIGATOR',
    },
  })

  // Create Case
  const caseNumber = `CASE-X402-${Date.now()}`
  const caseRes = await request(app).post('/api/cases').send({
    caseNumber,
    title: 'Automated x402 Commercial Verification Test Case',
    createdByWallet: deployerAccount.addr.toString(),
  })
  const caseId = caseRes.body.id || caseRes.body.case?.id || caseNumber

  // Prepare & Register Evidence
  const candidateBuffer = Buffer.from(`x402 Commercial Verification Test Payload ${Date.now()}`)
  const targetSha256 = HasherService.hashBuffer(candidateBuffer)

  const prepRes = await request(app)
    .post('/api/evidence/prepare')
    .attach('file', candidateBuffer, 'commercial_test.bin')
    .field('caseId', caseId)
    .field('uploaderAddress', deployerAccount.addr.toString())

  const evidenceId = prepRes.body.evidenceId || prepRes.body.evidence?.evidenceId

  await request(app).post('/api/evidence/register').send({ evidenceId })

  let testPaymentNonce = ''
  let validTxId = ''

  // --- Test 1: POST /api/x402/verify without payment proof returns HTTP 402 Payment Required ---
  try {
    const res = await request(app)
      .post('/api/x402/verify')
      .field('evidenceId', evidenceId)
      .attach('file', candidateBuffer, 'commercial_test.bin')

    assertTest(
      res.status === 402 && res.body.error === 'PAYMENT_REQUIRED' && !!res.headers['x-payment-required'],
      '1. POST /api/x402/verify without payment returns HTTP 402 Payment Required',
    )
  } catch (err: any) {
    assertTest(false, `1. HTTP 402 Check (${err.message})`)
  }

  // --- Test 2: Response contains structured x402-compatible payment requirement schema ---
  try {
    const res = await request(app)
      .post('/api/x402/verify')
      .field('evidenceId', evidenceId)
      .attach('file', candidateBuffer, 'commercial_test.bin')

    const pay = res.body.payment
    testPaymentNonce = pay?.reference || ''

    assertTest(
      pay?.protocol === 'x402/1.0-algorand' &&
        pay?.currency === 'ALGO' &&
        pay?.amountMicroAlgos === 100000 &&
        pay?.recipient === deployerAccount.addr.toString() &&
        pay?.reference?.startsWith('pay_nonce_') &&
        pay?.noteRequirement?.includes(evidenceId),
      '2. Response contains structured x402-compatible payment requirement schema',
    )
  } catch (err: any) {
    assertTest(false, `2. Payment Requirement Schema (${err.message})`)
  }

  // --- Test 3: Invalid payment transaction ID string rejected ---
  try {
    const res = await request(app)
      .post('/api/x402/verify')
      .set('X-Payment-Proof', 'INVALID_TX_ID_123')
      .field('evidenceId', evidenceId)
      .attach('file', candidateBuffer, 'commercial_test.bin')

    assertTest(res.status === 404 && res.body.error === 'TRANSACTION_NOT_FOUND', '3. Invalid payment transaction ID string rejected with HTTP 404')
  } catch (err: any) {
    assertTest(false, `3. Invalid Tx ID (${err.message})`)
  }

  // --- Test 4: Non-existent transaction ID rejected ---
  try {
    const res = await request(app)
      .post('/api/x402/verify')
      .set('X-Payment-Proof', 'K5GZ7NMOM3IB34L6QGPTWQZMLZQZ6O4SM5FJ4LLXBJWK2ZYZCNQQ')
      .field('evidenceId', evidenceId)
      .attach('file', candidateBuffer, 'commercial_test.bin')

    if (res.status !== 404) {
      console.log(`[Test 4 Debug]: status=${res.status}, body=`, res.body)
    }
    assertTest(res.status === 404 && res.body.error === 'TRANSACTION_NOT_FOUND', '4. Non-existent transaction ID rejected with HTTP 404')
  } catch (err: any) {
    assertTest(false, `4. Non-existent Tx ID (${err.message})`)
  }

  // --- Test 5: Execute real Algorand payment transaction on LocalNet ---
  try {
    const algod = algorand.client.algod
    const params = await algod.getTransactionParams().do()

    const note = new TextEncoder().encode(`x402:${evidenceId}:${testPaymentNonce}`)

    const txn = algosdk.makePaymentTxnWithSuggestedParamsFromObject({
      sender: deployerAccount.addr.toString(),
      receiver: deployerAccount.addr.toString(),
      amount: 100000,
      note,
      suggestedParams: params,
    })

    const signedTxn = txn.signTxn(deployerAccount.account.sk)
    const sendResult = (await algod.sendRawTransaction(signedTxn).do()) as any
    validTxId = sendResult.txId || sendResult.txid || sendResult.toString()

    await algosdk.waitForConfirmation(algod, validTxId, 4)

    assertTest(!!validTxId && validTxId.length > 10, `5. Execute real Algorand LocalNet payment transaction (${validTxId.slice(0, 12)}...)`)
  } catch (err: any) {
    assertTest(false, `5. Algorand Payment Execution (${err.message})`)
  }

  // --- Test 6: POST /api/x402/verify with valid payment proof returns HTTP 200 & AUTHENTIC ---
  try {
    const res = await request(app)
      .post('/api/x402/verify')
      .set('X-Payment-Proof', validTxId)
      .set('X-Payment-Reference', testPaymentNonce)
      .field('evidenceId', evidenceId)
      .attach('file', candidateBuffer, 'commercial_test.bin')

    if (res.status !== 200) {
      console.log(`[Test 6 Debug]: status=${res.status}, body=`, res.body)
    }

    assertTest(
      res.status === 200 &&
        res.body.success === true &&
        res.body.report.result === 'AUTHENTIC' &&
        res.body.report.match === true &&
        res.body.report.payment.paymentTxId === validTxId &&
        !!res.headers['x402-receipt-signature'],
      '6. POST /api/x402/verify with valid payment proof returns HTTP 200 & AUTHENTIC report',
    )
  } catch (err: any) {
    assertTest(false, `6. Valid Payment Verification (${err.message})`)
  }

  // --- Test 7: HMAC-SHA256 Receipt signature verified successfully ---
  try {
    const reportPayload = {
      reportId: 'rep_test_123',
      evidenceId,
      result: 'AUTHENTIC' as const,
      calculatedHash: targetSha256,
      registeredHash: targetSha256,
      match: true,
      algorandAppId: '1027',
      verifiedAt: new Date().toISOString(),
      payment: {
        paymentTxId: validTxId,
        paymentReference: testPaymentNonce,
        payerAddress: deployerAccount.addr.toString(),
        amountMicroAlgos: '100000',
        recipientAddress: deployerAccount.addr.toString(),
      },
    }

    const receipt = x402Service.generateCryptographicReceipt(reportPayload)
    const isSignatureValid = X402Service.verifyReceiptSignature(reportPayload, receipt.signature)

    assertTest(isSignatureValid === true, '7. HMAC-SHA256 Receipt signature verified successfully')
  } catch (err: any) {
    assertTest(false, `7. Receipt Signature Check (${err.message})`)
  }

  // --- Test 8: Replay Protection: Re-submitting consumed paymentTxId returns HTTP 409 CONFLICT ---
  try {
    const res = await request(app)
      .post('/api/x402/verify')
      .set('X-Payment-Proof', validTxId)
      .field('evidenceId', evidenceId)
      .attach('file', candidateBuffer, 'commercial_test.bin')

    assertTest(
      res.status === 409 && res.body.error === 'PAYMENT_ALREADY_CONSUMED',
      '8. Replay Protection: Re-submitting consumed paymentTxId returns HTTP 409 CONFLICT',
    )
  } catch (err: any) {
    assertTest(false, `8. Replay Protection (${err.message})`)
  }

  // --- Test 9: PostgreSQL x402_payments table records consumed payment ---
  try {
    const paymentRecord = await prisma.x402Payment.findUnique({
      where: { paymentTxId: validTxId },
    })

    assertTest(
      paymentRecord !== null &&
        paymentRecord?.evidenceId === evidenceId &&
        paymentRecord?.status === 'CONSUMED' &&
        paymentRecord?.amountMicroAlgos.toString() === '100000',
      '9. PostgreSQL x402_payments table records consumed payment record',
    )
  } catch (err: any) {
    assertTest(false, `9. DB Payment Record Check (${err.message})`)
  }

  // --- Test 10: PostgreSQL verification_records logs X402_COMMERCIAL_API source ---
  try {
    const record = await prisma.verificationRecord.findFirst({
      where: { evidenceId, requestSource: 'X402_COMMERCIAL_API' },
    })

    assertTest(
      record !== null && record?.result === 'AUTHENTIC' && record?.paymentTxId === validTxId,
      '10. PostgreSQL verification_records logs X402_COMMERCIAL_API request source',
    )
  } catch (err: any) {
    assertTest(false, `10. DB Verification Log Check (${err.message})`)
  }

  // --- Test 11: Paid verification for altered candidate file returns TAMPERED ---
  try {
    const tamperedBuffer = Buffer.from(`Tampered payload ${Date.now()}`)

    // Create a new valid payment transaction for tampered test
    const algod = algorand.client.algod
    const params = await algod.getTransactionParams().do()
    const tamperedNonce = `pay_nonce_tampered_${Date.now()}`
    const note = new TextEncoder().encode(`x402:${evidenceId}:${tamperedNonce}`)

    const txn = algosdk.makePaymentTxnWithSuggestedParamsFromObject({
      sender: deployerAccount.addr.toString(),
      receiver: deployerAccount.addr.toString(),
      amount: 100000,
      note,
      suggestedParams: params,
    })

    const signedTxn = txn.signTxn(deployerAccount.account.sk)
    const sendResult = (await algod.sendRawTransaction(signedTxn).do()) as any
    const tamperedTxId = sendResult.txId || sendResult.txid || sendResult.toString()

    await algosdk.waitForConfirmation(algod, tamperedTxId, 4)

    const res = await request(app)
      .post('/api/x402/verify')
      .set('X-Payment-Proof', tamperedTxId)
      .field('evidenceId', evidenceId)
      .attach('file', tamperedBuffer, 'tampered_file.bin')

    assertTest(
      res.status === 200 && res.body.report.result === 'TAMPERED' && res.body.report.match === false,
      '11. Paid verification for altered candidate file returns TAMPERED report',
    )
  } catch (err: any) {
    assertTest(false, `11. Tampered File Verification (${err.message})`)
  }

  // --- Test 12: Free verification /api/evidence/verify endpoint still works cleanly ---
  try {
    const res = await request(app)
      .post('/api/evidence/verify')
      .field('evidenceId', evidenceId)
      .attach('file', candidateBuffer, 'commercial_test.bin')

    assertTest(res.status === 200 && res.body.result === 'AUTHENTIC', '12. Existing free verification endpoint /api/evidence/verify still works cleanly')
  } catch (err: any) {
    assertTest(false, `12. Free Verification Check (${err.message})`)
  }

  console.log('\n====================================================')
  console.log(`PHASE 7 X402 TEST RESULTS: ${passed} PASSED, ${failed} FAILED`)
  console.log('====================================================\n')

  await prisma.$disconnect()

  if (failed > 0) {
    process.exit(1)
  }
}

runPhase7X402Tests().catch((err) => {
  console.error('Phase 7 x402 Tests Failed:', err)
  process.exit(1)
})
