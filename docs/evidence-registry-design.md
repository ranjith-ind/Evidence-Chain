# EvidenceRegistry Architecture & Storage Design

## 1. Overview & Purpose
`EvidenceRegistry` is the primary smart contract for **EvidenceChain** on the Algorand blockchain.
It provides an immutable integrity anchor and an auditable custody lifecycle log for digital evidence items without storing heavy evidence files on-chain.

## 2. On-Chain vs. Off-Chain Data Boundaries

### Stored On-Chain (Algorand Box Storage):
- `evidenceId`: Unique evidence string identifier.
- `caseId`: Legal/investigation case reference string.
- `evidenceHash`: Immutable SHA-256 cryptographic hash of the original evidence file.
- `ipfsCid`: IPFS content identifier pointing to off-chain encrypted evidence storage.
- `uploader`: Algorand address of the original registrant.
- `createdAt`: Blockchain timestamp when the record was registered.
- `status`: Controlled lifecycle status (`REGISTERED`, `CUSTODY_TRANSFERRED`).
- `currentCustodian`: Algorand address of the current authorized custodian.
- `custodyHistory`: Append-only transition logs recording every custody handoff.

### NEVER Stored On-Chain:
- Binary files (images, audio, video, PDFs, disk dumps).
- Sensitive unencrypted evidence content.

---

## 3. Storage Architecture: Algorand BoxMap

Algorand Global State is limited to a maximum of 64 key-value pairs per contract. To support scalable evidence registration across many cases and evidence items, `EvidenceRegistry` uses **Algorand Box Storage (`BoxMap`)**.

### Storage Mapping

1. **Evidence Record Map** (`ev:` prefix):
   - Key: `ev:<evidenceId>`
   - Value: `EvidenceRecord` ARC4 Struct
   - Scope: 1 box per registered evidence record.

2. **Custody Count Map** (`cc:` prefix):
   - Key: `cc:<evidenceId>`
   - Value: `uint64` (Total custody transition count for this evidence item).

3. **Custody Record Map** (`ch:` prefix):
   - Key: `ch:<evidenceId>:<index>`
   - Value: `CustodyRecord` ARC4 Struct
   - Scope: Append-only boxes recording every custody handoff.

---

## 4. Minimum Balance Requirement (MBR) Calculation

In Algorand, creating a Box increases the contract account's Minimum Balance Requirement (MBR) according to the protocol formula:

$$\text{MBR} = 2500 + 400 \times (\text{box\_name\_bytes} + \text{box\_value\_bytes}) \text{ µALGO}$$

### Exact MBR Breakdown

1. **Evidence Record Box (`ev:<evidenceId>`)**:
   - Box Name: `ev:` (3 bytes) + `evidenceId` (36 bytes UUID) = **39 bytes**
   - Box Value: ARC4 Struct (`EvidenceRecord`) ≈ **281 bytes**
   - $\text{MBR} = 2500 + 400 \times (39 + 281) = 2500 + 400 \times (320) = 130,500 \text{ µALGO}$ (**~0.1305 ALGO**)

2. **Custody Count Box (`cc:<evidenceId>`)**:
   - Box Name: `cc:` (3 bytes) + `evidenceId` (36 bytes) = **39 bytes**
   - Box Value: uint64 = **8 bytes**
   - $\text{MBR} = 2500 + 400 \times (39 + 8) = 2500 + 400 \times (47) = 21,300 \text{ µALGO}$ (**~0.0213 ALGO**)

3. **Custody Record Box (`ch:<evidenceId>:<index>`)**:
   - Box Name: `ch:` (3 bytes) + `evidenceId` (36 bytes) + `:` (1 byte) + `index` (8 bytes uint64) = **48 bytes**
   - Box Value: ARC4 Struct (`CustodyRecord`) ≈ **142 bytes**
   - $\text{MBR} = 2500 + 400 \times (48 + 142) = 2500 + 400 \times (190) = 78,500 \text{ µALGO}$ (**~0.0785 ALGO**)

> **Note on Funding**: In LocalNet development and testing, the contract account is seeded with a 5 ALGO buffer to cover box MBR for multiple test evidence registrations and custody handoffs.

---

## 5. Runtime Box Reference Rules

Algorand AVM transactions accessing Box storage must specify the target box keys in the transaction's `boxReferences` array (`Txn.boxes`, max 8 box references per transaction).

When calling contract methods via the generated TypeScript client (`EvidenceRegistryClient`), callers must supply `boxReferences`:
- `registerEvidence`: Pass box references for `ev:<evidenceId>`, `cc:<evidenceId>`, `ch:<evidenceId>:0`.
- `getEvidence`: Pass box reference for `ev:<evidenceId>`.
- `verifyEvidence`: Pass box reference for `ev:<evidenceId>`.
- `transferCustody`: Pass box references for `ev:<evidenceId>`, `cc:<evidenceId>`, `ch:<evidenceId>:<nextIndex>`.
- `getCustodyEntry`: Pass box reference for `ch:<evidenceId>:<index>`.

---

## 6. Authorization & Security Rules

- `registerEvidence`: `Txn.sender` is recorded as `uploader` and initial `currentCustodian`.
- `transferCustody`: **STRICT AUTHORIZATION REQUIREMENT**: `Txn.sender == currentCustodian`.
  - The original uploader **cannot** bypass the current custodian once custody has been transferred.
- Read & Verification methods (`getEvidence`, `verifyEvidence`, `getCustodyHistory`): Publicly accessible read operations.
