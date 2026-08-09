import { AlgorandClient } from '@algorandfoundation/algokit-utils'
import { EvidenceRegistryFactory } from '../artifacts/evidence_registry/EvidenceRegistryClient'
import dotenv from 'dotenv'

dotenv.config()

async function runEvidenceRegistryTests() {
  console.log('====================================================')
  console.log('=== EvidenceRegistry Smart Contract Test Suite ===')
  console.log('====================================================\n')

  const algorand = AlgorandClient.fromEnvironment()
  const accountA = await algorand.account.fromEnvironment('DEPLOYER')
  const accountB = algorand.account.random()
  const accountC = algorand.account.random()

  // Fund test accounts B and C with 2 ALGO for transactions
  await algorand.send.payment({ sender: accountA.addr, receiver: accountB.addr, amount: (2).algo() })
  await algorand.send.payment({ sender: accountA.addr, receiver: accountC.addr, amount: (2).algo() })

  const factory = algorand.client.getTypedAppFactory(EvidenceRegistryFactory, {
    defaultSender: accountA.addr,
  })

  // Deploy fresh instance of EvidenceRegistry
  const { appClient } = await factory.deploy({ onUpdate: 'append', onSchemaBreak: 'append' })
  const appId = appClient.appClient.appId
  console.log(`Deployed EvidenceRegistry App ID: ${appId}`)
  console.log(`App Address: ${appClient.appAddress}\n`)

  // Fund app account for Box MBR (5 ALGO buffer)
  await algorand.send.payment({
    sender: accountA.addr,
    receiver: appClient.appAddress,
    amount: (5).algo(),
  })
  console.log('✅ Funded contract account with 5 ALGO for Box MBR\n')

  // Helper box reference builder
  const getBoxRefs = (id: string, index = 0) => [
    new Uint8Array(Buffer.concat([Buffer.from('ev:'), Buffer.from(id)])),
    new Uint8Array(Buffer.concat([Buffer.from('cc:'), Buffer.from(id)])),
    new Uint8Array(Buffer.concat([Buffer.from('ch:'), Buffer.from(id), Buffer.from(`:${index}`)]))
  ]

  let passedTests = 0
  let failedTests = 0

  function assertTest(condition: boolean, testName: string) {
    if (condition) {
      console.log(`✅ PASS: ${testName}`)
      passedTests++
    } else {
      console.error(`❌ FAIL: ${testName}`)
      failedTests++
    }
  }

  // --- Test 1: Register evidence successfully ---
  const evId1 = 'EVID-TEST-001'
  const caseId1 = 'CASE-2026-ALPHA'
  const hash1 = 'a591a6d40bf420404a011733cfb7b190d62c65bf0bcda32b57b277d9ad9f146e'
  const cid1 = 'QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG'

  try {
    const regResult = await appClient.send.registerEvidence({
      args: { evidenceId: evId1, caseId: caseId1, evidenceHash: hash1, ipfsCid: cid1 },
      boxReferences: getBoxRefs(evId1, 0),
    })
    assertTest(!!regResult.transaction.txID(), '1. Register evidence successfully')
  } catch (err: any) {
    assertTest(false, `1. Register evidence successfully (${err.message})`)
  }

  // --- Test 2: Read evidence successfully ---
  try {
    const record = await appClient.send.getEvidence({
      args: { evidenceId: evId1 },
      boxReferences: [getBoxRefs(evId1)[0]],
    })
    const isOk =
      record.return !== undefined &&
      record.return.evidenceId === evId1 &&
      record.return.caseId === caseId1 &&
      record.return.evidenceHash === hash1 &&
      record.return.ipfsCid === cid1 &&
      record.return.uploader === accountA.addr.toString() &&
      record.return.currentCustodian === accountA.addr.toString() &&
      record.return.status === 'REGISTERED'

    assertTest(isOk, '2. Read evidence successfully')
  } catch (err: any) {
    assertTest(false, `2. Read evidence successfully (${err.message})`)
  }

  // --- Test 3: Verify correct hash returns true ---
  try {
    const match = await appClient.send.verifyEvidence({
      args: { evidenceId: evId1, providedHash: hash1 },
      boxReferences: [getBoxRefs(evId1)[0]],
    })
    assertTest(match.return === true, '3. Verify correct hash returns true')
  } catch (err: any) {
    assertTest(false, `3. Verify correct hash returns true (${err.message})`)
  }

  // --- Test 4: Verify incorrect hash returns false ---
  try {
    const tamperedHash = '0000000000000000000000000000000000000000000000000000000000000000'
    const match = await appClient.send.verifyEvidence({
      args: { evidenceId: evId1, providedHash: tamperedHash },
      boxReferences: [getBoxRefs(evId1)[0]],
    })
    assertTest(match.return === false, '4. Verify incorrect hash returns false')
  } catch (err: any) {
    assertTest(false, `4. Verify incorrect hash returns false (${err.message})`)
  }

  // --- Test 5: Duplicate evidenceId is rejected ---
  try {
    await appClient.send.registerEvidence({
      args: { evidenceId: evId1, caseId: 'CASE-DUP', evidenceHash: hash1, ipfsCid: cid1 },
      boxReferences: getBoxRefs(evId1, 0),
    })
    assertTest(false, '5. Duplicate evidenceId is rejected')
  } catch (err: any) {
    assertTest(err.message.includes('Evidence record already exists'), '5. Duplicate evidenceId is rejected')
  }

  // --- Test 6: Empty evidenceHash is rejected ---
  try {
    await appClient.send.registerEvidence({
      args: { evidenceId: 'EVID-EMPTY-HASH', caseId: caseId1, evidenceHash: '', ipfsCid: cid1 },
      boxReferences: getBoxRefs('EVID-EMPTY-HASH', 0),
    })
    assertTest(false, '6. Empty evidenceHash is rejected')
  } catch (err: any) {
    assertTest(err.message.includes('evidenceHash cannot be empty'), '6. Empty evidenceHash is rejected')
  }

  // --- Test 7: Empty caseId is rejected ---
  try {
    await appClient.send.registerEvidence({
      args: { evidenceId: 'EVID-EMPTY-CASE', caseId: '', evidenceHash: hash1, ipfsCid: cid1 },
      boxReferences: getBoxRefs('EVID-EMPTY-CASE', 0),
    })
    assertTest(false, '7. Empty caseId is rejected')
  } catch (err: any) {
    assertTest(err.message.includes('caseId cannot be empty'), '7. Empty caseId is rejected')
  }

  // --- Test 8: Empty ipfsCid is rejected ---
  try {
    await appClient.send.registerEvidence({
      args: { evidenceId: 'EVID-EMPTY-CID', caseId: caseId1, evidenceHash: hash1, ipfsCid: '' },
      boxReferences: getBoxRefs('EVID-EMPTY-CID', 0),
    })
    assertTest(false, '8. Empty ipfsCid is rejected')
  } catch (err: any) {
    assertTest(err.message.includes('ipfsCid cannot be empty'), '8. Empty ipfsCid is rejected')
  }

  // --- Test 9: Uploader is recorded correctly ---
  try {
    const record = await appClient.send.getEvidence({
      args: { evidenceId: evId1 },
      boxReferences: [getBoxRefs(evId1)[0]],
    })
    assertTest(record.return !== undefined && record.return.uploader === accountA.addr.toString(), '9. Uploader is recorded correctly')
  } catch (err: any) {
    assertTest(false, `9. Uploader is recorded correctly (${err.message})`)
  }

  // --- Test 10: Original evidenceHash cannot be changed ---
  try {
    const recordBefore = await appClient.send.getEvidence({
      args: { evidenceId: evId1 },
      boxReferences: [getBoxRefs(evId1)[0]],
    })
    // Perform a custody transfer
    await appClient.send.transferCustody({
      args: { evidenceId: evId1, newCustodian: accountB.addr.toString(), actionReason: 'Transfer to B' },
      boxReferences: [getBoxRefs(evId1)[0], getBoxRefs(evId1)[1], getBoxRefs(evId1, 1)[2]],
    })
    const recordAfter = await appClient.send.getEvidence({
      args: { evidenceId: evId1 },
      boxReferences: [getBoxRefs(evId1)[0]],
    })
    assertTest(
      recordBefore.return !== undefined &&
      recordAfter.return !== undefined &&
      recordBefore.return.evidenceHash === recordAfter.return.evidenceHash,
      '10. Original evidenceHash cannot be changed',
    )
  } catch (err: any) {
    assertTest(false, `10. Original evidenceHash cannot be changed (${err.message})`)
  }

  // --- Test 11: Custody transfer succeeds for authorized caller (currentCustodian B -> C) ---
  const appClientAsB = factory.getAppClientById({ appId, defaultSender: accountB.addr, defaultSigner: accountB.signer })
  try {
    const transferRes = await appClientAsB.send.transferCustody({
      args: { evidenceId: evId1, newCustodian: accountC.addr.toString(), actionReason: 'Transfer B to C' },
      boxReferences: [getBoxRefs(evId1)[0], getBoxRefs(evId1)[1], getBoxRefs(evId1, 2)[2]],
    })
    assertTest(!!transferRes.transaction.txID(), '11. Custody transfer succeeds for authorized caller')
  } catch (err: any) {
    assertTest(false, `11. Custody transfer succeeds for authorized caller (${err.message})`)
  }

  // --- Test 12 & 13: STRICT SECURITY TEST: After A transferred custody to B, and B to C:
  // Account A (former uploader/custodian) trying to transfer custody A -> C MUST FAIL.
  // Account C (current custodian) trying to transfer C -> B MUST SUCCEED. ---
  try {
    // Attempt unauthorized transfer A -> B (A is no longer current custodian; C is current custodian)
    await appClient.send.transferCustody({
      args: { evidenceId: evId1, newCustodian: accountB.addr.toString(), actionReason: 'Unauthorized transfer by A' },
      boxReferences: [getBoxRefs(evId1)[0], getBoxRefs(evId1)[1], getBoxRefs(evId1, 3)[2]],
    })
    assertTest(false, '12. Security Test: Unauthorized custody transfer by former custodian A fails')
  } catch (err: any) {
    assertTest(
      err.message.includes('Unauthorized: Txn.sender is not current custodian'),
      '12. Security Test: Unauthorized custody transfer by former custodian A fails (correctly rejected)',
    )
  }

  // Now current custodian C transfers back C -> B
  const appClientAsC = factory.getAppClientById({ appId, defaultSender: accountC.addr, defaultSigner: accountC.signer })
  try {
    const transferResC = await appClientAsC.send.transferCustody({
      args: { evidenceId: evId1, newCustodian: accountB.addr.toString(), actionReason: 'Authorized transfer by current custodian C to B' },
      boxReferences: [getBoxRefs(evId1)[0], getBoxRefs(evId1)[1], getBoxRefs(evId1, 3)[2]],
    })
    assertTest(!!transferResC.transaction.txID(), '13. Security Test: Custody transfer by current custodian C to B succeeds')
  } catch (err: any) {
    assertTest(false, `13. Security Test: Custody transfer by current custodian C to B succeeds (${err.message})`)
  }

  // --- Test 14: Custody history remains auditable ---
  try {
    const countRes = await appClient.send.getCustodyCount({
      args: { evidenceId: evId1 },
      boxReferences: [getBoxRefs(evId1)[0], getBoxRefs(evId1)[1]],
    })

    // Total transfers so far: 0 (initial), 1 (A->B), 2 (B->C), 3 (C->B) = count is 4
    assertTest(countRes.return === 4n, `14. Custody history count is accurate (expected 4, got ${countRes.return})`)

    const entry0 = await appClient.send.getCustodyEntry({
      args: { evidenceId: evId1, index: 0n },
      boxReferences: [getBoxRefs(evId1, 0)[2]],
    })
    assertTest(entry0.return !== undefined && entry0.return.actionReason === 'INITIAL_REGISTRATION', '14b. Custody entry #0 is INITIAL_REGISTRATION')
  } catch (err: any) {
    assertTest(false, `14. Custody history remains auditable (${err.message})`)
  }

  // --- Test 15: Multiple evidence records can coexist without overwriting ---
  const evId2 = 'EVID-TEST-002'
  const caseId2 = 'CASE-2026-BETA'
  const hash2 = 'c2e88a032049e29a9ed71158652d80d7c36e4f3583adcf907c0f1659779bf10e'
  const cid2 = 'QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdH'

  try {
    await appClient.send.registerEvidence({
      args: { evidenceId: evId2, caseId: caseId2, evidenceHash: hash2, ipfsCid: cid2 },
      boxReferences: getBoxRefs(evId2, 0),
    })

    const rec1 = await appClient.send.getEvidence({
      args: { evidenceId: evId1 },
      boxReferences: [getBoxRefs(evId1)[0]],
    })
    const rec2 = await appClient.send.getEvidence({
      args: { evidenceId: evId2 },
      boxReferences: [getBoxRefs(evId2)[0]],
    })

    const coexistOk =
      rec1.return !== undefined &&
      rec2.return !== undefined &&
      rec1.return.evidenceId === evId1 &&
      rec2.return.evidenceId === evId2

    assertTest(coexistOk, '15. Multiple evidence records can coexist without overwriting')
  } catch (err: any) {
    assertTest(false, `15. Multiple evidence records can coexist without overwriting (${err.message})`)
  }

  console.log('\n====================================================')
  console.log(`TEST RESULTS: ${passedTests} PASSED, ${failedTests} FAILED`)
  console.log('====================================================\n')

  if (failedTests > 0) {
    process.exit(1)
  }
}

runEvidenceRegistryTests().catch((err) => {
  console.error('Error running EvidenceRegistry test suite:', err)
  process.exit(1)
})
