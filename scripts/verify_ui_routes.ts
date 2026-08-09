import http from 'http'

const FRONTEND_BASE = 'http://localhost:5173'
const BACKEND_BASE = 'http://localhost:3000/api'
const HERO_EVIDENCE_ID = 'ev_1786264860411_c82bbf6c'

function checkUrl(url: string): Promise<{ url: string; status: number; ok: boolean }> {
  return new Promise((resolve) => {
    http
      .get(url, (res) => {
        resolve({ url, status: res.statusCode || 0, ok: (res.statusCode || 0) < 400 })
      })
      .on('error', (err) => {
        resolve({ url, status: 0, ok: false })
      })
  })
}

async function verifyUi() {
  console.log('====================================================')
  console.log('=== Phase 6 Visual & Runtime Route Verification ===')
  console.log('====================================================\n')

  const frontendRoutes = [
    '/',
    '/dashboard',
    '/cases',
    '/cases/new',
    '/evidence/upload',
    '/evidence/explorer',
    '/evidence/verify',
    `/evidence/${HERO_EVIDENCE_ID}`,
    `/evidence/${HERO_EVIDENCE_ID}/custody`,
  ]

  console.log('--- Checking Frontend Routes (Vite Dev Server @ http://localhost:5173) ---')
  for (const route of frontendRoutes) {
    const res = await checkUrl(`${FRONTEND_BASE}${route}`)
    console.log(`${res.ok ? '✅' : '❌'} ${res.url} -> Status: ${res.status}`)
  }

  console.log('\n--- Checking Backend APIs (Express REST API @ http://localhost:3000) ---')
  const backendRoutes = [
    '/health',
    '/api/stats',
    '/api/cases',
    `/api/evidence/${HERO_EVIDENCE_ID}`,
    `/api/evidence/${HERO_EVIDENCE_ID}/custody`,
  ]

  for (const route of backendRoutes) {
    const fullUrl = route.startsWith('/api') ? `http://localhost:3000${route}` : `http://localhost:3000${route}`
    const res = await checkUrl(fullUrl)
    console.log(`${res.ok ? '✅' : '❌'} ${fullUrl} -> Status: ${res.status}`)
  }

  console.log('\n====================================================')
  console.log('Visual & Runtime Route Verification Complete!')
  console.log('====================================================\n')
}

verifyUi()
