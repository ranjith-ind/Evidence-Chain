import React, { useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { useVerifyEvidenceMutation, useVerifyEvidencePaidMutation } from '../hooks/useEvidenceChain'
import { HashDisplay } from '../components/data-display/HashDisplay'
import type { X402PaymentRequirement, X402VerificationSuccessResponse } from '../types/api.types'
import { FileCheck2, Upload, ArrowLeft, CheckCircle2, ShieldAlert, CreditCard, ShieldCheck, Coins, Key, Copy, Check } from 'lucide-react'

type VerificationMode = 'FREE' | 'X402'

export const EvidenceVerifyView: React.FC = () => {
  const [searchParams] = useSearchParams()
  const defaultEvidenceId = searchParams.get('evidenceId') || ''

  const verifyFreeMutation = useVerifyEvidenceMutation()
  const verifyPaidMutation = useVerifyEvidencePaidMutation()

  const [mode, setMode] = useState<VerificationMode>('FREE')
  const [evidenceId, setEvidenceId] = useState(defaultEvidenceId)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  
  // Results & Errors
  const [freeResult, setFreeResult] = useState<any | null>(null)
  const [paidResult, setPaidResult] = useState<X402VerificationSuccessResponse | null>(null)
  const [paymentReq, setPaymentReq] = useState<X402PaymentRequirement | null>(null)
  const [paymentTxId, setPaymentTxId] = useState('')
  const [paymentRef, setPaymentRef] = useState('')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [copiedNote, setCopiedNote] = useState(false)

  const handleFreeVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)
    setFreeResult(null)
    setPaidResult(null)
    setPaymentReq(null)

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

      const result = await verifyFreeMutation.mutateAsync(formData)
      setFreeResult(result)
    } catch (err: any) {
      setErrorMessage(err.response?.data?.error || err.response?.data?.message || err.message || 'Free verification failed.')
    }
  }

  const handlePaidVerifySubmit = async (e: React.FormEvent, txIdOverride?: string) => {
    e?.preventDefault()
    setErrorMessage(null)
    setFreeResult(null)

    if (!evidenceId.trim()) {
      setErrorMessage('Target Evidence ID is required.')
      return
    }

    if (!selectedFile) {
      setErrorMessage('Candidate evidence file is required.')
      return
    }

    const txToUse = txIdOverride !== undefined ? txIdOverride : paymentTxId.trim()

    try {
      const formData = new FormData()
      formData.append('evidenceId', evidenceId.trim())
      formData.append('file', selectedFile)

      const response = await verifyPaidMutation.mutateAsync({
        formData,
        paymentTxId: txToUse || undefined,
        paymentReference: paymentRef.trim() || undefined,
      })

      setPaidResult(response)
      setPaymentReq(null)
    } catch (err: any) {
      if (err.response?.status === 402) {
        // Parse HTTP 402 Payment Required requirements
        const reqData = err.response.data?.payment
        if (reqData) {
          setPaymentReq(reqData)
          setPaymentRef(reqData.reference)
          setErrorMessage(null)
        } else {
          setErrorMessage('HTTP 402 Payment Required: Algorand payment mandatory for commercial verification.')
        }
      } else {
        setErrorMessage(
          err.response?.data?.message || err.response?.data?.error || err.message || 'x402 Paid verification failed.',
        )
      }
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    setCopiedNote(true)
    setTimeout(() => setCopiedNote(false), 2000)
  }

  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto font-sans text-[#F7F7F5]">
      <Link to="/dashboard" className="inline-flex items-center gap-1.5 text-xs text-[#9CA1A5] hover:text-[#F7F7F5] font-mono">
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to Operations Center</span>
      </Link>

      <div className="gf-panel">
        <div className="gf-panel-header flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileCheck2 className="w-4 h-4 text-[#D5D9DC]" />
            <span>Cryptographic Evidence Verification Engine</span>
          </div>

          {/* Mode Switcher */}
          <div className="flex items-center bg-[#111315] p-1 rounded border border-[#30353A] font-mono text-xs">
            <button
              onClick={() => {
                setMode('FREE')
                setErrorMessage(null)
              }}
              className={`px-3 py-1 rounded transition-colors ${
                mode === 'FREE'
                  ? 'bg-[#30353A] text-white font-bold'
                  : 'text-[#9CA1A5] hover:text-white'
              }`}
            >
              Free Inspection
            </button>
            <button
              onClick={() => {
                setMode('X402')
                setErrorMessage(null)
              }}
              className={`px-3 py-1 rounded flex items-center gap-1 transition-colors ${
                mode === 'X402'
                  ? 'bg-[#49C995] text-[#111315] font-bold'
                  : 'text-[#49C995] hover:text-white'
              }`}
            >
              <CreditCard className="w-3 h-3" />
              <span>x402 Paid Protocol</span>
            </button>
          </div>
        </div>

        <div className="p-6 flex flex-col gap-6">
          {mode === 'FREE' ? (
            <p className="text-xs text-[#9CA1A5] leading-relaxed">
              <strong>Free Read-Only Mode:</strong> Compare candidate evidence file SHA-256 against the immutable on-chain digest anchored on Algorand smart contract App #1006. Zero transactions or IPFS uploads.
            </p>
          ) : (
            <p className="text-xs text-[#9CA1A5] leading-relaxed">
              <strong>x402 Commercial Machine-to-Machine Mode:</strong> Algorand-native paid verification protocol. Requires 0.1 ALGO payment proof bound to the evidence ID. Returns a cryptographically signed HMAC-SHA256 audit receipt.
            </p>
          )}

          {errorMessage && (
            <div className="p-3.5 rounded bg-[#E96B7A]/20 border border-[#E96B7A]/50 text-[#E96B7A] text-xs font-mono">
              {errorMessage}
            </div>
          )}

          {/* Verification Form */}
          <form
            onSubmit={mode === 'FREE' ? handleFreeVerifySubmit : (e) => handlePaidVerifySubmit(e)}
            className="flex flex-col gap-5"
          >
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

            {mode === 'X402' && paymentReq && (
              <div className="p-4 rounded bg-[#181B1E] border border-[#49C995]/40 flex flex-col gap-4 font-mono text-xs">
                <div className="flex items-center justify-between border-b border-[#30353A] pb-2">
                  <div className="flex items-center gap-2 text-[#49C995]">
                    <Coins className="w-4 h-4" />
                    <span className="font-bold">HTTP 402 PAYMENT REQUIRED</span>
                  </div>
                  <span className="text-[10px] text-[#9CA1A5]">{paymentReq.protocol}</span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-[11px]">
                  <div>
                    <span className="text-[#9CA1A5] block">Price</span>
                    <strong className="text-[#49C995] text-sm">{paymentReq.amountAlgo} ALGO</strong> ({paymentReq.amountMicroAlgos} µALGO)
                  </div>
                  <div>
                    <span className="text-[#9CA1A5] block">Recipient Address</span>
                    <span className="text-white truncate block">{paymentReq.recipient}</span>
                  </div>
                </div>

                <div className="p-2.5 rounded bg-[#111315] border border-[#30353A] flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-[#9CA1A5] uppercase">Mandatory Algorand Transaction Note</span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(paymentReq.noteRequirement)}
                      className="text-[10px] text-[#49C995] hover:underline flex items-center gap-1"
                    >
                      {copiedNote ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedNote ? 'Copied' : 'Copy Note'}</span>
                    </button>
                  </div>
                  <code className="text-[#49C995] font-bold text-xs break-all">{paymentReq.noteRequirement}</code>
                </div>

                {/* Payment TxID Input */}
                <div className="flex flex-col gap-1.5 pt-2 border-t border-[#30353A]">
                  <label className="text-[11px] font-semibold text-white uppercase">
                    Algorand Payment Transaction ID (X-Payment-Proof) *
                  </label>
                  <input
                    type="text"
                    value={paymentTxId}
                    onChange={(e) => setPaymentTxId(e.target.value)}
                    placeholder="Enter confirmed Algorand LocalNet payment TxID..."
                    className="bg-[#111315] border border-[#30353A] rounded px-3 py-2 font-mono text-xs text-[#F7F7F5] focus:outline-none focus:border-[#49C995]"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={verifyFreeMutation.isPending || verifyPaidMutation.isPending}
              className={`w-full py-2.5 rounded font-mono font-bold text-xs transition-all ${
                mode === 'X402'
                  ? 'bg-[#49C995] hover:bg-[#49C995]/80 text-[#111315]'
                  : 'btn-gf-primary'
              }`}
            >
              {verifyFreeMutation.isPending || verifyPaidMutation.isPending
                ? 'Processing Cryptographic Verification...'
                : mode === 'X402'
                ? paymentReq
                  ? 'Submit Algorand Payment Proof & Verify →'
                  : 'Initiate x402 Commercial Paid Verification →'
                : 'Run Read-Only Integrity Check →'}
            </button>
          </form>

          {/* FREE Verification Result Banner */}
          {freeResult && (
            <div className="flex flex-col gap-4 pt-4 border-t border-[#30353A]">
              {freeResult.result === 'AUTHENTIC' ? (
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
                <HashDisplay hash={freeResult.calculatedHash} label="Calculated Candidate SHA-256 Digest" />
                <HashDisplay hash={freeResult.registeredHash} label="Algorand Registered On-Chain SHA-256 Digest" />
              </div>
            </div>
          )}

          {/* X402 Paid Verification Report & HMAC Receipt */}
          {paidResult && paidResult.report && (
            <div className="flex flex-col gap-5 pt-4 border-t border-[#30353A]">
              <div
                className={`gf-panel p-6 border-l-4 ${
                  paidResult.report.result === 'AUTHENTIC'
                    ? 'border-l-[#49C995]'
                    : 'border-l-[#E96B7A]'
                } flex flex-col gap-3`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-6 h-6 text-[#49C995]" />
                    <span className="font-mono text-sm font-bold text-white uppercase">
                      x402 Commercial Paid Verification Report
                    </span>
                  </div>
                  <span className="font-mono text-xs px-2.5 py-0.5 rounded bg-[#49C995]/20 text-[#49C995] border border-[#49C995]/40">
                    HTTP 200 OK
                  </span>
                </div>

                <div className="flex items-center gap-3 mt-1">
                  {paidResult.report.result === 'AUTHENTIC' ? (
                    <CheckCircle2 className="w-6 h-6 text-[#49C995]" />
                  ) : (
                    <ShieldAlert className="w-6 h-6 text-[#E96B7A]" />
                  )}
                  <div>
                    <h3
                      className={`text-sm font-bold font-mono ${
                        paidResult.report.result === 'AUTHENTIC' ? 'text-[#49C995]' : 'text-[#E96B7A]'
                      }`}
                    >
                      {paidResult.report.result === 'AUTHENTIC'
                        ? '✓ AUTHENTIC INTEGRITY MATCH (COMMERCIAL VERIFIED)'
                        : '⚠ INTEGRITY MISMATCH / TAMPERED'}
                    </h3>
                    <p className="text-xs text-[#9CA1A5]">Report ID: {paidResult.report.reportId}</p>
                  </div>
                </div>
              </div>

              {/* Cryptographic HMAC Receipt Card */}
              <div className="p-5 rounded bg-[#181B1E] border border-[#30353A] flex flex-col gap-4 font-mono text-xs">
                <div className="flex items-center justify-between border-b border-[#30353A] pb-2">
                  <div className="flex items-center gap-2 text-white font-bold">
                    <Key className="w-4 h-4 text-[#49C995]" />
                    <span>Cryptographic HMAC-SHA256 Receipt</span>
                  </div>
                  <span className="text-[10px] text-[#49C995] bg-[#49C995]/10 px-2 py-0.5 rounded border border-[#49C995]/30">
                    Signature Verified
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-[11px]">
                  <div>
                    <span className="text-[#9CA1A5] block">Receipt ID</span>
                    <span className="text-white font-bold">{paidResult.receipt.receiptId}</span>
                  </div>
                  <div>
                    <span className="text-[#9CA1A5] block">Payment TxID</span>
                    <span className="text-[#49C995] truncate block">{paidResult.report.payment.paymentTxId}</span>
                  </div>
                  <div>
                    <span className="text-[#9CA1A5] block">Payer Address</span>
                    <span className="text-white truncate block">{paidResult.report.payment.payerAddress}</span>
                  </div>
                  <div>
                    <span className="text-[#9CA1A5] block">Amount Settled</span>
                    <span className="text-white font-bold">{Number(paidResult.report.payment.amountMicroAlgos) / 1e6} ALGO</span>
                  </div>
                </div>

                <div className="p-3 rounded bg-[#111315] border border-[#30353A] flex flex-col gap-1">
                  <span className="text-[10px] text-[#9CA1A5] uppercase">HMAC-SHA256 Cryptographic Signature</span>
                  <span className="text-[#49C995] font-mono text-[11px] break-all">{paidResult.receipt.signature}</span>
                </div>
              </div>

              <div className="p-4 rounded bg-[#111315] border border-[#30353A] flex flex-col gap-3">
                <HashDisplay hash={paidResult.report.calculatedHash} label="Candidate SHA-256 Digest" />
                <HashDisplay hash={paidResult.report.registeredHash} label="Algorand Registered Digest" />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
