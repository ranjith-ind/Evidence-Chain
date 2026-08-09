# EvidenceChain Backend Architecture & Off-Chain Evidence Flow

This document details the backend architecture, cryptographic SHA-256 hashing utility, IPFS storage abstraction, state transitions, API endpoints, security policies, and Algorand smart contract integration boundary for **EvidenceChain** (Phase 4).

---

## 1. System Overview & Evidence Lifecycle

EvidenceChain provides an immutable integrity anchor for digital evidence items. Binary evidence files (images, PDFs, video, audio) are **never** stored on the Algorand blockchain. Instead, evidence processing occurs off-chain:

```
Candidate File
     │
     ├── 1. Multer Memory Upload (RAM only)
     ├── 2. SHA-256 Hash Computation
     ├── 3. IPFS Storage Upload (CID)
     └── 4. PreparedEvidenceStore (Status: PREPARED)
           │
           ▼
POST /api/evidence/register { evidenceId }
     │
     ├── 1. Retrieve Trusted Hash & CID from Server Store
     ├── 2. Invoke EvidenceRegistry App on Algorand LocalNet
     └── 3. Update PreparedEvidenceStore (Status: REGISTERED)
```

---

## 2. API Endpoints

### 1. `POST /api/evidence/prepare`
- **Description**: Uploads evidence file, computes SHA-256 hash, stores file in IPFS, generates `evidenceId`, and saves prepared record in memory.
- **Request**: `multipart/form-data`
  - `file`: Evidence file binary buffer
  - `caseId`: String case identifier
- **Response** (`201 Created`):
  ```json
  {
    "evidenceId": "ev_1770535200000_a1b2c3d4",
    "caseId": "CASE-2026-ALPHA",
    "sha256Hash": "a591a6d40bf420404a011733cfb7b190d62c65bf0bcda32b57b277d9ad9f146e",
    "ipfsCid": "bafybeic...",
    "fileName": "evidence_document.pdf",
    "fileSize": 1048576,
    "mimeType": "application/pdf",
    "status": "PREPARED"
  }
  ```

### 2. `POST /api/evidence/register`
- **Description**: Submits prepared evidence to Algorand `EvidenceRegistry` smart contract.
- **Security Rule**: Accepts **EXACTLY** `{ evidenceId: string }`. Rejects client-supplied `sha256Hash`, `ipfsCid`, or `caseId` with `400 Bad Request`.
- **Request**: `application/json`
  ```json
  {
    "evidenceId": "ev_1770535200000_a1b2c3d4"
  }
  ```
- **Response** (`200 OK`):
  ```json
  {
    "evidenceId": "ev_1770535200000_a1b2c3d4",
    "txId": "EOJ2LRPT5KQGFUHTSWHFXNCA5RPUAV3YYTP5AG4MQ3SR56Z4GYWA",
    "appId": "1027",
    "status": "REGISTERED",
    "alreadyRegistered": false
  }
  ```
- **State Transition**: `PREPARED` → `REGISTERED`. If blockchain registration fails, the item remains `PREPARED`.

### 3. `POST /api/evidence/verify`
- **Description**: Read-only verification of a candidate evidence file against the immutable on-chain hash.
- **Execution Policy**: Strictly **READ-ONLY** and **IPFS-FREE** (no IPFS upload and no blockchain transactions).
- **Request**: `multipart/form-data`
  - `file`: Candidate file binary buffer
  - `evidenceId`: Registered evidence identifier
- **Response** (`200 OK`):
  ```json
  {
    "evidenceId": "ev_1770535200000_a1b2c3d4",
    "calculatedHash": "a591a6d40bf420404a011733cfb7b190d62c65bf0bcda32b57b277d9ad9f146e",
    "registeredHash": "a591a6d40bf420404a011733cfb7b190d62c65bf0bcda32b57b277d9ad9f146e",
    "verified": true,
    "result": "AUTHENTIC",
    "uploader": "PYCHHLOG5JWKMWANTUYGDBHCPTOIBZ7VXWUKSLVMAIJL6DJGIEFOJICZZI",
    "currentCustodian": "PYCHHLOG5JWKMWANTUYGDBHCPTOIBZ7VXWUKSLVMAIJL6DJGIEFOJICZZI",
    "onChainStatus": "REGISTERED"
  }
  ```
  *(Returns `"result": "TAMPERED"` and `verified: false` if hashes differ).*

### 4. `GET /api/evidence/:evidenceId`
- **Description**: Reads registered evidence metadata directly from Algorand smart contract box storage.

---

## 3. Cryptographic SHA-256 Hashing Process

Hashing is executed by `HasherService` (`backend/src/utils/hashing.service.ts`) using Node.js native `crypto`:

```typescript
crypto.createHash('sha256').update(buffer).digest('hex').toLowerCase()
```

- **Exact Byte Guarantee**: Hash is generated from exact uploaded binary bytes before any IPFS dispatch.
- **Normalization**: Returned as lowercase 64-character hexadecimal string, ensuring 1:1 parity during verification comparisons.

---

## 4. IPFS Storage Abstraction

The IPFS layer (`backend/src/services/ipfs.service.ts`) implements `IIpfsService`:

```typescript
export interface IIpfsService {
  uploadEvidence(buffer: Buffer, metadata?: Record<string, any>): Promise<string>
  getEvidence?(cid: string): Promise<Buffer>
}
```

### Supported Providers
1. `MockIpfsService`: Generates deterministic `bafybei...` CIDs and stores buffers in memory. Used for automated tests.
2. `PinataIpfsService`: Integrates with Pinata JWT API (`POST https://api.pinata.cloud/pinning/pinFileToIPFS`).
3. `KuboIpfsService`: Integrates with standard Kubo IPFS daemon REST API (`POST ${KUBO_API_URL}/add`).

Configuration is controlled via environment variable `IPFS_PROVIDER=mock|pinata|kubo`.

---

## 5. Algorand Integration & Method-Specific Box References

`EvidenceRegistryService` (`backend/src/services/evidence-registry.service.ts`) wraps the Phase 3 typed client `EvidenceRegistryClient.ts`.

### Method-Specific Box Reference Mapping
To satisfy AVM budget rules without wasteful box reference allocation:

| Smart Contract Method | Required Box References | Signer Requirement |
| :--- | :--- | :--- |
| `getEvidence(evidenceId)` | `ev:<evidenceId>` | **None** (Read-Only) |
| `verifyEvidence(evidenceId, hash)` | `ev:<evidenceId>` | **None** (Read-Only) |
| `getCustodyCount(evidenceId)` | `ev:<evidenceId>`, `cc:<evidenceId>` | **None** (Read-Only) |
| `getCustodyEntry(evidenceId, index)` | `ch:<evidenceId>:<index>` | **None** (Read-Only) |
| `registerEvidence(...)` | `ev:<evidenceId>`, `cc:<evidenceId>`, `ch:<evidenceId>:0` | **Required** (LocalNet Deployer) |
| `transferCustody(...)` | `ev:<evidenceId>`, `cc:<evidenceId>`, `ch:<evidenceId>:<index>` | **Required** (Current Custodian) |

---

## 6. Temporary In-Memory Store & Phase 5 Upgrade Path

`PreparedEvidenceStore` (`backend/src/services/prepared-store.service.ts`) provides temporary Phase-4 in-memory storage.

> [!NOTE]
> `PreparedEvidenceStore` is non-persistent for Phase 4 development. In Phase 5, it will be replaced by a persistent database (PostgreSQL with Prisma / Drizzle ORM).

---

## 7. Environment Variables Reference

| Variable | Description | Default Value |
| :--- | :--- | :--- |
| `PORT` | Backend HTTP API port | `3000` |
| `ALGOD_SERVER` | Algod server URL | `http://localhost` |
| `ALGOD_PORT` | Algod port | `4001` |
| `ALGOD_TOKEN` | Algod API token | `aaa...` (LocalNet token) |
| `EVIDENCE_REGISTRY_APP_ID` | Deployed contract App ID | `1027` |
| `IPFS_PROVIDER` | Active IPFS provider (`mock`, `pinata`, `kubo`) | `mock` |
| `PINATA_JWT` | Pinata API JWT key | `""` |
| `PINATA_GATEWAY` | Pinata Gateway URL | `https://gateway.pinata.cloud/ipfs/` |
| `KUBO_API_URL` | Kubo Daemon API Endpoint | `http://127.0.0.1:5001/api/v0` |
| `KUBO_GATEWAY_URL` | Kubo Gateway URL | `http://127.0.0.1:8080/ipfs/` |
| `MAX_FILE_SIZE_BYTES` | Upload file size limit | `10485760` (10MB) |

---

## 8. Security Design & Limitations

1. **In-Memory File Processing**: File uploads are buffered in RAM via Multer `memoryStorage()`. No raw evidence files are stored on disk.
2. **Executable Extension Rejection**: Extensions `.exe`, `.dll`, `.bat`, `.cmd`, `.sh`, `.msi`, `.vbs`, `.ps1`, `.scr`, `.jar` are blocked by validation middleware.
3. **No Key Leakage**: Private keys, mnemonics, and raw binary file contents are never logged.
4. **Current Limitations**:
   - `PreparedEvidenceStore` resets on server restart (Phase 5 will add DB persistence).
   - x402 payment layer and frontend UI will be introduced in Phase 5+.
