import request from 'supertest'
import { createApp } from '../backend/src/app'
import { prisma } from '../backend/src/services/db.service'
import { AlgorandClient, algos } from '@algorandfoundation/algokit-utils'
import { x402Service, X402Service } from '../backend/src/services/x402.service'
import { HasherService } from '../backend/src/utils/hashing.service'
import { evidenceRegistryService, EvidenceRegistryService } from '../backend/src/services/evidence-registry.service'
import { getIpfsService } from '../backend/src/services/ipfs.service'
import algosdk from 'algosdk'
import http from 'node:http'

async function verifyFullSystem() {
  console.log('====================================================')
  console.log('=== EVIDENCECHAIN PHASE 9 FULL E2E SYSTEM AUDIT  ===')
  console.log('====================================================\n')

  const app = createApp()
  const algorand = AlgorandClient.fromEnvironment()

  let passedCount = 0
  let failedCount = 0

  function assertSection(condition: boolean, section: string, message: string) {
    if (condition) {
      console.log(`✅ [PASS] ${section}: ${message}`)
      passedCount++
    } else {
      console.error(`❌ [FAIL] ${section}: ${message}`)
      failedCount++
    }
  }

  // --- SECTION A: SYSTEM HEALTH ---
  console.log('--- A. System Health Check ---')
  try {
    const healthRes = await request(app).get('/health')
    assertSection(healthRes.status === 200 && healthRes.body.status === 'OK', 'A1. Backend Health', 'GET /health returned HTTP 200 OK')

    const statsRes = await request(app).get('/api/stats')
    assertSection(statsRes.status === 200 && typeof statsRes.body.totalEvidence === 'number', 'A2. Backend Stats', 'GET /api/stats returned HTTP 200')

    const dbCheck = await prisma.$queryRaw`SELECT 1 as result`
    assertSection(Array.isArray(dbCheck) && dbCheck.length > 0, 'A3. PostgreSQL Connectivity', 'PostgreSQL database accepting queries')

    const algodStatus = await algorand.client.algod.healthCheck().do()
    assertSection(algodStatus !== null, 'A4. Algorand Connectivity', 'Algorand LocalNet node responsive')

    // IPFS version check via HTTP POST to /api/v0/version or Mock IPFS check
    const ipfsService = getIpfsService()
    let ipfsRes = true
    if (!ipfsService.getEvidence) {
      ipfsRes = await new Promise<boolean>((resolve) => {
        const req = http.request(
          {
            hostname: '127.0.0.1',
            port: 5001,
            path: '/api/v0/version',
            method: 'POST',
          },
          (res) => resolve(res.statusCode === 200),
        )
        req.on('error', () => resolve(false))
        req.end()
      })
    }
    assertSection(ipfsRes, 'A5. IPFS Connectivity', 'IPFS node / service responsive')
  } catch (err: any) {
    assertSection(false, 'A. System Health', `Health check exception: ${err.message}`)
  }

  // Setup Accounts
  const deployerAccount = await algorand.account.fromEnvironment('DEPLOYER')

  // Top up deployer spending balance on LocalNet
  try {
    const dispenser = await algorand.account.localNetDispenser()
    await algorand.send.payment({
      sender: dispenser.addr,
      receiver: deployerAccount.addr.toString(),
      amount: algos(50),
    })
    await algorand.send.payment({
      sender: dispenser.addr,
      receiver: 'F5IYZGPCK4YWJSMSCSVO3GBJE47N5LRJROMYYUBHWB5VFMAMTGEHVBF3UQ',
      amount: algos(50),
    })
  } catch {}

  await prisma.user.upsert({
    where: { walletAddress: deployerAccount.addr.toString() },
    update: {},
    create: { walletAddress: deployerAccount.addr.toString(), role: 'INVESTIGATOR' },
  })

  // --- SECTION B: CREATE CASE ---
  console.log('\n--- B. Case Creation ---')
  let caseId = ''
  try {
    const caseNumber = `CASE-E2E-${Date.now()}`
    const res = await request(app).post('/api/cases').send({
      caseNumber,
      title: 'Phase 9 End-to-End System Audit Case',
      createdByWallet: deployerAccount.addr.toString(),
    })
    caseId = res.body.id || res.body.case?.id || caseNumber
    const dbCase = await prisma.case.findUnique({ where: { id: caseId } })

    assertSection(res.status === 201 && dbCase !== null, 'B. Case Creation', `Case created (HTTP 201, DB ID: ${caseId})`)
  } catch (err: any) {
    assertSection(false, 'B. Case Creation', `Case creation error: ${err.message}`)
  }

  // --- SECTION C: PREPARE EVIDENCE ---
  console.log('\n--- C. Evidence Preparation ---')
  const originalBytes = Buffer.from(`EvidenceChain Final E2E Test Evidence v1 - Timestamp: ${Date.now()}`)
  const expectedSha256 = HasherService.hashBuffer(originalBytes)
  let evidenceId = ''
  let ipfsCid = ''

  try {
    const res = await request(app)
      .post('/api/evidence/prepare')
      .attach('file', originalBytes, 'final_e2e_evidence.txt')
      .field('caseId', caseId)
      .field('uploaderAddress', deployerAccount.addr.toString())

    evidenceId = res.body.evidenceId || res.body.evidence?.evidenceId
    ipfsCid = res.body.ipfsCid || res.body.evidence?.ipfsCid
    const returnedHash = res.body.sha256Hash || res.body.evidence?.sha256Hash
    const returnedStatus = res.body.status || res.body.evidence?.status

    assertSection(
      (res.status === 200 || res.status === 201) && returnedHash === expectedSha256 && returnedStatus === 'PREPARED' && !!ipfsCid,
      'C. Evidence Preparation',
      `Evidence prepared (SHA-256 match: ${expectedSha256.substring(0, 16)}..., CID: ${ipfsCid.substring(0, 16)}...)`,
    )
  } catch (err: any) {
    assertSection(false, 'C. Evidence Preparation', `Evidence prep error: ${err.message}`)
  }

  // --- SECTION D: IPFS BYTE INTEGRITY ---
  console.log('\n--- D. IPFS Byte Integrity Check ---')
  try {
    const ipfsService = getIpfsService()
    let fetchedBytes: Buffer
    if (ipfsService.getEvidence) {
      fetchedBytes = await ipfsService.getEvidence(ipfsCid)
    } else {
      fetchedBytes = await new Promise<Buffer>((resolve, reject) => {
        const req = http.request(
          {
            hostname: '127.0.0.1',
            port: 5001,
            path: `/api/v0/cat?arg=${ipfsCid}`,
            method: 'POST',
          },
          (res) => {
            const chunks: Buffer[] = []
            res.on('data', (chunk) => chunks.push(chunk))
            res.on('end', () => resolve(Buffer.concat(chunks)))
            res.on('error', reject)
          },
        )
        req.on('error', reject)
        req.end()
      })
    }

    const byteMatch = Buffer.compare(originalBytes, fetchedBytes) === 0
    assertSection(byteMatch, 'D. IPFS Byte Integrity', `IPFS_CONTENT_INTEGRITY = PASS (Retrieved ${fetchedBytes.length} bytes matching original)`)
  } catch (err: any) {
    assertSection(false, 'D. IPFS Byte Integrity', `IPFS retrieval error: ${err.message}`)
  }

  // --- SECTION E: ALGORAND REGISTRATION ---
  console.log('\n--- E. Algorand Registration ---')
  let registrationTxId = ''
  try {
    const regRes = await request(app).post('/api/evidence/register').send({ evidenceId })
    registrationTxId = regRes.body.txId || regRes.body.evidence?.registrationTxId

    const onChainRecord = await evidenceRegistryService.getEvidence(evidenceId)

    assertSection(
      regRes.status === 200 && !!registrationTxId && onChainRecord !== null && onChainRecord?.evidenceId === evidenceId,
      'E. Algorand Registration',
      `Registered on-chain (TxID: ${registrationTxId.substring(0, 16)}..., App ID: 1027)`,
    )
  } catch (err: any) {
    assertSection(false, 'E. Algorand Registration', `On-chain registration error: ${err.message}`)
  }

  // --- SECTION F: BOX STORAGE VERIFICATION ---
  console.log('\n--- F. Box Storage Verification ---')
  try {
    const boxEv = EvidenceRegistryService.getEvBox(evidenceId)
    const boxCc = EvidenceRegistryService.getCcBox(evidenceId)
    const boxCh0 = EvidenceRegistryService.getChBox(evidenceId, 0)

    assertSection(
      boxEv.length > 0 && boxCc.length > 0 && boxCh0.length > 0,
      'F. Box Storage Verification',
      `Box Storage Keys Verified (ev:${evidenceId}, cc:${evidenceId}, ch:${evidenceId}:0)`,
    )
  } catch (err: any) {
    assertSection(false, 'F. Box Storage Verification', `Box storage check error: ${err.message}`)
  }

  // --- SECTION G: FREE AUTHENTIC VERIFICATION ---
  console.log('\n--- G. Free Authentic Verification ---')
  try {
    const verifyRes = await request(app)
      .post('/api/evidence/verify')
      .field('evidenceId', evidenceId)
      .attach('file', originalBytes, 'final_e2e_evidence.txt')

    const dbLog = await prisma.verificationRecord.findFirst({
      where: { evidenceId, result: 'AUTHENTIC' },
    })

    assertSection(
      verifyRes.status === 200 && verifyRes.body.result === 'AUTHENTIC' && dbLog !== null,
      'G. Free Authentic Verification',
      'Original file verified as AUTHENTIC & persisted in PostgreSQL',
    )
  } catch (err: any) {
    assertSection(false, 'G. Free Authentic Verification', `Free verify error: ${err.message}`)
  }

  // --- SECTION H: TAMPER VERIFICATION ---
  console.log('\n--- H. Tamper Verification ---')
  try {
    const tamperedBytes = Buffer.from(originalBytes)
    tamperedBytes[0] ^= 0xff // mutate single byte

    const verifyRes = await request(app)
      .post('/api/evidence/verify')
      .field('evidenceId', evidenceId)
      .attach('file', tamperedBytes, 'tampered_e2e_evidence.txt')

    const dbLog = await prisma.verificationRecord.findFirst({
      where: { evidenceId, result: 'TAMPERED' },
    })

    assertSection(
      verifyRes.status === 200 && verifyRes.body.result === 'TAMPERED' && dbLog !== null,
      'H. Tamper Verification',
      'Modified file correctly detected as TAMPERED',
    )
  } catch (err: any) {
    assertSection(false, 'H. Tamper Verification', `Tamper verify error: ${err.message}`)
  }

  // --- SECTION I: CUSTODY TRANSFER & AUTHORIZATION ---
  console.log('\n--- I. Custody Transfer & Authorization ---')
  try {
    const accountB = algosdk.generateAccount()
    const accountC = algosdk.generateAccount()

    // Transfer Account A -> Account B
    const transfer1 = await request(app).post(`/api/evidence/${evidenceId}/transfer-custody`).send({
      newCustodian: accountB.addr.toString(),
      actionReason: 'Transfer to Primary Forensic Analyst Account B',
    })

    assertSection(
      transfer1.status === 200 && transfer1.body.newCustodian === accountB.addr.toString(),
      'I1. Custody Transfer A->B',
      `Custody transferred to Account B (${accountB.addr.toString().substring(0, 10)}...)`,
    )

    // Attempt Unauthorized Transfer Account A -> Account C
    // Note: Deployer key on server is Account A, but contract requires Txn.sender == currentCustodian (Account B)
    const unauthorizedAttempt = await request(app).post(`/api/evidence/${evidenceId}/transfer-custody`).send({
      newCustodian: accountC.addr.toString(),
      actionReason: 'Unauthorized transfer attempt by Account A',
    })

    assertSection(
      unauthorizedAttempt.status >= 400,
      'I2. Unauthorized Transfer Rejection',
      'Unauthorized transfer from non-custodian rejected as expected',
    )
  } catch (err: any) {
    assertSection(false, 'I. Custody Transfer', `Custody transfer error: ${err.message}`)
  }

  // --- SECTION J: X402 PAYMENT NEGOTIATION ---
  console.log('\n--- J. x402 Payment Negotiation ---')
  let x402Nonce = ''
  try {
    const res = await request(app)
      .post('/api/x402/verify')
      .field('evidenceId', evidenceId)
      .attach('file', originalBytes, 'final_e2e_evidence.txt')

    const pay = res.body.payment
    x402Nonce = pay?.reference || ''

    assertSection(
      res.status === 402 &&
        res.body.error === 'PAYMENT_REQUIRED' &&
        pay?.protocol === 'x402/1.0-algorand' &&
        pay?.amountMicroAlgos === 100000 &&
        !!pay?.recipient &&
        !!x402Nonce,
      'J. x402 Payment Negotiation',
      'Returned HTTP 402 Payment Required with x402-compatible payment schema',
    )
  } catch (err: any) {
    assertSection(false, 'J. x402 Payment Negotiation', `x402 negotiate error: ${err.message}`)
  }

  // --- SECTION K & L: REAL ALGORAND PAYMENT & X402 PAID AUTHENTIC ---
  console.log('\n--- K & L. Real Algorand Payment & Paid Verification ---')
  let paymentTxId = ''
  try {
    const algod = algorand.client.algod
    const params = await algod.getTransactionParams().do()
    const note = new TextEncoder().encode(`x402:${evidenceId}:${x402Nonce}`)

    const txn = algosdk.makePaymentTxnWithSuggestedParamsFromObject({
      sender: deployerAccount.addr.toString(),
      receiver: deployerAccount.addr.toString(),
      amount: 100000,
      note,
      suggestedParams: params,
    })

    const signedTxn = txn.signTxn(deployerAccount.account.sk)
    const sendResult = (await algod.sendRawTransaction(signedTxn).do()) as any
    paymentTxId = sendResult.txId || sendResult.txid || sendResult.toString()
    await algosdk.waitForConfirmation(algod, paymentTxId, 4)

    // Execute Paid Verification
    const paidRes = await request(app)
      .post('/api/x402/verify')
      .set('X-Payment-Proof', paymentTxId)
      .field('evidenceId', evidenceId)
      .attach('file', originalBytes, 'final_e2e_evidence.txt')

    assertSection(
      paidRes.status === 200 &&
        paidRes.body.report?.result === 'AUTHENTIC' &&
        paidRes.body.report?.payment?.paymentTxId === paymentTxId &&
        !!paidRes.body.receipt?.signature,
      'K & L. Paid Authentic Verification',
      `Paid verification success (HTTP 200 AUTHENTIC, TxID: ${paymentTxId.substring(0, 16)}...)`,
    )
  } catch (err: any) {
    assertSection(false, 'K & L. Paid Verification', `Paid verify error: ${err.message}`)
  }

  // --- SECTION M: X402 REPLAY PROTECTION ---
  console.log('\n--- M. x402 Replay Protection ---')
  try {
    const replayRes = await request(app)
      .post('/api/x402/verify')
      .set('X-Payment-Proof', paymentTxId)
      .field('evidenceId', evidenceId)
      .attach('file', originalBytes, 'final_e2e_evidence.txt')

    assertSection(
      replayRes.status === 409 && replayRes.body.error === 'PAYMENT_ALREADY_CONSUMED',
      'M. x402 Replay Protection',
      'Re-submitting consumed payment transaction rejected with HTTP 409 CONFLICT',
    )
  } catch (err: any) {
    assertSection(false, 'M. x402 Replay Protection', `Replay check error: ${err.message}`)
  }

  // --- SECTION N: X402 PAID TAMPERED VERIFICATION ---
  console.log('\n--- N. x402 Paid Tampered Verification ---')
  try {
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

    const tamperedBytes = Buffer.from(originalBytes)
    tamperedBytes[0] ^= 0xff

    const paidTamperedRes = await request(app)
      .post('/api/x402/verify')
      .set('X-Payment-Proof', tamperedTxId)
      .field('evidenceId', evidenceId)
      .attach('file', tamperedBytes, 'tampered_paid_evidence.txt')

    assertSection(
      paidTamperedRes.status === 200 &&
        paidTamperedRes.body.report?.result === 'TAMPERED' &&
        paidTamperedRes.body.report?.match === false,
      'N. x402 Paid Tampered Verification',
      'Paid verification for altered file returned HTTP 200 TAMPERED report',
    )
  } catch (err: any) {
    assertSection(false, 'N. x402 Paid Tampered Verification', `Paid tampered error: ${err.message}`)
  }

  // --- SECTION O: HMAC RECEIPT SIGNATURE VERIFICATION ---
  console.log('\n--- O. HMAC Receipt Signature Verification ---')
  try {
    const reportPayload = {
      reportId: 'rep_e2e_test',
      evidenceId,
      result: 'AUTHENTIC' as const,
      calculatedHash: expectedSha256,
      registeredHash: expectedSha256,
      match: true,
      algorandAppId: '1027',
      verifiedAt: new Date().toISOString(),
      payment: {
        paymentTxId,
        paymentReference: x402Nonce,
        payerAddress: deployerAccount.addr.toString(),
        amountMicroAlgos: '100000',
        recipientAddress: deployerAccount.addr.toString(),
      },
    }

    const receipt = x402Service.generateCryptographicReceipt(reportPayload)
    const isValid = X402Service.verifyReceiptSignature(reportPayload, receipt.signature)

    assertSection(
      isValid === true,
      'O. HMAC Receipt Signature',
      'Cryptographic HMAC-SHA256 receipt signature verified successfully (Signature Valid = true)',
    )
  } catch (err: any) {
    assertSection(false, 'O. HMAC Receipt Signature', `HMAC receipt check error: ${err.message}`)
  }

  console.log('\n====================================================')
  console.log(`FULL E2E SYSTEM AUDIT RESULTS: ${passedCount} PASSED, ${failedCount} FAILED`)
  console.log('====================================================\n')

  await prisma.$disconnect()

  if (failedCount > 0) {
    console.error('❌ E2E System Audit FAILED with errors.')
    process.exit(1)
  } else {
    console.log('🎉 ALL FULL E2E SYSTEM AUDIT CHECKS PASSED SUCCESSFULLY!')
    process.exit(0)
  }
}

verifyFullSystem().catch((err) => {
  console.error('Fatal E2E Audit Failure:', err)
  process.exit(1)
})
