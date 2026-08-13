import http from 'http'
import { createApp } from '../backend/src/app'
import request from 'supertest'

async function seedData() {
  console.log('--- Seeding Real LocalNet & PostgreSQL Demo Data ---')
  const app = createApp()

  // 1. Create Case 1
  const case1Res = await request(app)
    .post('/api/cases')
    .send({
      caseNumber: 'CASE-2026-FORENSIC-ALPHA',
      title: 'High Priority Cyber Intrusion Investigation',
      description: 'Forensic memory dumps and network packet captures from compromised server farm.',
    })
  console.log('✓ Created Case 1:', case1Res.body.caseNumber)

  // 2. Create Case 2
  const case2Res = await request(app)
    .post('/api/cases')
    .send({
      caseNumber: 'CASE-2026-FINANCIAL-AUDIT',
      title: 'Corporate Ledger Tampering Investigation',
      description: 'Subpoenaed financial ledgers and spreadsheet dumps under forensic audit.',
    })
  console.log('✓ Created Case 2:', case2Res.body.caseNumber)

  // 3. Prepare Evidence 1
  const prep1Res = await request(app)
    .post('/api/evidence/prepare')
    .field('caseId', 'CASE-2026-FORENSIC-ALPHA')
    .attach('file', Buffer.from('Server Memory Dump Binary Content 2026 - Node 01'), 'memory_dump_node_01.raw')

  const ev1Id = prep1Res.body.evidenceId
  console.log('✓ Prepared Evidence 1:', ev1Id)

  // 4. Register Evidence 1 on Algorand App #1006
  const reg1Res = await request(app)
    .post('/api/evidence/register')
    .send({ evidenceId: ev1Id })
  console.log('✓ Registered Evidence 1 on Algorand LocalNet:', reg1Res.body.txId)

  // 5. Transfer Custody for Evidence 1
  const custRes = await request(app)
    .post(`/api/evidence/${ev1Id}/transfer-custody`)
    .send({
      newCustodian: 'F5IYZGPCK4YWJSMSCSVO3GBJE47N5LRJROMYYUBHWB5VFMAMTGEHVBF3UQ',
      actionReason: 'Transferred to District Evidence Vault B',
    })
  console.log('✓ Transferred Custody for Evidence 1:', custRes.body.txId)

  // 6. Perform Read-Only Verification for Evidence 1 (AUTHENTIC)
  const verifyRes1 = await request(app)
    .post('/api/evidence/verify')
    .field('evidenceId', ev1Id)
    .attach('file', Buffer.from('Server Memory Dump Binary Content 2026 - Node 01'), 'memory_dump_node_01.raw')
  console.log('✓ Verification 1 Result:', verifyRes1.body.result)

  // 7. Perform Read-Only Verification for Evidence 1 (TAMPERED)
  const verifyRes2 = await request(app)
    .post('/api/evidence/verify')
    .field('evidenceId', ev1Id)
    .attach('file', Buffer.from('Server Memory Dump Binary Content 2026 - Node 01 (ALTERED BY ATTACKER)'), 'memory_dump_node_01.raw')
  console.log('✓ Verification 2 Result (Tampered):', verifyRes2.body.result)

  console.log('\n====================================================')
  console.log('--- Demo Data Seeding Complete ---')
  console.log('Primary Hero Showcase Evidence ID:', ev1Id)
  console.log('View in Browser: http://localhost:5173/evidence/' + ev1Id)
  console.log('====================================================\n')
}

seedData().catch((err) => {
  console.error('Seeding error:', err)
})
