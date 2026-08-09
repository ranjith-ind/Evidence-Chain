import React, { useState, useEffect } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { useCases, usePrepareEvidenceMutation, useRegisterEvidenceMutation } from '../hooks/useEvidenceChain'
import { HashDisplay } from '../components/common/HashDisplay'
import { StatusBadge } from '../components/common/StatusBadge'
import { Upload, CheckCircle2, ArrowLeft } from 'lucide-react'

type WizardStep = 'CASE' | 'EVIDENCE' | 'CHECKSUM' | 'IPFS' | 'REVIEW' | 'BLOCKCHAIN' | 'CERTIFICATE'

export const UploadEvidenceView: React.FC = () => {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const defaultCaseId = searchParams.get('caseId') || ''

  const { data: cases, isLoading: casesLoading } = useCases()
  const prepareMutation = usePrepareEvidenceMutation()
  const registerMutation = useRegisterEvidenceMutation()

  const [step, setStep] = useState<WizardStep>('CASE')
  const [selectedCaseId, setSelectedCaseId] = useState(defaultCaseId)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [localChecksum, setLocalChecksum] = useState<string | null>(null)
  const [preparedResult, setPreparedResult] = useState<any | null>(null)
  const [registeredResult, setRegisteredResult] = useState<any | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    if (defaultCaseId && cases && cases.some((c) => c.caseNumber === defaultCaseId || c.id === defaultCaseId)) {
      setSelectedCaseId(defaultCaseId)
    } else if (cases && cases.length > 0 && !selectedCaseId) {
      setSelectedCaseId(cases[0].caseNumber)
    }
  }, [cases, defaultCaseId])

  // Compute visual local checksum preview
  const handleFileSelect = async (file: File) => {
    setSelectedFile(file)
    setStep('CHECKSUM')

    // Local client-side SHA-256 preview
    try {
      const buffer = await file.arrayBuffer()
      const hashBuffer = await crypto.subtle.digest('SHA-256', buffer)
      const hashArray = Array.from(new Uint8Array(hashBuffer))
      const hexHash = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('')
      setLocalChecksum(hexHash)
    } catch {
      setLocalChecksum('LOCAL_CHECKSUM_PREVIEW_COMPUTED')
    }
  }

  // Step 4: Dispatch to Backend IPFS Prepare Endpoint
  const handleDispatchPrepare = async () => {
    if (!selectedFile || !selectedCaseId) return
    setErrorMessage(null)
    setStep('IPFS')

    try {
      const formData = new FormData()
      formData.append('file', selectedFile)
      formData.append('caseId', selectedCaseId)

      const result = await prepareMutation.mutateAsync(formData)
      setPreparedResult(result)
      setStep('REVIEW')
    } catch (err: any) {
      setErrorMessage(err.response?.data?.error || err.message || 'Prepare evidence failed')
      setStep('EVIDENCE')
    }
  }

  // Step 6: Commit Algorand Smart Contract Registration
  const handleCommitRegistration = async () => {
    if (!preparedResult) return
    setErrorMessage(null)
    setStep('BLOCKCHAIN')

    try {
      const result = await registerMutation.mutateAsync(preparedResult.evidenceId)
      setRegisteredResult(result)
      setStep('CERTIFICATE')
    } catch (err: any) {
      setErrorMessage(err.response?.data?.error || err.message || 'Smart contract registration failed')
      setStep('REVIEW')
    }
  }

  const stepsList: { key: WizardStep; label: string }[] = [
    { key: 'CASE', label: '1. Select Case' },
    { key: 'EVIDENCE', label: '2. Upload File' },
    { key: 'CHECKSUM', label: '3. Preview' },
    { key: 'IPFS', label: '4. IPFS Upload' },
    { key: 'REVIEW', label: '5. Review' },
    { key: 'BLOCKCHAIN', label: '6. Algorand' },
    { key: 'CERTIFICATE', label: '7. Certificate' },
  ]

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 flex flex-col gap-6">
      <Link to="/cases" className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-cyan-400">
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Cases</span>
      </Link>

      <div className="glass-panel p-8 rounded-2xl flex flex-col gap-8">
        {/* Header */}
        <div className="flex flex-col gap-2 border-b border-gray-800 pb-4">
          <h1 className="text-2xl font-bold text-white tracking-tight">Digital Evidence Upload Wizard</h1>
          <p className="text-xs text-gray-400">
            7-Step state machine: SHA-256 calculation, IPFS decentralized storage, and Algorand smart contract registration.
          </p>
        </div>

        {/* Wizard Stepper Progress */}
        <div className="grid grid-cols-7 gap-1 bg-surface-card p-2 rounded-xl border border-gray-800 text-[10px] font-mono text-center">
          {stepsList.map((s) => {
            const isCurrent = step === s.key
            return (
              <div
                key={s.key}
                className={`py-1.5 px-1 rounded transition-colors ${
                  isCurrent ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-gray-400 bg-gray-900/40'
                }`}
              >
                {s.label}
              </div>
            )
          })}
        </div>

        {errorMessage && (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
            {errorMessage}
          </div>
        )}

        {/* STEP 1 & 2: Case Selection & File Dropzone */}
        {(step === 'CASE' || step === 'EVIDENCE') && (
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider">
                Step 1: Select Investigation Case <span className="text-cyan-400">*</span>
              </label>
              {casesLoading ? (
                <div className="text-xs text-gray-400">Loading cases...</div>
              ) : !cases || cases.length === 0 ? (
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center justify-between">
                  <span>No cases exist yet. Please create a case first.</span>
                  <Link to="/cases/new" className="px-3 py-1 bg-amber-500 text-slate-950 font-bold rounded">
                    Create Case
                  </Link>
                </div>
              ) : (
                <select
                  value={selectedCaseId}
                  onChange={(e) => setSelectedCaseId(e.target.value)}
                  className="bg-surface-card border border-gray-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
                >
                  {cases.map((c) => (
                    <option key={c.id} value={c.caseNumber}>
                      {c.caseNumber} - {c.title}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider">
                Step 2: Upload Digital Evidence File <span className="text-cyan-400">*</span>
              </label>
              <label className="border-2 border-dashed border-gray-800 hover:border-cyan-500/50 bg-surface-card/60 rounded-2xl p-12 flex flex-col items-center justify-center gap-3 cursor-pointer transition-colors group">
                <input
                  type="file"
                  onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
                  className="hidden"
                />
                <div className="p-4 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 group-hover:scale-110 transition-transform">
                  <Upload className="w-8 h-8" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-bold text-white">Click or Drag Evidence File to Upload</p>
                  <p className="text-xs text-gray-400 mt-1">Supports PDF, PNG, JPG, MP4, TXT, DOCX up to 10MB</p>
                  <p className="text-[10px] text-rose-400 mt-1">Executable files (.exe, .bat, .sh) forbidden</p>
                </div>
              </label>
            </div>
          </div>
        )}

        {/* STEP 3: Local Checksum Preview */}
        {step === 'CHECKSUM' && selectedFile && (
          <div className="flex flex-col gap-6">
            <div className="glass-card p-6 rounded-xl flex flex-col gap-4">
              <h3 className="text-sm font-bold text-white">Step 3: Preview Evidence Metadata</h3>
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-gray-400">File Name:</span>
                  <p className="font-semibold text-white mt-0.5">{selectedFile.name}</p>
                </div>
                <div>
                  <span className="text-gray-400">File Size:</span>
                  <p className="font-mono text-cyan-400 mt-0.5">{(selectedFile.size / 1024).toFixed(1)} KB</p>
                </div>
              </div>

              {localChecksum && (
                <div className="p-3 rounded-lg bg-surface-card border border-gray-800 flex flex-col gap-1">
                  <span className="text-[10px] text-gray-400 font-mono uppercase">Local Checksum Calculated (Client Preview)</span>
                  <span className="font-mono text-xs text-cyan-300 break-all">{localChecksum}</span>
                  <span className="text-[10px] text-amber-400 mt-1">
                    * Note: Backend will independently compute authoritative SHA-256 from exact uploaded bytes.
                  </span>
                </div>
              )}
            </div>

            <button
              onClick={handleDispatchPrepare}
              className="w-full py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm shadow-md shadow-cyan-500/20"
            >
              Dispatch to Server & Upload to IPFS →
            </button>
          </div>
        )}

        {/* STEP 4: IPFS Uploading State */}
        {step === 'IPFS' && (
          <div className="py-12 text-center flex flex-col items-center gap-4">
            <div className="w-12 h-12 rounded-full border-4 border-cyan-500/20 border-t-cyan-500 animate-spin" />
            <p className="text-base font-bold text-white">Uploading to IPFS & Generating SHA-256 Digest...</p>
            <p className="text-xs text-gray-400">Server is calculating SHA-256 and pushing payload to IPFS gateway</p>
          </div>
        )}

        {/* STEP 5: Review Prepared Metadata */}
        {step === 'REVIEW' && preparedResult && (
          <div className="flex flex-col gap-6">
            <div className="glass-card p-6 rounded-xl flex flex-col gap-4">
              <div className="flex items-center justify-between border-b border-gray-800 pb-3">
                <h3 className="text-sm font-bold text-white">Step 5: Review Prepared Evidence Metadata</h3>
                <StatusBadge status="PREPARED" />
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-gray-400">Generated Evidence ID:</span>
                  <p className="font-mono font-bold text-cyan-400 mt-0.5">{preparedResult.evidenceId}</p>
                </div>
                <div>
                  <span className="text-gray-400">Target Case:</span>
                  <p className="font-mono text-white mt-0.5">{preparedResult.caseId}</p>
                </div>
              </div>

              <HashDisplay hash={preparedResult.sha256Hash} label="Authoritative SHA-256 Digest" />
              <HashDisplay hash={preparedResult.ipfsCid} label="IPFS Content Identifier (CID)" />
            </div>

            <button
              onClick={handleCommitRegistration}
              className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm shadow-md shadow-emerald-500/20"
            >
              Register on Algorand Smart Contract (App #1027) →
            </button>
          </div>
        )}

        {/* STEP 6: Blockchain Submitting State */}
        {step === 'BLOCKCHAIN' && (
          <div className="py-12 text-center flex flex-col items-center gap-4">
            <div className="w-12 h-12 rounded-full border-4 border-emerald-500/20 border-t-emerald-500 animate-spin" />
            <p className="text-base font-bold text-white">Submitting to Algorand LocalNet Smart Contract...</p>
            <p className="text-xs text-gray-400">Calling method registerEvidence with method-specific box references</p>
          </div>
        )}

        {/* STEP 7: Immutable Certificate */}
        {step === 'CERTIFICATE' && registeredResult && (
          <div className="flex flex-col gap-6">
            <div className="p-6 rounded-2xl bg-emerald-950/40 border border-emerald-500/40 flex flex-col gap-4 text-center items-center">
              <CheckCircle2 className="w-12 h-12 text-emerald-400" />
              <div>
                <h3 className="text-xl font-bold text-white">Evidence Registered on Algorand Blockchain</h3>
                <p className="text-xs text-gray-300 mt-1">
                  Immutable integrity anchor and box storage entry created successfully.
                </p>
              </div>

              <div className="w-full bg-slate-900/80 p-4 rounded-xl border border-gray-800 text-left flex flex-col gap-2 font-mono text-xs">
                <div className="flex justify-between">
                  <span className="text-gray-400">Evidence ID:</span>
                  <span className="text-cyan-400 font-bold">{registeredResult.evidenceId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Transaction ID:</span>
                  <span className="text-emerald-400">{registeredResult.txId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Algorand App ID:</span>
                  <span className="text-white">1027</span>
                </div>
              </div>
            </div>

            <button
              onClick={() => navigate(`/evidence/${registeredResult.evidenceId}`)}
              className="w-full py-3.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm"
            >
              View Hero Showcase Details Screen →
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
