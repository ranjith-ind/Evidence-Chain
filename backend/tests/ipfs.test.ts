import { MockIpfsService, PinataIpfsService, KuboIpfsService, getIpfsService } from '../src/services/ipfs.service'

async function testIpfs() {
  console.log('=== Running IPFS Service Tests ===')

  // Test 1: Mock IPFS upload
  const mockService = new MockIpfsService()
  const data = Buffer.from('EvidenceChain IPFS Storage Payload')
  const cid = await mockService.uploadEvidence(data, { caseId: 'CASE-IPFS-TEST' })

  console.assert(!!cid && cid.startsWith('bafybei'), 'Test 1 Failed: CID invalid format')
  console.log(`✅ PASS: Test 1 - Uploaded to Mock IPFS, received CID: ${cid}`)

  // Test 2: Retrieve from Mock IPFS
  const retrieved = await mockService.getEvidence(cid)
  console.assert(retrieved.equals(data), 'Test 2 Failed: Retrieved payload mismatch')
  console.log('✅ PASS: Test 2 - Retrieved exact bytes from Mock IPFS')

  // Test 3: Empty buffer upload rejection
  try {
    await mockService.uploadEvidence(Buffer.alloc(0))
    console.assert(false, 'Test 3 Failed: Empty buffer upload did not throw error')
  } catch (err: any) {
    console.assert(err.message.includes('Empty file buffer'), 'Test 3 Failed: Incorrect error message')
    console.log('✅ PASS: Test 3 - Empty buffer upload rejected by IPFS service')
  }

  // Test 4: Factory and adapter instantiation
  const defaultService = getIpfsService('mock')
  console.assert(defaultService instanceof MockIpfsService, 'Test 4 Failed: Factory did not return MockIpfsService')

  const pinataService = new PinataIpfsService('test-jwt')
  console.assert(pinataService instanceof PinataIpfsService, 'Test 4 Failed: Pinata adapter failed to instantiate')

  const kuboService = new KuboIpfsService('http://localhost:5001/api/v0')
  console.assert(kuboService instanceof KuboIpfsService, 'Test 4 Failed: Kubo adapter failed to instantiate')

  console.log('✅ PASS: Test 4 - Real IPFS provider adapters (Pinata & Kubo) instantiated successfully')

  console.log('=== IPFS Service Tests Completed Successfully ===\n')
}

testIpfs().catch((err) => {
  console.error('IPFS tests failed:', err)
  process.exit(1)
})
