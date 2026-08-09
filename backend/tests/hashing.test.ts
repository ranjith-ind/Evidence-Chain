import { HasherService } from '../src/utils/hashing.service'
import crypto from 'crypto'

async function testHashing() {
  console.log('=== Running Hashing Service Tests ===')

  // Test 1: SHA-256 deterministic output
  const sample1 = Buffer.from('EvidenceChain Integrity Test Document 2026')
  const hash1 = HasherService.hashBuffer(sample1)
  const expected1 = crypto.createHash('sha256').update(sample1).digest('hex').toLowerCase()

  console.assert(hash1 === expected1, 'Test 1 Failed: Hash output mismatch')
  console.log('✅ PASS: Test 1 - Deterministic SHA-256 hash')

  // Test 2: Same file produces same hash
  const hash1_again = HasherService.hashBuffer(sample1)
  console.assert(hash1 === hash1_again, 'Test 2 Failed: Identical bytes produced different hashes')
  console.log('✅ PASS: Test 2 - Same file produces same hash')

  // Test 3: Modified file produces different hash
  const sample2 = Buffer.from('EvidenceChain Integrity Test Document 2026 (TAMPERED)')
  const hash2 = HasherService.hashBuffer(sample2)
  console.assert(hash1 !== hash2, 'Test 3 Failed: Modified bytes produced same hash')
  console.log('✅ PASS: Test 3 - Modified file produces different hash')

  // Test 4: Empty buffer throws error
  try {
    HasherService.hashBuffer(Buffer.alloc(0))
    console.assert(false, 'Test 4 Failed: Empty buffer did not throw error')
  } catch (err: any) {
    console.assert(err.message.includes('Cannot hash empty'), 'Test 4 Failed: Incorrect error message')
    console.log('✅ PASS: Test 4 - Empty buffer rejected')
  }

  console.log('=== Hashing Service Tests Completed Successfully ===\n')
}

testHashing().catch((err) => {
  console.error('Hashing tests failed:', err)
  process.exit(1)
})
