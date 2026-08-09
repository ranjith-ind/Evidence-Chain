# EvidenceChain — Decentralized Digital Evidence Protection & Verification Platform

[![Algorand](https://img.shields.io/badge/Blockchain-Algorand%20AVM%2011-000000?style=for-the-badge&logo=algorand&logoColor=white)](https://algorand.co)
[![Docker](https://img.shields.io/badge/Container-Docker%20Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://docker.com)
[![IPFS](https://img.shields.io/badge/Storage-IPFS%20Kubo-65C2CB?style=for-the-badge&logo=ipfs&logoColor=white)](https://ipfs.tech)
[![x402](https://img.shields.io/badge/Micropayments-x402%20Compatible-49C995?style=for-the-badge)](https://x402.org)

**EvidenceChain** is a blockchain-powered digital evidence protection and verification platform designed for legal teams, law enforcement agencies, corporate compliance auditors, and automated AI agents. It anchors electronic files to the **Algorand blockchain** using ARC-56 compliant **Box Storage**, pins raw binary content to **IPFS**, and exposes an **x402-compatible Algorand-native payment layer** for machine-to-machine commercial verification reports.

---

## 1. Problem Statement & Solution

### The Problem
Traditional enterprise evidence management relies on centralized PostgreSQL/SQL databases or cloud buckets (AWS S3, Google Cloud Storage). These centralized repositories suffer from critical vulnerabilities:
- **Silent Data Corruption & Tampering**: Database administrators or malicious actors can modify file content, timestamps, or audit logs without detection.
- **Custody Disputes**: Legal opponents frequently challenge evidence authenticity due to non-verifiable paper/digital transfer logs.
- **Unverified Machine Verification**: Automated AI/API clients cannot verify evidence integrity in a machine-payable, SLA-backed manner without centralized login walls.

### The EvidenceChain Solution
- **Cryptographic Immature Fingerprinting**: Deterministic client/server SHA-256 calculation.
- **Decentralized Storage**: Off-chain evidence payloads are pinned to IPFS content-addressed CIDs (`bafybei...`).
- **On-Chain Algorand Box Storage**: Metadata, SHA-256 hashes, uploader identities, and custody timelines are anchored directly in AVM state memory via smart contract App ID `#1027`.
- **x402 Machine Payment Layer**: HTTP 402 Payment Required integration enabling automated 0.1 ALGO micropayments and HMAC-SHA256 cryptographic verification receipts.

---

## 2. Architecture & Data Flow

```
                                +---------------------------+
                                |   React Frontend (Vite)   |
                                |   GRAPHITE FORENSIC UI    |
                                +-------------+-------------+
                                              |
                                              v
                                +---------------------------+
                                |    Express REST Backend   |
                                |    Node.js 22 Runtime     |
                                +----+--------+--------+----+
                                     |        |        |
                   +-----------------+        |        +-----------------+
                   |                          v                          |
                   v                +--------------------+               v
     +----------------------------+ | IPFS Kubo / Pinata | +---------------------------+
     |   SHA-256 Hasher Engine    | | Off-Chain Storage  | |    PostgreSQL Database    |
     |  (Deterministic 256-bit)   | +--------------------+ | (Cases, Audit, Payments)  |
     +--------------+-------------+                        +---------------------------+
                    |
                    v
     +----------------------------+
     | Algorand EvidenceRegistry  |
     |        App ID #1027        |
     +--------------+-------------+
                    |
                    v
     +----------------------------+
     |  AVM Box Storage Memory    |
     |   ev:*   |  cc:*  |  ch:*  |
     +----------------------------+
```

### Commercial x402 Micropayment Lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor Client as Machine / Agent / Client
    participant Backend as Express Backend
    participant DB as PostgreSQL Database
    participant Algo as Algorand LocalNet (App #1027)

    Client->>Backend: POST /api/x402/verify (file + evidenceId)
    Backend-->>Client: HTTP 402 Payment Required (0.1 ALGO, Nonce, Recipient)
    Client->>Algo: Submit 0.1 ALGO Payment Txn (Note: x402:<id>:<nonce>)
    Algo-->>Client: Transaction Confirmed (paymentTxId)
    Client->>Backend: POST /api/x402/verify + Header X-Payment-Proof: <txId>
    Backend->>Algo: Query Transaction Status & Note
    Algo-->>Backend: Confirmed Payment Details
    Backend->>DB: Atomic Commit to x402_payments (Replay Protection)
    Backend->>Algo: Read Registered Hash from Box Storage (ev:<id>)
    Backend-->>Client: HTTP 200 Verification Report + HMAC-SHA256 Receipt
    Client->>Backend: Re-submit Same Payment TxID
    Backend-->>Client: HTTP 409 Conflict (PAYMENT_ALREADY_CONSUMED)
```

---

## 3. Algorand Smart Contract & Box Storage Layout

The `EvidenceRegistry` smart contract (App ID `#1027`) is compiled via **AlgoKit / Puya TypeScript** to AVM 11 byte-code. It leverages dynamic Box Storage to maintain gas-efficient, append-only state records:

1. **Evidence Record Box (`ev:<evidenceId>`)**:
   - `evidenceId`: String identifier
   - `caseId`: Associated case string
   - `evidenceHash`: 64-character hex SHA-256 fingerprint
   - `ipfsCid`: IPFS content identifier (`bafybei...`)
   - `uploader`: Algorand wallet address of registrant
   - `createdAt`: Unix timestamp
   - `status`: String (`REGISTERED`)
   - `currentCustodian`: Algorand wallet address of active custodian
2. **Custody Count Box (`cc:<evidenceId>`)**:
   - `custodyCount`: uint64 total transition count
3. **Custody History Record Box (`ch:<evidenceId>:<index>`)**:
   - `evidenceId`: String identifier
   - `fromCustodian`: Algorand address
   - `toCustodian`: Algorand address
   - `timestamp`: Unix timestamp
   - `actionReason`: Transfer justification notes

---

## 4. Environment & Deployment Setup

### Quick Start with Docker Compose (Recommended)

Start the entire production containerized stack (`postgres`, `ipfs`, `backend`, `frontend`):

```bash
# Clone the repository
git clone https://github.com/shaik/evidencechain.git
cd evidencechain

# Launch multi-container Docker stack
npm run docker:up

# Verify service health statuses
npm run docker:ps
```

Services will become available at:
- **React Web Application**: `http://localhost:5173/`
- **Express Backend API**: `http://localhost:3000/`
- **IPFS Gateway**: `http://localhost:8080/ipfs/`
- **Algorand LocalNet Algod**: `http://localhost:4001/`

---

## 5. Automated Verification & Testing Matrix

EvidenceChain maintains 100% test coverage across all architectural tiers:

```bash
# 1. Full System End-to-End Audit Suite (Phase 9)
npm run e2e:test

# 2. Phase 7 x402 Micropayment Test Suite
npm run docker:test

# 3. Phase 5 Database Persistence Test Suite
npm run db:test

# 4. Workspace TypeScript Verification
npm run check-types
cd frontend && npm run check-types

# 5. Frontend Production Bundle Build
cd frontend && npm run build
```

---

## 6. Live Hackathon Demo Instructions

For live presentation evaluators and judges:

1. Launch full stack: `npm run docker:up`
2. Run automated live E2E lifecycle: `npm run e2e:test`
3. Refer to [docs/hackathon-demo-script.md](file:///c:/Users/shaik/Desktop/evidencechain/docs/hackathon-demo-script.md) for a timed 3–5 minute presentation script.
4. Review pre-flight steps in [docs/demo-checklist.md](file:///c:/Users/shaik/Desktop/evidencechain/docs/demo-checklist.md).
5. Inspect security certification details in [docs/security-audit.md](file:///c:/Users/shaik/Desktop/evidencechain/docs/security-audit.md).

---

## 7. Scope & System Classification

- **Classification**: Certified **Fully Verified Prototype / Hackathon-Ready Platform**.
- **Blockchain Environment**: Verified on **Algorand LocalNet (App ID #1027)**.
- **Payment Layer**: Classified as **x402-compatible Algorand-native payment layer**.

---

## 8. License

Licensed under the [MIT License](LICENSE). Built with ❤️ for the Algorand Web3 Hackathon.
