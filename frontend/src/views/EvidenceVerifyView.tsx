import React, { useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { useVerifyEvidenceMutation } from '../hooks/useEvidenceChain'
import { HashDisplay } from '../components/common/HashDisplay'
import { FileCheck, Upload, ArrowLeft, CheckCircle2, ShieldAlert } from 'lucide-react'

export const EvidenceVerifyView: React.FC = () => {
  const [searchParams] = useSearchParams()
  const defaultEvidenceId = searchParams.get('evidenceId') || ''

  const verifyMutation = useVerifyEvidenceMutation()

  const [evidenceId, setEvidenceId] = useState(defaultEvidenceId)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [verificationResult, setVerificationResult] = useState<any | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)
    setVerificationResult(null)

    if (!evidenceId.trim()) {
      setErrorMessage('Evidence ID is required.')
      return
    }

    if (!selectedFile) {
      setErrorMessage('Candidate evidence file is required.')
      return
    }

    try {
      const formData = new FormData()
      formData.append('evidenceId', evidenceId.trim())
      formData.append('file', selectedFile)

      const result = await verifyMutation.mutateAsync(formData)
      setVerificationResult(result)
    } catch (err: any) {
      setErrorMessage(err.response?.data?.error || err.message || 'Verification failed.')
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 flex flex-col gap-6">
      <Link to="/dashboard" className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-cyan-400">
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Dashboard</span>
      </Link>

      <div className="glass-panel p-8 rounded-2xl flex flex-col gap-6">
        {/* Header */}
        <div className="flex items-center gap-3 border-b border-gray-800 pb-4">
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
            <FileCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Read-Only Evidence Verification</h1>
            <p className="text-xs text-gray-400">
              Compares candidate file SHA-256 against authoritative Algorand smart contract on-chain digest. Zero transactions or IPFS uploads.
            </p>
          </div>
        </div>

        {errorMessage && (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
            {errorMessage}
          </div>
        )}

        {/* Verification Form */}
        <form onSubmit={handleVerifySubmit} className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider">
              Target Evidence ID <span className="text-cyan-400">*</span>
            </label>
            <input
              type="text"
              value={evidenceId}
              onChange={(e) => setEvidenceId(e.target.value)}
              placeholder="e.g. ev_1786263810771_12e9c526"
              className="bg-surface-card border border-gray-800 rounded-xl px-4 py-2.5 font-mono text-sm text-white focus:outline-none focus:border-cyan-500"
              required
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider">
              Candidate Evidence File <span className="text-cyan-400">*</span>
            </label>
            <label className="border-2 border-dashed border-gray-800 hover:border-emerald-500/50 bg-surface-card/60 rounded-xl p-8 flex flex-col items-center justify-center gap-2 cursor-pointer transition-colors">
              <input
                type="file"
                onChange={(e) => e.target.files?.[0] && setSelectedFile(e.target.files[0])}
                className="hidden"
              />
              <Upload className="w-6 h-6 text-emerald-400" />
              <span className="text-xs font-semibold text-white">
                {selectedFile ? `Selected: ${selectedFile.name}` : 'Click to select candidate file for verification'}
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={verifyMutation.isPending}
            className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-extrabold text-sm shadow-md shadow-emerald-500/20"
          >
            {verifyMutation.isPending ? 'Calculating SHA-256 & Reading Algorand...' : 'Run Read-Only Verification →'}
          </button>
        </form>

        {/* Verification Result Display */}
        {verificationResult && (
          <div className="mt-4 flex flex-col gap-4">
            {verificationResult.result === 'AUTHENTIC' ? (
              <div className="p-6 rounded-2xl bg-emerald-950/40 border border-emerald-500/50 flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                  <div>
                    <h3 className="text-lg font-bold text-emerald-300">✓ EVIDENCE INTEGRITY VERIFIED (AUTHENTIC)</h3>
                    <p className="text-xs text-gray-300">
                      Candidate SHA-256 hash matches the authoritative Algorand smart contract digest exactly.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-6 rounded-2xl bg-rose-950/40 border border-rose-500/50 flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <ShieldAlert className="w-8 h-8 text-rose-400" />
                  <div>
                    <h3 className="text-lg font-bold text-rose-300">⚠ EVIDENCE INTEGRITY MISMATCH (TAMPERED)</h3>
                    <p className="text-xs text-gray-300">
                      Candidate SHA-256 hash differs from the registered Algorand smart contract digest!
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="glass-card p-5 rounded-xl flex flex-col gap-3">
              <HashDisplay hash={verificationResult.calculatedHash} label="Calculated Candidate SHA-256" />
              <HashDisplay hash={verificationResult.registeredHash} label="Algorand Registered On-Chain SHA-256" />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
