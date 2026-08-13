import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiService } from '../services/api'

export function useDashboardStats() {
  return useQuery({
    queryKey: ['stats'],
    queryFn: () => apiService.getStats(),
    refetchInterval: 10000,
  })
}

export function useCases() {
  return useQuery({
    queryKey: ['cases'],
    queryFn: () => apiService.getCases(),
  })
}

export function useCaseDetails(caseId: string) {
  return useQuery({
    queryKey: ['case', caseId],
    queryFn: () => apiService.getCaseById(caseId),
    enabled: !!caseId,
  })
}

export function useEvidenceDetails(evidenceId: string) {
  return useQuery({
    queryKey: ['evidence', evidenceId],
    queryFn: () => apiService.getEvidenceDetails(evidenceId),
    enabled: !!evidenceId,
  })
}

export function useCustodyTimeline(evidenceId: string) {
  return useQuery({
    queryKey: ['custody', evidenceId],
    queryFn: () => apiService.getCustodyTimeline(evidenceId),
    enabled: !!evidenceId,
  })
}

// --- Mutations ---

export function useCreateCaseMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: { caseNumber: string; title: string; description?: string; createdByWallet?: string }) =>
      apiService.createCase(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cases'] })
      queryClient.invalidateQueries({ queryKey: ['stats'] })
    },
  })
}

export function usePrepareEvidenceMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (formData: FormData) => apiService.prepareEvidence(formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cases'] })
      queryClient.invalidateQueries({ queryKey: ['stats'] })
    },
  })
}

export function useRegisterEvidenceMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (evidenceId: string) => apiService.registerEvidence(evidenceId),
    onSuccess: (_, evidenceId) => {
      queryClient.invalidateQueries({ queryKey: ['evidence', evidenceId] })
      queryClient.invalidateQueries({ queryKey: ['stats'] })
      queryClient.invalidateQueries({ queryKey: ['cases'] })
    },
  })
}

export function useVerifyEvidenceMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (formData: FormData) => apiService.verifyEvidence(formData),
    onSuccess: (_, variables) => {
      const evidenceId = variables.get('evidenceId') as string
      if (evidenceId) {
        queryClient.invalidateQueries({ queryKey: ['evidence', evidenceId] })
      }
      queryClient.invalidateQueries({ queryKey: ['stats'] })
    },
  })
}

export function useTransferCustodyMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: { evidenceId: string; newCustodian: string; actionReason: string }) =>
      apiService.transferCustody(data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['evidence', variables.evidenceId] })
      queryClient.invalidateQueries({ queryKey: ['custody', variables.evidenceId] })
    },
  })
}

export function useVerifyEvidencePaidMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (params: { formData: FormData; paymentTxId?: string; paymentReference?: string }) =>
      apiService.verifyEvidencePaid(params.formData, params.paymentTxId, params.paymentReference),
    onSuccess: (_, variables) => {
      const evidenceId = variables.formData.get('evidenceId') as string
      if (evidenceId) {
        queryClient.invalidateQueries({ queryKey: ['evidence', evidenceId] })
      }
      queryClient.invalidateQueries({ queryKey: ['stats'] })
    },
  })
}

