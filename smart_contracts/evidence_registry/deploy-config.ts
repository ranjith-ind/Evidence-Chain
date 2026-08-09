import { AlgorandClient } from '@algorandfoundation/algokit-utils'
import { EvidenceRegistryFactory } from '../artifacts/evidence_registry/EvidenceRegistryClient'

export async function deploy() {
  console.log('=== Deploying EvidenceRegistry Smart Contract ===')

  const algorand = AlgorandClient.fromEnvironment()
  const deployer = await algorand.account.fromEnvironment('DEPLOYER')

  const factory = algorand.client.getTypedAppFactory(EvidenceRegistryFactory, {
    defaultSender: deployer.addr,
  })

  const { appClient, result } = await factory.deploy({
    onUpdate: 'append',
    onSchemaBreak: 'append',
  })

  console.log(`✅ App ID: ${appClient.appClient.appId}`)
  console.log(`✅ App Address: ${appClient.appAddress}`)
  console.log(`Deployment Operation: ${result.operationPerformed}`)

  // Fund app account for Box MBR (5 ALGO buffer)
  console.log('Funding EvidenceRegistry contract account for Box MBR...')
  await algorand.send.payment({
    sender: deployer.addr,
    receiver: appClient.appAddress,
    amount: (5).algo(),
  })
  console.log('✅ Funded contract account with 5 ALGO for Box MBR')

  // Perform initial verification call
  const sampleEvidenceId = 'ev-deploy-check-001'
  const sampleCaseId = 'CASE-DEPLOY-2026'
  const sampleHash = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
  const sampleCid = 'QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco'

  const boxEv = new Uint8Array(Buffer.concat([Buffer.from('ev:'), Buffer.from(sampleEvidenceId)]))
  const boxCc = new Uint8Array(Buffer.concat([Buffer.from('cc:'), Buffer.from(sampleEvidenceId)]))
  const boxCh0 = new Uint8Array(
    Buffer.concat([Buffer.from('ch:'), Buffer.from(sampleEvidenceId), Buffer.from(':0')]),
  )

  console.log(`Registering sample evidence record (${sampleEvidenceId})...`)
  const regResult = await appClient.send.registerEvidence({
    args: {
      evidenceId: sampleEvidenceId,
      caseId: sampleCaseId,
      evidenceHash: sampleHash,
      ipfsCid: sampleCid,
    },
    boxReferences: [boxEv, boxCc, boxCh0],
  })

  console.log(`✅ Sample Evidence Registered via Tx: ${regResult.transaction.txID()}`)

  const evidenceRecord = await appClient.send.getEvidence({
    args: { evidenceId: sampleEvidenceId },
    boxReferences: [boxEv],
  })
  if (evidenceRecord.return) {
    console.log(
      `✅ Retrieved EvidenceRecord: Case=${evidenceRecord.return.caseId}, Status=${evidenceRecord.return.status}, Uploader=${evidenceRecord.return.uploader}`,
    )
  }

  const verifyMatch = await appClient.send.verifyEvidence({
    args: { evidenceId: sampleEvidenceId, providedHash: sampleHash },
    boxReferences: [boxEv],
  })
  console.log(`✅ Hash Verification Result: ${verifyMatch.return}`)
}
