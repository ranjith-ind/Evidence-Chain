import axios from 'axios'
import type {
  Case,
  EvidenceDetailsResponse,
  CustodyTimelineResponse,
  DashboardStats,
  X402VerificationSuccessResponse,
} from '../types/api.types'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// --- API Service Methods ---

export const apiService = {
  // Stats
  getStats: async (): Promise<DashboardStats> => {
    const res = await apiClient.get<DashboardStats>('/stats')
    return res.data
  },

  // Cases
  getCases: async (): Promise<Case[]> => {
    const res = await apiClient.get<Case[]>('/cases')
    return res.data
  },

  getCaseById: async (caseId: string): Promise<Case> => {
    const res = await apiClient.get<Case>(`/cases/${caseId}`)
    return res.data
  },

  createCase: async (data: {
    caseNumber: string
    title: string
    description?: string
    createdByWallet?: string
  }): Promise<Case> => {
    const res = await apiClient.post<Case>('/cases', data)
    return res.data
  },

  // Evidence
  prepareEvidence: async (formData: FormData): Promise<{
    evidenceId: string
    caseId: string
    sha256Hash: string
    ipfsCid: string
    fileName: string
    fileSize: number
    mimeType: string
    status: 'PREPARED'
    createdAt: string
  }> => {
    const res = await apiClient.post('/evidence/prepare', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return res.data
  },

  registerEvidence: async (evidenceId: string): Promise<{
    evidenceId: string
    txId: string
    appId: string
    status: 'REGISTERED'
    alreadyRegistered?: boolean
  }> => {
    const res = await apiClient.post('/evidence/register', { evidenceId })
    return res.data
  },

  verifyEvidence: async (formData: FormData): Promise<{
    evidenceId: string
    calculatedHash: string
    registeredHash: string
    verified: boolean
    result: 'AUTHENTIC' | 'TAMPERED'
    uploader?: string
    currentCustodian?: string
    onChainStatus?: string
  }> => {
    const res = await apiClient.post('/evidence/verify', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return res.data
  },

  verifyEvidencePaid: async (
    formData: FormData,
    paymentTxId?: string,
    paymentReference?: string,
  ): Promise<X402VerificationSuccessResponse> => {
    const headers: Record<string, string> = {
      'Content-Type': 'multipart/form-data',
    }
    if (paymentTxId) {
      headers['X-Payment-Proof'] = paymentTxId
    }
    if (paymentReference) {
      headers['X-Payment-Reference'] = paymentReference
    }
    const res = await apiClient.post<X402VerificationSuccessResponse>('/x402/verify', formData, { headers })
    return res.data
  },

  getEvidenceDetails: async (evidenceId: string): Promise<EvidenceDetailsResponse> => {
    const res = await apiClient.get<EvidenceDetailsResponse>(`/evidence/${evidenceId}`)
    return res.data
  },

  getCustodyTimeline: async (evidenceId: string): Promise<CustodyTimelineResponse> => {
    const res = await apiClient.get<CustodyTimelineResponse>(`/evidence/${evidenceId}/custody`)
    return res.data
  },

  transferCustody: async (data: {
    evidenceId: string
    newCustodian: string
    actionReason: string
  }): Promise<{
    evidenceId: string
    txId: string
    newCustodian: string
    actionReason: string
  }> => {
    const res = await apiClient.post(`/evidence/${data.evidenceId}/transfer-custody`, {
      newCustodian: data.newCustodian,
      actionReason: data.actionReason,
    })
    return res.data
  },
}

