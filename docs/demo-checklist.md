# EvidenceChain — Live Hackathon Presentation Checklist

Use this quick checklist to prepare, run, and troubleshoot live demonstrations.

---

## 1. Environment & Pre-Flight Verification

- [ ] **Docker Engine**: Docker Desktop / Daemon running.
- [ ] **Container Status**: Run `npm run docker:ps` — ensure `postgres`, `ipfs`, `backend`, `frontend` are up and healthy.
- [ ] **Algorand LocalNet**: Algorand node running on port `4001` (App ID `#1027` deployed).
- [ ] **Frontend Accessibility**: Open `http://localhost:5173/` in browser.
- [ ] **Backend Health Check**: Open `http://localhost:3000/health` (Returns `{"status":"OK"}`).

---

## 2. Automated Diagnostic Command

Run the complete end-to-end audit script before presenting:

```bash
npm run e2e:test
```

Expected output:
```text
FULL E2E SYSTEM AUDIT RESULTS: 19 PASSED, 0 FAILED
🎉 ALL FULL E2E SYSTEM AUDIT CHECKS PASSED SUCCESSFULLY!
```

---

## 3. Quick Reference URLs & Endpoints

| Resource | Target URL |
|---|---|
| **Web Dashboard** | `http://localhost:5173/` |
| **Backend REST API** | `http://localhost:3000/` |
| **Health Check** | `http://localhost:3000/health` |
| **System Stats** | `http://localhost:3000/api/stats` |
| **IPFS Kubo API** | `http://localhost:5001/api/v0/version` |
| **IPFS Gateway** | `http://localhost:8080/ipfs/` |

---

## 4. Troubleshooting & Quick Reset

If LocalNet or containers need a fresh reset:

```bash
# Restart Docker stack without destroying persistent database volume
docker compose down && docker compose up -d

# Verify container statuses
docker compose ps
```
