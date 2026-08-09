# EvidenceChain Database Design & Architecture

This document details the PostgreSQL database design, Prisma ORM schema, entity relationships, indexes, source-of-truth boundaries, state transitions, and local development setup for **EvidenceChain** (Phase 5).

---

## 1. System Architecture & Source-of-Truth Boundaries

EvidenceChain uses a hybrid architecture separating cryptographic trust, distributed storage, and application metadata:

```
┌──────────────────────────────────────────────────────────┐
│                   ALGORAND BLOCKCHAIN                    │
│   Authoritative Source of Truth for Integrity & Custody   │
│   • evidenceId                                           │
│   • original evidenceHash (SHA-256)                      │
│   • uploader address & createdAt timestamp               │
│   • currentCustodian & immutable custody transition logs │
└────────────────────────────▲─────────────────────────────┘
                             │ (On-Chain Method Calls)
┌────────────────────────────┴─────────────────────────────┐
│                    EXPRESS BACKEND                       │
└──────────────┬───────────────────────────┬───────────────┘
               │ (Persistent Data)         │ (Off-Chain File Storage)
┌──────────────▼───────────┐   ┌───────────▼───────────────┐
│   POSTGRESQL DATABASE    │   │        IPFS STORAGE       │
│   Application Metadata   │   │ Content-Addressed Storage │
│   • Users & Cases        │   │ • Actual evidence binary  │
│   • Verification Logs    │   │   files (PDF, PNG, etc.)  │
│   • App Audit Logs       │   │ • Addressed by CID        │
└──────────────────────────┘   └───────────────────────────┘
```

### Source-of-Truth Rules
1. **Algorand Blockchain**: Authoritative anchor for `evidenceId`, `evidenceHash`, `uploader`, `createdAt`, `currentCustodian`, and custody history.
2. **IPFS**: Authoritative storage for binary evidence files addressed by immutable CIDs.
3. **PostgreSQL**: Application metadata, case relationships, searchable indexes, verification history, UI metadata, and application audit logs. PostgreSQL **never** stores binary evidence files.

---

## 2. Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    USERS ||--o{ CASES : "creates (createdBy)"
    USERS ||--o{ EVIDENCE : "uploads (uploaderUserId)"
    CASES ||--o{ EVIDENCE : "contains (caseId)"
    EVIDENCE ||--o{ VERIFICATION_RECORDS : "generates (evidenceId)"
    EVIDENCE ||--o{ AUDIT_LOGS : "logs (evidenceId)"

    USERS {
        string id PK
        string walletAddress UK
        string role
        datetime createdAt
    }
    CASES {
        string id PK
        string caseNumber UK
        string title
        string createdBy FK
        string status
    }
    EVIDENCE {
        string id PK
        string evidenceId UK
        string caseId FK
        string fileName
        string sha256Hash
        string ipfsCid
        string status
        string registrationTxId
    }
    VERIFICATION_RECORDS {
        string id PK
        string evidenceId FK
        string calculatedHash
        string result
    }
    AUDIT_LOGS {
        string id PK
        string evidenceId FK
        string action
        string actorAddress
    }
```

---

## 3. Database Schema Models (`prisma/schema.prisma`)

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

enum UserRole {
  ADMIN
  INVESTIGATOR
  FORENSIC
  COURT
}

enum CaseStatus {
  OPEN
  ACTIVE
  CLOSED
  ARCHIVED
}

enum EvidenceStatus {
  PREPARED
  REGISTERED
}

enum VerificationResult {
  AUTHENTIC
  TAMPERED
}

model User {
  id            String   @id @default(uuid())
  walletAddress String   @unique
  role          UserRole @default(INVESTIGATOR)
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  cases         Case[]
  evidence      Evidence[]

  @@map("users")
}

model Case {
  id          String     @id @default(uuid())
  caseNumber  String     @unique
  title       String
  description String?
  createdBy   String
  status      CaseStatus @default(OPEN)
  createdAt   DateTime   @default(now())
  updatedAt   DateTime   @updatedAt

  creator     User       @relation(fields: [createdBy], references: [id])
  evidence    Evidence[]

  @@index([caseNumber])
  @@index([createdBy])
  @@index([status])
  @@map("cases")
}

model Evidence {
  id               String         @id @default(uuid())
  evidenceId       String         @unique
  caseId           String
  fileName         String
  mimeType         String
  fileSize         Int
  sha256Hash       String
  ipfsCid          String
  status           EvidenceStatus @default(PREPARED)
  uploaderAddress  String
  uploaderUserId   String?
  registrationTxId String?
  createdAt        DateTime       @default(now())
  registeredAt     DateTime?
  updatedAt        DateTime       @updatedAt

  case             Case           @relation(fields: [caseId], references: [id])
  uploaderUser     User?          @relation(fields: [uploaderUserId], references: [id])
  verifications    VerificationRecord[]
  auditLogs        AuditLog[]

  @@index([evidenceId])
  @@index([caseId])
  @@index([sha256Hash])
  @@index([ipfsCid])
  @@index([status])
  @@index([uploaderAddress])
  @@index([createdAt])
  @@map("evidence")
}

model VerificationRecord {
  id              String             @id @default(uuid())
  evidenceId      String
  calculatedHash  String
  registeredHash  String
  result          VerificationResult
  verifiedAt      DateTime           @default(now())
  verifierAddress String?
  requestSource   String?

  evidence        Evidence           @relation(fields: [evidenceId], references: [evidenceId])

  @@index([evidenceId])
  @@index([verifiedAt])
  @@map("verification_records")
}

model AuditLog {
  id           String   @id @default(uuid())
  evidenceId   String?
  action       String
  actorAddress String
  timestamp    DateTime @default(now())
  metadata     Json?

  evidence     Evidence? @relation(fields: [evidenceId], references: [evidenceId])

  @@index([evidenceId])
  @@index([actorAddress])
  @@index([timestamp])
  @@map("audit_logs")
}
```

---

## 4. Key Design Choices & Index Strategy

1. **`sha256Hash` Non-Unique B-Tree Index**:
   - `sha256Hash` is indexed for fast lookups, but does **not** have a UNIQUE constraint. In legal/forensic investigations, identical standard files or forms may be uploaded across different cases or by different investigators.
2. **Case Ownership & Upload Validation**:
   - `POST /api/cases` creates a Case.
   - `POST /api/evidence/prepare` validates that the referenced `caseId` / `caseNumber` **already exists** in PostgreSQL. If missing, returns `HTTP 404 CASE_NOT_FOUND`.
3. **Decoupled Application Audit Logs**:
   - `audit_logs` record application events (`EVIDENCE_PREPARED`, `EVIDENCE_REGISTERED`, `VERIFICATION_PERFORMED`, `CASE_CREATED`). They are decoupled from Algorand smart contract custody history.

---

## 5. Local Development Setup & Commands

### PostgreSQL Docker Container
To run a local PostgreSQL container:
```bash
docker run --name evidencechain-postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=evidencechain -p 5432:5432 -d postgres:16-alpine
```

### Prisma Commands
- Generate Client: `npm run db:generate` (`prisma generate`)
- Push Schema to DB: `npm run db:push` (`prisma db push`)
- Run Database Tests: `npm run db:test`

---

## 6. Sample Database Records

### Case Record
```json
{
  "id": "c1f7a2b0-4d5e-6f7a-8b9c-0d1e2f3a4b5c",
  "caseNumber": "CASE-2026-ALPHA",
  "title": "Alpha Forensic Investigation",
  "status": "OPEN",
  "createdBy": "u1a2b3c4-5d6e-7f8a-9b0c-1d2e3f4a5b6c"
}
```

### Evidence Record
```json
{
  "id": "e1f2a3b4-5c6d-7e8f-9a0b-1c2d3e4f5a6b",
  "evidenceId": "ev_1786263810771_12e9c526",
  "caseId": "c1f7a2b0-4d5e-6f7a-8b9c-0d1e2f3a4b5c",
  "fileName": "forensic_report.pdf",
  "mimeType": "application/pdf",
  "fileSize": 1048576,
  "sha256Hash": "197a0efbc398fefdcc9f503c910bbfd77dd46f7129c52f704f098ce05de0689e",
  "ipfsCid": "bafybei197a0efbc398fefdcc9f503c910bbfd77dd46f71",
  "status": "REGISTERED",
  "registrationTxId": "7UMKCSQNOUKGJEBR5BXMV34LTBRAP2SEGNQE3R6G3TJ5FOFKKLIA",
  "registeredAt": "2026-08-09T13:53:28.000Z"
}
```
