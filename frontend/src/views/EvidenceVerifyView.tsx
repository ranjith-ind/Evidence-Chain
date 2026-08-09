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
    <div className="flex flex-col gap-6 max-w-4xl mx-auto font-sans text-[#F7F7F5]">
      <Link to="/dashboard" className="inline-flex items-center gap-1.5 text-xs text-[#9CA1A5] hover:text-[#F7F7F5] font-mono">
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to Operations Center</span>
      </Link>

      <div className="gf-panel">
        <div className="gf-panel-header">
          <div className="flex items-center gap-2">
            <FileCheck2 className="w-4 h-4 text-[#D5D9DC]" />
            <span>Read-Only Cryptographic Evidence Verification</span>
          </div>
        </div>

        <div className="p-6 flex flex-col gap-6">
          <p className="text-xs text-[#9CA1A5] leading-relaxed">
            Compare candidate evidence file SHA-256 against the immutable on-chain digest anchored on Algorand smart contract App #1027. Zero transactions or IPFS uploads.
          </p>

          {errorMessage && (
            <div className="p-3.5 rounded bg-[#E96B7A]/20 border border-[#E96B7A]/50 text-[#E96B7A] text-xs font-mono">
              {errorMessage}
            </div>
          )}

          {/* Verification Form */}
          <form onSubmit={handleVerifySubmit} className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-[#9CA1A5] font-mono uppercase">
                Target Evidence ID *
              </label>
              <input
                type="text"
                value={evidenceId}
                onChange={(e) => setEvidenceId(e.target.value)}
                placeholder="e.g. ev_1786264860411_c82bbf6c"
                className="bg-[#111315] border border-[#30353A] rounded px-3 py-2 font-mono text-xs text-[#F7F7F5] focus:outline-none focus:border-[#D5D9DC]"
                required
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-[#9CA1A5] font-mono uppercase">
                Candidate Evidence File *
              </label>
              <label className="border border-dashed border-[#30353A] hover:border-[#D5D9DC] bg-[#111315]/80 rounded p-6 flex flex-col items-center justify-center gap-2 cursor-pointer transition-colors">
                <input
                  type="file"
                  onChange={(e) => e.target.files?.[0] && setSelectedFile(e.target.files[0])}
                  className="hidden"
                />
                <Upload className="w-5 h-5 text-[#D5D9DC]" />
                <span className="text-xs font-medium text-slate-200">
                  {selectedFile ? `Candidate Selected: ${selectedFile.name}` : 'Click or Drag candidate file to compare'}
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={verifyMutation.isPending}
              className="btn-gf-primary w-full py-2.5"
            >
              {verifyMutation.isPending ? 'Calculating SHA-256 & Reading Algorand...' : 'Run Read-Only Integrity Check →'}
            </button>
          </form>

          {/* Verification Result Banner */}
          {verificationResult && (
            <div className="flex flex-col gap-4 pt-4 border-t border-[#30353A]">
              {verificationResult.result === 'AUTHENTIC' ? (
                <div className="gf-panel p-6 border-l-4 border-l-[#49C995] flex flex-col gap-2">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="w-7 h-7 text-[#49C995]" />
                    <div>
                      <h3 className="text-base font-bold text-[#49C995] font-mono">✓ AUTHENTIC INTEGRITY MATCH</h3>
                      <p className="text-xs text-[#9CA1A5] mt-0.5">
                        Candidate file SHA-256 matches the registered Algorand smart contract digest exactly.
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="gf-panel p-6 border-l-4 border-l-[#E96B7A] flex flex-col gap-2">
                  <div className="flex items-center gap-3">
                    <ShieldAlert className="w-7 h-7 text-[#E96B7A]" />
                    <div>
                      <h3 className="text-base font-bold text-[#E96B7A] font-mono">⚠ INTEGRITY MISMATCH (TAMPERED)</h3>
                      <p className="text-xs text-[#9CA1A5] mt-0.5">
                        Candidate file SHA-256 hash differs from the registered Algorand smart contract digest!
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="p-4 rounded bg-[#111315] border border-[#30353A] flex flex-col gap-3">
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
