# EvidenceChain — Live Hackathon Presentation & Demo Script

**Project**: EvidenceChain — Blockchain-Powered Digital Evidence Protection & Verification Platform  
**Target Duration**: 4 to 5 Minutes  
**Target Audience**: Hackathon Judges, Web3 Security Engineers, Digital Forensics Investigators  

---

## Live Presentation Timeline & Walkthrough

### 00:00 – 00:30 | Problem & Solution Overview
> *"In criminal, corporate, and civil litigation, electronic evidence (CCTV footage, digital contracts, server logs) is highly vulnerable to undetectable tampering, spoofing, and chain-of-custody disputes. Centralized enterprise databases rely on trust rather than mathematical proof. EvidenceChain solves this by creating an immutable, decentralized digital evidence registry using Algorand AVM smart contracts, IPFS distributed storage, SHA-256 cryptographic hashing, and an automated x402 machine-to-machine payment verification layer."*

- Show EvidenceChain Dashboard (GRAPHITE FORENSIC UI layout).
- Highlight key badges: Algorand App ID #1027, IPFS Kubo status, PostgreSQL cluster status.

---

### 00:30 – 01:00 | Case Creation & Evidence Preparation
> *"An investigator opens a new investigation case `CASE-2026-901` and uploads a critical evidence file `surveillance_cam_04.mp4`. EvidenceChain immediately computes a deterministic SHA-256 cryptographic fingerprint client-side/server-side and pins the raw binary payload to IPFS, returning a content-addressed CID `bafybei...`."*

- Action: Click **Create Case**, enter `CASE-2026-901`.
- Action: Open **Evidence Intake**, drop test file.
- Point out: `SHA-256 Hash` and `IPFS CID` dynamically generated in status **PREPARED**.

---

### 01:00 – 01:30 | Algorand On-Chain Registration & Box Storage
> *"The evidence is anchored onto the Algorand blockchain via smart contract App ID #1027. EvidenceChain allocates ARC-56 compliant Box Storage keys (`ev:<id>`, `cc:<id>`, `ch:<id>:0`) directly within AVM state memory. This guarantees that the hash, CID, uploader address, and initial custodian are immutably locked."*

- Action: Click **Register On Algorand**.
- Point out: Transaction ID `RGIV4XPFW...` generated on LocalNet.
- Show **Evidence Explorer**: Display on-chain Box Storage state and transaction confirmation link.

---

### 01:30 – 02:00 | Free Authentic Verification
> *"Any legal party or court officer can verify an evidence file for free. Uploading the original file computes the candidate SHA-256 hash and compares it directly against the registered on-chain hash stored in Box Storage."*

- Action: Navigate to **Verify Evidence** tab.
- Action: Upload pristine `surveillance_cam_04.mp4`.
- Point out: Instant **AUTHENTIC** status indicator (`#49C995` green highlight), matching SHA-256 hashes, zero IPFS re-upload, audit log recorded in PostgreSQL.

---

### 02:00 – 02:30 | Tamper Detection (Single-Byte Mutation)
> *"What happens if a malicious actor modifies even a single byte of video metadata or log timestamps? Let's alter one byte in the file and re-verify."*

- Action: Upload tampered file `surveillance_cam_04_altered.mp4`.
- Point out: Instant **TAMPERED** status indicator (`#E96B7A` red alert), hash mismatch display (`candidate !== registered`).

---

### 02:30 – 03:00 | Append-Only Chain of Custody
> *"Evidence custody is strictly governed by Algorand smart contract logic. Only the current custodian (`Txn.sender === currentCustodian`) is authorized to transfer custody to another wallet. Unauthorized transfer attempts by third parties are rejected at the AVM consensus layer."*

- Action: Click **Transfer Custody** to transfer from Investigator (Account A) to Forensic Specialist (Account B).
- Point out: Updated custodian badge, append-only custody timeline entry (`index 1`).
- Action: Attempt transfer from Account A again $\rightarrow$ Rejection dialog displayed (**Unauthorized: Txn.sender is not current custodian**).

---

### 03:00 – 03:40 | x402 Algorand-Native Machine Payment Layer
> *"For commercial API clients, law firms, and automated AI agents requiring SLA-backed verification reports, EvidenceChain implements an x402-compatible payment layer."*

- Action: Execute HTTP request `POST /api/x402/verify` without payment proof.
- Point out: Server responds with **HTTP 402 Payment Required** and structured JSON payment details (0.1 ALGO price, recipient address, unique payment reference `pay_nonce_...`).
- Action: Execute 0.1 ALGO payment on Algorand LocalNet with note `x402:<evidenceId>:<reference>`.
- Action: Resubmit verification request with header `X-Payment-Proof: <txId>`.
- Point out: Server returns **HTTP 200 OK** with structured verification report and cryptographic HMAC-SHA256 receipt signature.

---

### 03:40 – 04:00 | Replay Protection & Conclusion
> *"If an attacker attempts to reuse the same payment transaction ID for another verification, EvidenceChain's PostgreSQL atomic replay protection immediately blocks the request."*

- Action: Resubmit `X-Payment-Proof: <txId>` a second time.
- Point out: Server responds with **HTTP 409 Conflict** (`PAYMENT_ALREADY_CONSUMED`).
- Conclude: *"EvidenceChain combines modern Web3 immutability, IPFS decentralized storage, ARC-56 Box Storage efficiency, and HTTP 402 micropayments into a unified forensic platform."*

---

## Presenter Reference Commands

```bash
# Clean start full multi-container stack
npm run docker:up

# Run automated E2E demo verification suite
npm run e2e:test
```
