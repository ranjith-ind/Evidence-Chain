import React, { useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { useVerifyEvidenceMutation } from '../hooks/useEvidenceChain'
import { HashDisplay } from '../components/data-display/HashDisplay'
import { FileCheck2, Upload, ArrowLeft, CheckCircle2, ShieldAlert } from 'lucide-react'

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
      setErrorMessage('Target Evidence ID is required.')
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
    <div className="flex flex-col gap-6 max-w-4xl mx-auto font-sans">
      <Link to="/dashboard" className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-ec-light font-mono">
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to Operations Center</span>
      </Link>

      <div className="ec-panel">
        <div className="ec-panel-header">
          <div className="flex items-center gap-2">
            <FileCheck2 className="w-4 h-4 text-ec-tealSlate" />
            <span>Read-Only Cryptographic Evidence Verification</span>
          </div>
        </div>

        <div className="p-6 flex flex-col gap-6">
          <p className="text-xs text-slate-300 leading-relaxed">
            Compare candidate evidence file SHA-256 against the immutable on-chain digest anchored on Algorand smart contract App #1027. Zero transactions or IPFS uploads.
          </p>

          {errorMessage && (
            <div className="p-3.5 rounded bg-rose-950/80 border border-rose-500/40 text-rose-300 text-xs font-mono">
              {errorMessage}
            </div>
          )}

          {/* Verification Form */}
          <form onSubmit={handleVerifySubmit} className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-300 font-mono uppercase">
                Target Evidence ID *
              </label>
              <input
                type="text"
                value={evidenceId}
                onChange={(e) => setEvidenceId(e.target.value)}
                placeholder="e.g. ev_1786264860411_c82bbf6c"
                className="bg-ec-deepNavy border border-ec-navy rounded px-3 py-2 font-mono text-xs text-white focus:outline-none focus:border-ec-teal"
                required
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-300 font-mono uppercase">
                Candidate Evidence File *
              </label>
              <label className="border border-dashed border-ec-navy hover:border-ec-teal bg-ec-deepNavy/80 rounded p-6 flex flex-col items-center justify-center gap-2 cursor-pointer transition-colors">
                <input
                  type="file"
                  onChange={(e) => e.target.files?.[0] && setSelectedFile(e.target.files[0])}
                  className="hidden"
                />
                <Upload className="w-5 h-5 text-ec-tealSlate" />
                <span className="text-xs font-medium text-slate-200">
                  {selectedFile ? `Candidate Selected: ${selectedFile.name}` : 'Click or Drag candidate file to compare'}
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={verifyMutation.isPending}
              className="btn-ec-primary w-full py-2.5"
            >
              {verifyMutation.isPending ? 'Calculating SHA-256 & Reading Algorand...' : 'Run Read-Only Integrity Check →'}
            </button>
          </form>

          {/* PPT Verification Result Banner (White Surface + Deep Navy Typography) */}
          {verificationResult && (
            <div className="flex flex-col gap-4 pt-4 border-t border-ec-navy">
              {verificationResult.result === 'AUTHENTIC' ? (
                <div className="ec-surface-light p-6 border-l-4 border-l-emerald-500 flex flex-col gap-2">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="w-7 h-7 text-emerald-600" />
                    <div>
                      <h3 className="text-base font-bold text-ec-navy font-mono">✓ AUTHENTIC INTEGRITY MATCH</h3>
                      <p className="text-xs text-ec-textMuted mt-0.5">
                        Candidate file SHA-256 matches the registered Algorand smart contract digest exactly.
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="ec-surface-light p-6 border-l-4 border-l-rose-500 flex flex-col gap-2">
                  <div className="flex items-center gap-3">
                    <ShieldAlert className="w-7 h-7 text-rose-600" />
                    <div>
                      <h3 className="text-base font-bold text-ec-navy font-mono">⚠ INTEGRITY MISMATCH (TAMPERED)</h3>
                      <p className="text-xs text-ec-textMuted mt-0.5">
                        Candidate file SHA-256 hash differs from the registered Algorand smart contract digest!
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="p-4 rounded bg-ec-deepNavy border border-ec-navy flex flex-col gap-3">
                <HashDisplay hash={verificationResult.calculatedHash} label="Calculated Candidate SHA-256 Digest" />
                <HashDisplay hash={verificationResult.registeredHash} label="Algorand Registered On-Chain SHA-256 Digest" />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
