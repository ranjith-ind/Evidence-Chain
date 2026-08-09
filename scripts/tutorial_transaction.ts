import { AlgorandClient } from '@algorandfoundation/algokit-utils'
import dotenv from 'dotenv'

dotenv.config()

async function runTransactionTutorial() {
  console.log('=== PHASE 2C: Algorand Transactions & Atomic Group Verification ===')

  const algorand = AlgorandClient.fromEnvironment()
  const sender = await algorand.account.fromEnvironment('DEPLOYER')

  // Create a new receiver account and fund it with 1 ALGO for min balance
  const receiver = algorand.account.random()
  console.log(`Sender Account (DEPLOYER): ${sender.addr}`)
  console.log(`Receiver Account (Random): ${receiver.addr}`)

  // 1. Payment Transaction (Fund receiver)
  console.log('\n--- 1. Payment Transaction ---')
  const payResult = await algorand.send.payment({
    sender: sender.addr,
    receiver: receiver.addr,
    amount: (2).algo(),
  })
  console.log(`✅ Payment TxID: ${payResult.txIds[0]}`)
  console.log(`LORA Payment Tx URL: https://lora.algokit.io/localnet/transaction/${payResult.txIds[0]}`)

  // 2. Create an ASA for testing transactions
  console.log('\n--- 2. Create ASA for Transfer Test ---')
  const assetResult = await algorand.send.assetCreate({
    sender: sender.addr,
    total: 500n,
    decimals: 0,
    assetName: 'TxTestToken',
    unitName: 'TXT',
  })
  const assetId = assetResult.assetId
  console.log(`✅ Created ASA ID: ${assetId.toString()} (TxID: ${assetResult.txIds[0]})`)

  // 3. ASA Opt-In Transaction (Receiver opts into ASA)
  console.log('\n--- 3. ASA Opt-In Transaction ---')
  const optInResult = await algorand.send.assetOptIn({
    sender: receiver.addr,
    assetId: assetId,
    signer: receiver.signer,
  })
  console.log(`✅ ASA Opt-In TxID: ${optInResult.txIds[0]}`)
  console.log(`LORA Opt-In Tx URL: https://lora.algokit.io/localnet/transaction/${optInResult.txIds[0]}`)

  // 4. ASA Transfer Transaction (Sender transfers 50 TXT to Receiver)
  console.log('\n--- 4. ASA Transfer Transaction ---')
  const transferResult = await algorand.send.assetTransfer({
    sender: sender.addr,
    receiver: receiver.addr,
    assetId: assetId,
    amount: 50n,
  })
  console.log(`✅ ASA Transfer TxID: ${transferResult.txIds[0]}`)
  console.log(`LORA Transfer Tx URL: https://lora.algokit.io/localnet/transaction/${transferResult.txIds[0]}`)

  // Verify receiver asset balance
  const receiverAsset = await algorand.asset.getAccountInformation(receiver.addr, assetId)
  console.log(`Receiver Asset Balance: ${receiverAsset.balance.toString()} TXT`)

  // 5. Atomic Transaction Group Verification
  console.log('\n--- 5. Atomic Transaction Group Verification ---')
  // Group containing: 1 ALGO Payment + 25 ASA Transfer executed atomically
  const groupResult = await algorand
    .newGroup()
    .addPayment({
      sender: sender.addr,
      receiver: receiver.addr,
      amount: (1).algo(),
    })
    .addAssetTransfer({
      sender: sender.addr,
      receiver: receiver.addr,
      assetId: assetId,
      amount: 25n,
    })
    .send()

  console.log(`✅ Atomic Transaction Group Executed Successfully!`)
  console.log(`Group ID: ${groupResult.groupId}`)
  console.log(`Group Transaction IDs: ${groupResult.txIds.join(', ')}`)
  console.log(`LORA Group Tx URL: https://lora.algokit.io/localnet/transaction/${groupResult.txIds[0]}`)

  // Final Balance check
  const updatedAssetInfo = await algorand.asset.getAccountInformation(receiver.addr, assetId)
  console.log(`Updated Receiver Asset Balance: ${updatedAssetInfo.balance.toString()} TXT (50 + 25 = 75)`)
}

runTransactionTutorial().catch((err) => {
  console.error('Error running Transaction tutorial:', err)
  process.exit(1)
})
