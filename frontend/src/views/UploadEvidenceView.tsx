import React, { useState, useEffect } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { useCases, usePrepareEvidenceMutation, useRegisterEvidenceMutation } from '../hooks/useEvidenceChain'
import { HashDisplay } from '../components/data-display/HashDisplay'
import { StatusBadge } from '../components/data-display/StatusBadge'
import { UploadCloud, CheckCircle2, ArrowLeft } from 'lucide-react'

type IntakeStep = 'CASE' | 'FILE' | 'CHECKSUM' | 'IPFS' | 'REVIEW' | 'BLOCKCHAIN' | 'COMPLETE'

export const UploadEvidenceView: React.FC = () => {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const defaultCaseId = searchParams.get('caseId') || ''

  const { data: cases, isLoading: casesLoading } = useCases()
  const prepareMutation = usePrepareEvidenceMutation()
  const registerMutation = useRegisterEvidenceMutation()

  const [step, setStep] = useState<IntakeStep>('CASE')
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

  const handleFileSelect = async (file: File) => {
    setSelectedFile(file)
    setStep('CHECKSUM')

    try {
      const buffer = await file.arrayBuffer()
      const hashBuffer = await crypto.subtle.digest('SHA-256', buffer)
      const hashArray = Array.from(new Uint8Array(hashBuffer))
      const hexHash = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('')
      setLocalChecksum(hexHash)
    } catch {
      setLocalChecksum('LOCAL_CHECKSUM_PREVIEW_CALCULATED')
    }
  }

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
      setErrorMessage(err.response?.data?.error || err.message || 'Evidence intake failed.')
      setStep('FILE')
    }
  }

  const handleCommitRegistration = async () => {
    if (!preparedResult) return
    setErrorMessage(null)
    setStep('BLOCKCHAIN')

    try {
      const result = await registerMutation.mutateAsync(preparedResult.evidenceId)
      setRegisteredResult(result)
      setStep('COMPLETE')
    } catch (err: any) {
      setErrorMessage(err.response?.data?.error || err.message || 'Smart contract registration failed.')
      setStep('REVIEW')
    }
  }

  const stepsRailList: { key: IntakeStep; label: string }[] = [
    { key: 'CASE', label: '01 CASE' },
    { key: 'FILE', label: '02 FILE' },
    { key: 'CHECKSUM', label: '03 CHECKSUM' },
    { key: 'IPFS', label: '04 IPFS' },
    { key: 'REVIEW', label: '05 REVIEW' },
    { key: 'BLOCKCHAIN', label: '06 BLOCKCHAIN' },
    { key: 'COMPLETE', label: '07 COMPLETE' },
  ]

  return (
    <div className="flex flex-col gap-6 max-w-5xl mx-auto font-sans">
      <Link to="/cases" className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-ec-light font-mono">
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to Cases Registry</span>
      </Link>

      <div className="ec-panel flex flex-col md:flex-row min-h-[500px]">
        {/* Left Side Progress Rail */}
        <div className="w-full md:w-56 bg-ec-deepNavy border-b md:border-b-0 md:border-r border-ec-navy p-4 flex flex-col gap-3 font-mono shrink-0">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-ec-tealSlate mb-1">
            Intake Progress Rail
          </span>
          {stepsRailList.map((s) => {
            const isCurrent = step === s.key
            return (
              <div
                key={s.key}
                className={`px-3 py-2 rounded text-xs font-semibold flex items-center justify-between transition-colors ${
                  isCurrent
                    ? 'bg-ec-navy text-white border-l-2 border-ec-tealSlate'
                    : 'text-slate-400 bg-ec-navySecondary/50'
                }`}
              >
                <span>{s.label}</span>
              </div>
            )
          })}
        </div>

        {/* Right Main Content Area */}
        <div className="flex-1 p-6 flex flex-col justify-between gap-6">
          <div>
            <div className="border-b border-ec-navy pb-3 mb-6">
              <h1 className="text-lg font-bold text-white tracking-tight">Evidence Intake Console</h1>
              <p className="text-xs text-slate-300 mt-0.5">
                Ingest digital evidence file, compute SHA-256 digest, upload to IPFS, and anchor on Algorand App #1006
              </p>
            </div>

            {errorMessage && (
              <div className="p-3.5 rounded bg-rose-950/80 border border-rose-500/40 text-rose-300 text-xs font-mono mb-4">
                {errorMessage}
              </div>
            )}

            {/* STEP 1 & 2: Select Case & File Dropzone */}
            {(step === 'CASE' || step === 'FILE') && (
              <div className="flex flex-col gap-5">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-slate-300 font-mono uppercase">
                    01 Select Target Case *
                  </label>
                  {casesLoading ? (
                    <div className="text-xs text-slate-400 font-mono">Loading cases...</div>
                  ) : !cases || cases.length === 0 ? (
                    <div className="p-3 rounded bg-amber-950/80 border border-amber-500/40 text-amber-300 text-xs flex justify-between items-center font-mono">
                      <span>No cases exist in PostgreSQL yet.</span>
                      <Link to="/cases/new" className="px-2.5 py-1 bg-amber-500 text-slate-950 font-bold rounded">
                        Create Case
                      </Link>
                    </div>
                  ) : (
                    <select
                      value={selectedCaseId}
                      onChange={(e) => setSelectedCaseId(e.target.value)}
                      className="bg-ec-deepNavy border border-ec-navy rounded px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-ec-teal"
                    >
                      {cases.map((c) => (
                        <option key={c.id} value={c.caseNumber}>
                          {c.caseNumber} — {c.title}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-slate-300 font-mono uppercase">
                    02 Upload Evidence File *
                  </label>
                  <label className="border border-dashed border-ec-navy hover:border-ec-teal bg-ec-deepNavy/80 rounded p-8 flex flex-col items-center justify-center gap-2 cursor-pointer transition-colors">
                    <input
                      type="file"
                      onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
                      className="hidden"
                    />
                    <UploadCloud className="w-6 h-6 text-ec-tealSlate" />
                    <span className="text-xs font-medium text-slate-200">
                      Select or drop evidence asset to calculate checksum
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      Supports PDF, PNG, JPG, RAW, DOCX up to 10MB
                    </span>
                  </label>
                </div>
              </div>
            )}

            {/* STEP 3: Preview Checksum */}
            {step === 'CHECKSUM' && selectedFile && (
              <div className="flex flex-col gap-5">
                <div className="p-4 rounded bg-ec-navySecondary border border-ec-navy flex flex-col gap-3">
                  <span className="text-xs font-bold text-white font-mono border-b border-ec-navy pb-2">
                    03 Local Checksum Calculated (Preview)
                  </span>

                  <div className="grid grid-cols-2 gap-4 text-xs font-mono">
                    <div>
                      <span className="text-slate-400 text-[10px] uppercase">File Name</span>
                      <p className="text-white font-bold">{selectedFile.name}</p>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[10px] uppercase">File Size</span>
                      <p className="text-ec-light font-bold">{(selectedFile.size / 1024).toFixed(1)} KB</p>
                    </div>
                  </div>

                  {localChecksum && (
                    <div className="p-2.5 rounded bg-ec-deepNavy border border-ec-navy flex flex-col gap-1">
                      <span className="text-[10px] font-mono text-slate-400 uppercase">Local checksum calculated (Client Preview)</span>
                      <span className="font-mono text-xs text-ec-light break-all">{localChecksum}</span>
                    </div>
                  )}
                </div>

                <button
                  onClick={handleDispatchPrepare}
                  className="btn-ec-primary w-full py-2.5 font-mono"
                >
                  Dispatch to Backend & Upload to IPFS →
                </button>
              </div>
            )}

            {/* STEP 4: IPFS Upload Progress */}
            {step === 'IPFS' && (
              <div className="py-12 text-center flex flex-col items-center gap-3 font-mono">
                <div className="w-8 h-8 rounded-full border-2 border-ec-teal/30 border-t-ec-teal animate-spin" />
                <p className="text-xs font-bold text-white">Uploading to IPFS & Computing Authoritative SHA-256...</p>
                <p className="text-[11px] text-slate-400">Server is calculating SHA-256 and creating IPFS CID object</p>
              </div>
            )}

            {/* STEP 5: Review Metadata */}
            {step === 'REVIEW' && preparedResult && (
              <div className="flex flex-col gap-5">
                <div className="p-4 rounded bg-ec-navySecondary border border-ec-navy flex flex-col gap-3">
                  <div className="flex items-center justify-between border-b border-ec-navy pb-2">
                    <span className="text-xs font-bold text-white font-mono">05 Review Prepared Metadata</span>
                    <StatusBadge status="PREPARED" />
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-xs font-mono">
                    <div>
                      <span className="text-slate-400 text-[10px] uppercase">Evidence ID</span>
                      <p className="text-ec-light font-bold">{preparedResult.evidenceId}</p>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[10px] uppercase">Target Case</span>
                      <p className="text-white">{preparedResult.caseId}</p>
                    </div>
                  </div>

                  <HashDisplay hash={preparedResult.sha256Hash} label="Authoritative SHA-256 Digest" />
                  <HashDisplay hash={preparedResult.ipfsCid} label="IPFS Content Identifier (CID)" />
                </div>

                <button
                  onClick={handleCommitRegistration}
                  className="w-full py-2.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs font-mono shadow-sm"
                >
                  Commit Algorand Smart Contract Registration (App #1006) →
                </button>
              </div>
            )}

            {/* STEP 6: Blockchain Submitting */}
            {step === 'BLOCKCHAIN' && (
              <div className="py-12 text-center flex flex-col items-center gap-3 font-mono">
                <div className="w-8 h-8 rounded-full border-2 border-emerald-500/30 border-t-emerald-500 animate-spin" />
                <p className="text-xs font-bold text-white">Submitting to Algorand Smart Contract App #1006...</p>
                <p className="text-[11px] text-slate-400">Executing registerEvidence with required method-specific box references</p>
              </div>
            )}

            {/* STEP 7: Intake Complete */}
            {step === 'COMPLETE' && registeredResult && (
              <div className="flex flex-col gap-5">
                <div className="p-5 rounded bg-emerald-950/80 border border-emerald-500/40 flex flex-col gap-3 font-mono">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    <span className="text-sm font-bold text-emerald-300">Evidence Anchored on Algorand</span>
                  </div>
                  <div className="text-xs flex flex-col gap-1 text-slate-300">
                    <div>Evidence ID: <strong className="text-ec-light">{registeredResult.evidenceId}</strong></div>
                    <div>Transaction ID: <strong className="text-emerald-400">{registeredResult.txId}</strong></div>
                    <div>App ID: <strong className="text-white">1006</strong></div>
                  </div>
                </div>

                <button
                  onClick={() => navigate(`/evidence/${registeredResult.evidenceId}`)}
                  className="btn-ec-primary w-full py-2.5 font-mono"
                >
                  View Showcase Record →
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
