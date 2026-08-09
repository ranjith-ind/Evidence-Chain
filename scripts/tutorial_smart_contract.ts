import { AlgorandClient } from '@algorandfoundation/algokit-utils'
import { HelloWorldFactory } from '../smart_contracts/artifacts/hello_world/HelloWorldClient'
import dotenv from 'dotenv'
import fs from 'node:fs'
import path from 'node:path'

dotenv.config()

async function runSmartContractTutorial() {
  console.log('=== PHASE 2D: Existing HelloWorld Smart Contract Verification ===')

  // 1. Verify Artifact Existence
  const artifactDir = path.resolve(__dirname, '../smart_contracts/artifacts/hello_world')
  const artifacts = [
    'HelloWorld.approval.teal',
    'HelloWorld.clear.teal',
    'HelloWorld.arc32.json',
    'HelloWorld.arc56.json',
    'HelloWorldClient.ts',
  ]

  console.log('\n--- 1. Artifact Verification ---')
  for (const file of artifacts) {
    const filePath = path.join(artifactDir, file)
    const exists = fs.existsSync(filePath)
    console.log(`${exists ? '✅' : '❌'} ${file}: ${exists ? 'EXISTS' : 'MISSING'}`)
  }

  // 2. Deploy Smart Contract to LocalNet
  console.log('\n--- 2. Smart Contract Deployment ---')
  const algorand = AlgorandClient.fromEnvironment()
  const deployer = await algorand.account.fromEnvironment('DEPLOYER')

  const factory = algorand.client.getTypedAppFactory(HelloWorldFactory, {
    defaultSender: deployer.addr,
  })

  const { appClient, result } = await factory.deploy({ onUpdate: 'append', onSchemaBreak: 'append' })

  console.log(`✅ Application ID: ${appClient.appClient.appId}`)
  console.log(`✅ Application Address: ${appClient.appAddress}`)
  console.log(`Deployment Operation: ${result.operationPerformed}`)
  console.log(`LORA App URL: https://lora.algokit.io/localnet/application/${appClient.appClient.appId}`)

  // 3. Call Smart Contract Method
  console.log('\n--- 3. Contract Method Execution (hello) ---')
  const helloCall = await appClient.send.hello({
    args: { name: 'EvidenceChain Verifier' },
  })

  console.log(`✅ Transaction ID: ${helloCall.transaction.txID()}`)
  console.log(`Return Value: "${helloCall.return}"`)
  console.log(`LORA Tx URL: https://lora.algokit.io/localnet/transaction/${helloCall.transaction.txID()}`)
}

runSmartContractTutorial().catch((err) => {
  console.error('Error running Smart Contract tutorial:', err)
  process.exit(1)
})
