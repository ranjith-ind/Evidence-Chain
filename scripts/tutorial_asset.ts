import { AlgorandClient } from '@algorandfoundation/algokit-utils'
import dotenv from 'dotenv'

dotenv.config()

async function runAssetTutorial() {
  console.log('=== PHASE 2B: Algorand Asset Workflow Verification ===')
  
  const algorand = AlgorandClient.fromEnvironment()
  const creator = await algorand.account.fromEnvironment('DEPLOYER')

  console.log(`Creator Account: ${creator.addr}`)

  // Create test ASA
  const createResult = await algorand.send.assetCreate({
    sender: creator.addr,
    total: 1000n,
    decimals: 0,
    assetName: 'EvidenceChainTestASA',
    unitName: 'ECTEST',
    url: 'https://evidencechain.org/asset-metadata.json',
  })

  const assetId = createResult.assetId
  const txId = createResult.txIds[0]

  console.log(`✅ Created Test ASA successfully!`)
  console.log(`Asset ID: ${assetId.toString()}`)
  console.log(`Transaction ID: ${txId}`)
  console.log(`LORA Asset URL: https://lora.algokit.io/localnet/asset/${assetId.toString()}`)

  // Get asset info
  const assetInfo = await algorand.asset.getById(assetId)
  console.log(`Asset Name: ${assetInfo.assetName}`)
  console.log(`Unit Name: ${assetInfo.unitName}`)
  console.log(`Total Supply: ${assetInfo.total.toString()}`)
  console.log(`Decimals: ${assetInfo.decimals.toString()}`)
}

runAssetTutorial().catch((err) => {
  console.error('Error running Asset tutorial:', err)
  process.exit(1)
})
