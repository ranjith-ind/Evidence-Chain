# EvidenceChain Architecture Overview

EvidenceChain is a multi-tier decentralized digital evidence protection and verification platform built on the **Algorand AVM**, **IPFS Kubo/Pinata**, **Express/Node.js**, **PostgreSQL**, and **React (Vite)**.

---

## 1. System Architecture Diagram

```
                              +-------------------------+
                              |   React Frontend (Vite) |
                              |  GRAPHITE FORENSIC UI   |
                              +------------+------------+
                                           |
                                           v
                              +-------------------------+
                              |   Express REST API      |
                              |  Node.js 22 Runtime     |
                              +----+-------+-------+----+
                                   |       |       |
                 +-----------------+       |       +-----------------+
                 |                         v                         |
                 v               +-------------------+               v
   +---------------------------+ |  IPFS Kubo/Pinata | +---------------------------+
   |    SHA-256 Hasher Engine  | | Off-Chain Storage | |   PostgreSQL Database     |
   | (Deterministic Hashing)   | +-------------------+ | (Cases, Audit, Payments)  |
   +-------------+-------------+                       +---------------------------+
                 |
                 v
   +---------------------------+
   |   Algorand EvidenceRegistry|
   |      App ID #1027         |
   +-------------+-------------+
                 |
                 v
   +---------------------------+
   | AVM Box Storage Memory    |
   |  ev:*  |  cc:*  |  ch:*   |
   +---------------------------+
```

---

## 2. Commercial x402 Machine-to-Machine Payment Architecture

```
   Machine / Agent / Client                 Express Backend               Algorand LocalNet Node
             |                                    |                                 |
             |--- POST /api/x402/verify --------->|                                 |
             |    (No payment proof)              |                                 |
             |<-- HTTP 402 Payment Required ------|                                 |
             |    (0.1 ALGO, Nonce, Recipient)    |                                 |
             |                                    |                                 |
             |--- Send 0.1 ALGO Payment Transaction ------------------------------->|
             |<-- Payment TxID Confirmed -------------------------------------------|
             |                                    |                                 |
             |--- POST /api/x402/verify --------->|                                 |
             |    X-Payment-Proof: <TxID>         |--- Verify TxID & Note --------->|
             |                                    |<-- Payment Validated -----------|
             |                                    |--- Persist x402_payments (DB)   |
             |                                    |--- Evaluate SHA-256 vs Box ---->|
             |<-- HTTP 200 Verification Report ---|                                 |
             |    + Cryptographic HMAC Receipt    |                                 |
             |                                    |                                 |
             |--- Resubmit Same TxID ------------>|                                 |
             |<-- HTTP 409 Conflict --------------|                                 |
             |    (PAYMENT_ALREADY_CONSUMED)      |                                 |
```

---

## 3. Technology Stack Breakdown

| Layer | Component | Specification | Description |
|---|---|---|---|
| **Smart Contract** | Algorand Puya TypeScript | ARC-56 / AVM 11 | Smart contract managing evidence registry, custody transfers, and box storage. |
| **Off-Chain Storage** | IPFS Kubo / Pinata | Content-Addressed CID v1 | Decentralized storage for raw evidence files. |
| **Hashing Engine** | SHA-256 | Node.js `crypto` | Deterministic 256-bit cryptographic file fingerprinting. |
| **Application Persistence** | PostgreSQL 16 | Prisma ORM 5 | Relational persistence for cases, audit logs, verification records, and x402 payments. |
| **Backend Service** | Node.js 22 / Express | TypeScript / AlgoKit Utils | RESTful API, Algorand SDK client, IPFS router, and x402 payment processor. |
| **Frontend UI** | React 18 / Vite 6 | Vanilla CSS Glassmorphism | Graphite Forensic UI theme with responsive video composition. |
| **Orchestration** | Docker Compose | Multi-stage builds | Production containerized stack with healthcheck dependencies. |

---

## 4. Algorand Box Storage Layout (App ID #1027)

1. `ev:<evidenceId>`: Stores static `EvidenceRecord` struct (`evidenceId`, `caseId`, `evidenceHash`, `ipfsCid`, `uploader`, `createdAt`, `status`, `currentCustodian`).
2. `cc:<evidenceId>`: Stores 64-bit unsigned integer `custodyCount` representing total custody transitions.
3. `ch:<evidenceId>:<index>`: Stores append-only `CustodyRecord` struct (`evidenceId`, `fromCustodian`, `toCustodian`, `timestamp`, `actionReason`).
