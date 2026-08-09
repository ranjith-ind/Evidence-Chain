import { createApp } from './app'
import { config } from './config'

const app = createApp()

app.listen(config.port, () => {
  console.log('====================================================')
  console.log(`🚀 EvidenceChain Backend API listening on port ${config.port}`)
  console.log(`Environment Network App ID: ${config.evidenceRegistryAppId}`)
  console.log(`IPFS Provider: ${config.ipfsProvider}`)
  console.log('====================================================')
})
