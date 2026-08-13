export type EvidenceStatus = 'PREPARED' | 'REGISTERED'
export type VerificationResult = 'AUTHENTIC' | 'TAMPERED'
export type CaseStatus = 'OPEN' | 'ACTIVE' | 'CLOSED' | 'ARCHIVED'

export interface User {
  id: string
  walletAddress: string
  role: string
  createdAt: string
}

export interface Case {
  id: string
  caseNumber: string
  title: string
  description?: string
  createdBy: string
  status: CaseStatus
  createdAt: string
  creator?: User
  evidence?: Evidence[]
}

export interface VerificationRecord {
  id: string
  evidenceId: string
  calculatedHash: string
  registeredHash: string
  result: VerificationResult
  verifiedAt: string
  verifierAddress?: string
  requestSource?: string
}

export interface AuditLog {
  id: string
  evidenceId?: string
  action: string
  actorAddress: string
  timestamp: string
  metadata?: Record<string, any>
}

export interface Evidence {
  id: string
  evidenceId: string
  caseId: string
  fileName: string
  mimeType: string
  fileSize: number
  sha256Hash: string
  ipfsCid: string
  status: EvidenceStatus
  uploaderAddress: string
  registrationTxId?: string
  registeredAt?: string
  createdAt: string
  case?: Case
  verifications?: VerificationRecord[]
  auditLogs?: AuditLog[]
}

export interface BlockchainRecord {
  evidenceId: string
  caseId: string
  evidenceHash: string
  ipfsCid: string
  uploader: string
  currentCustodian: string
  createdAt: string
  status: string
}

export interface EvidenceDetailsResponse {
  evidenceId: string
  caseId: string
  status: EvidenceStatus
  blockchain: BlockchainRecord | null
  application: Evidence | null
}

export interface CustodyEntry {
  index: string
  evidenceId: string
  fromCustodian: string
  toCustodian: string
  timestamp: string
  actionReason: string
}

export interface CustodyTimelineResponse {
  evidenceId: string
  custodyCount: number
  timeline: CustodyEntry[]
}

export interface DashboardStats {
  totalCases: number
  totalEvidence: number
  registeredEvidence: number
  preparedEvidence: number
  authenticVerifications: number
  tamperedVerifications: number
}

export interface X402PaymentRequirement {
  protocol: string
  network: string
  currency: string
  amountMicroAlgos: number
  amountAlgo: string
  recipient: string
  reference: string
  noteRequirement: string
  expiresAt: string
  evidenceId: string
}

export interface X402PaymentRequiredResponse {
  error: string
  message: string
  payment: X402PaymentRequirement
}

export interface X402VerificationReport {
  reportId: string
  evidenceId: string
  caseId?: string
  result: 'AUTHENTIC' | 'TAMPERED'
  calculatedHash: string
  registeredHash: string
  match: boolean
  algorandAppId: string
  registrationTxId?: string
  verifiedAt: string
  payment: {
    paymentTxId: string
    paymentReference: string
    payerAddress: string
    amountMicroAlgos: string
    recipientAddress: string
  }
}

export interface X402VerificationSuccessResponse {
  success: boolean
  report: X402VerificationReport
  receipt: {
    receiptId: string
    signature: string
    signingAlgorithm: string
  }
}

