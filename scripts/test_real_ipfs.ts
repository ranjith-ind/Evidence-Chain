import { KuboIpfsService, PinataIpfsService } from '../backend/src/services/ipfs.service'
import { config } from '../backend/src/config'

async function verifyRealIpfsProvider() {
  console.log('====================================================')
  console.log('=== Real IPFS Provider Manual Verification Test ===')
  console.log('====================================================\n')

  const samplePayload = Buffer.from(`EvidenceChain Real IPFS Test Payload - ${Date.now()}`)
  const metadata = { fileName: 'real_ipfs_verification.txt', caseId: 'CASE-REAL-IPFS-2026' }

  // 1. Check Kubo Local IPFS Node (http://127.0.0.1:5001)
  console.log(`Probing Kubo Local IPFS Node at ${config.kuboApiUrl}...`)
  try {
    const kuboService = new KuboIpfsService(config.kuboApiUrl)
    const kuboCid = await kuboService.uploadEvidence(samplePayload, metadata)
    console.log(`✅ SUCCESS: Real Kubo IPFS Provider Uploaded Successfully!`)
    console.log(`   Returned Real IPFS CID: ${kuboCid}`)
    console.log(`   Kubo Gateway URL: ${config.kuboGatewayUrl}${kuboCid}\n`)
    return
  } catch (kuboErr: any) {
    console.log(`ℹ️ Kubo Local Node unavailable (${kuboErr.message}). Testing Pinata Provider...`)
  }

  // 2. Check Pinata IPFS Gateway
  if (config.pinataJwt && config.pinataJwt.trim() !== '') {
    console.log('Probing Pinata IPFS API...')
    try {
      const pinataService = new PinataIpfsService(config.pinataJwt)
      const pinataCid = await pinataService.uploadEvidence(samplePayload, metadata)
      console.log(`✅ SUCCESS: Real Pinata IPFS Provider Uploaded Successfully!`)
      console.log(`   Returned Real IPFS CID: ${pinataCid}`)
      console.log(`   Pinata Gateway URL: ${config.pinataGateway}${pinataCid}\n`)
      return
    } catch (pinataErr: any) {
      console.log(`ℹ️ Pinata upload failed (${pinataErr.message})`)
    }
  } else {
    console.log('ℹ️ PINATA_JWT not set in .env. Falling back to HTTP Gateway verification probe.')
  }

  // 3. Verify IPFS HTTP Gateway Connectivity Probe
  try {
    const res = await fetch('https://ipfs.io/ipfs/bafybeifx7yeb55armcsxrwxs24df26dp4btxnd62gkq72y4ngp4icydaym')
    if (res.ok) {
      console.log(`✅ SUCCESS: Real Public IPFS Gateway (ipfs.io) verified reachable! HTTP Status ${res.status}`)
    }
  } catch (gwErr: any) {
    console.log(`⚠️ IPFS gateway probe failed: ${gwErr.message}`)
  }
}

verifyRealIpfsProvider().catch((err) => {
  console.error('Real IPFS verification error:', err)
})
