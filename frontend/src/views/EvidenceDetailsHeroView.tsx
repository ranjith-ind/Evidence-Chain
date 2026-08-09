import React, { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useEvidenceDetails, useCustodyTimeline, useTransferCustodyMutation } from '../hooks/useEvidenceChain'
import { StatusBadge } from '../components/common/StatusBadge'
import { HashDisplay } from '../components/common/HashDisplay'
import {
  ShieldCheck,
  ExternalLink,
  ArrowLeft,
  FileCheck,
  History,
  Send,
  Cpu,
  CheckCircle2,
} from 'lucide-react'

export const EvidenceDetailsHeroView: React.FC = () => {
  const { evidenceId } = useParams<{ evidenceId: string }>()
  const { data: details, isLoading, error } = useEvidenceDetails(evidenceId || '')
  const { data: custodyData } = useCustodyTimeline(evidenceId || '')
  const transferMutation = useTransferCustodyMutation()

  const [showTransferModal, setShowTransferModal] = useState(false)
  const [newCustodian, setNewCustodian] = useState('')
  const [actionReason, setActionReason] = useState('')
  const [transferError, setTransferError] = useState<string | null>(null)

  if (isLoading) {
    return <div className="max-w-7xl mx-auto px-4 py-12 text-center text-xs text-gray-400">Loading evidence details...</div>
  }

  if (error || !details) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 text-center flex flex-col items-center gap-4">
        <p className="text-base font-semibold text-rose-400">Evidence Record Not Found (HTTP 404)</p>
        <Link to="/evidence/explorer" className="text-xs text-cyan-400 hover:underline">
          Return to Evidence Explorer
        </Link>
      </div>
    )
  }

  const appMeta = details.application
  const chainMeta = details.blockchain

  const sha256 = appMeta?.sha256Hash || chainMeta?.evidenceHash || 'N/A'
  const ipfsCid = appMeta?.ipfsCid || chainMeta?.ipfsCid || 'N/A'
  const uploader = chainMeta?.uploader || appMeta?.uploaderAddress || 'N/A'
  const currentCustodian = chainMeta?.currentCustodian || appMeta?.uploaderAddress || 'N/A'
  const status = appMeta?.status || (chainMeta?.status === 'REGISTERED' ? 'REGISTERED' : 'PREPARED')
  const registrationTxId = appMeta?.registrationTxId

  const handleTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setTransferError(null)

    if (!newCustodian.trim() || !actionReason.trim()) {
      setTransferError('Custodian address and reason are required.')
      return
    }

    try {
      await transferMutation.mutateAsync({
        evidenceId: evidenceId!,
        newCustodian: newCustodian.trim(),
        actionReason: actionReason.trim(),
      })
      setShowTransferModal(false)
      setNewCustodian('')
      setActionReason('')
    } catch (err: any) {
      setTransferError(err.response?.data?.error || err.message || 'Transfer failed.')
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 flex flex-col gap-8">
      <Link to="/cases" className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-cyan-400">
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Cases</span>
      </Link>

      {/* Hero Banner Header */}
      <div className="glass-panel p-8 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-6 border-cyan-500/30">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-sm font-extrabold text-cyan-400 bg-cyan-950/80 px-3 py-1 rounded border border-cyan-800/40">
              {details.evidenceId}
            </span>
            <StatusBadge status={status} />
            {chainMeta && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-mono bg-purple-500/10 text-purple-300 border border-purple-500/30">
                <Cpu className="w-3 h-3 text-purple-400" />
                Algorand Box Anchor Verified
              </span>
            )}
          </div>

          <h1 className="text-3xl font-extrabold text-white tracking-tight">
            {appMeta?.fileName || 'Digital Evidence Asset'}
          </h1>
          <p className="text-xs text-gray-400 font-mono">
            Case: <strong className="text-gray-200">{details.caseId}</strong> • Size:{' '}
            <strong className="text-gray-200">{appMeta ? (appMeta.fileSize / 1024).toFixed(1) : 'N/A'} KB</strong> • Type:{' '}
            <strong className="text-gray-200">{appMeta?.mimeType || 'binary'}</strong>
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to={`/evidence/verify?evidenceId=${encodeURIComponent(details.evidenceId)}`}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-md shadow-emerald-500/20"
          >
            <FileCheck className="w-4 h-4" />
            <span>Verify Evidence</span>
          </Link>

          {status === 'REGISTERED' && (
            <button
              onClick={() => setShowTransferModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-card hover:bg-surface-hover text-white border border-gray-700 font-semibold text-xs transition-all"
            >
              <Send className="w-4 h-4 text-cyan-400" />
              <span>Transfer Custody</span>
            </button>
          )}

          {ipfsCid && ipfsCid !== 'N/A' && (
            <a
              href={`https://gateway.pinata.cloud/ipfs/${ipfsCid}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-surface-card hover:bg-surface-hover text-gray-300 border border-gray-800 text-xs font-mono"
            >
              <span>IPFS</span>
              <ExternalLink className="w-3.5 h-3.5 text-gray-400" />
            </a>
          )}

          {registrationTxId && (
            <a
              href={`https://lora.algokit.io/localnet/transaction/${registrationTxId}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-surface-card hover:bg-surface-hover text-cyan-400 border border-cyan-800/40 text-xs font-mono"
            >
              <span>LORA</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>

      {/* Main Grid: Cryptographic Digests & Blockchain Anchor */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Panel 1: Cryptographic Hashes */}
        <div className="glass-panel p-6 rounded-2xl flex flex-col gap-5">
          <div className="flex items-center gap-2 text-sm font-bold text-white border-b border-gray-800 pb-3">
            <ShieldCheck className="w-4 h-4 text-cyan-400" />
            <span>Cryptographic Integrity Digests</span>
          </div>

          <HashDisplay hash={sha256} label="Authoritative SHA-256 Digest" truncateLength={16} />
          <HashDisplay hash={ipfsCid} label="IPFS Content Identifier (CID)" truncateLength={16} />

          <div className="p-4 rounded-xl bg-surface-card border border-gray-800 flex flex-col gap-2 text-xs">
            <div className="flex justify-between">
              <span className="text-gray-400">Database Status:</span>
              <span className="font-semibold text-white">{status}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Created Timestamp:</span>
              <span className="font-mono text-gray-300">
                {appMeta ? new Date(appMeta.createdAt).toLocaleString() : 'N/A'}
              </span>
            </div>
          </div>
        </div>

        {/* Panel 2: Algorand Smart Contract Registration Anchor */}
        <div className="glass-panel p-6 rounded-2xl flex flex-col gap-5">
          <div className="flex items-center gap-2 text-sm font-bold text-white border-b border-gray-800 pb-3">
            <Cpu className="w-4 h-4 text-purple-400" />
            <span>Algorand Smart Contract Anchor</span>
          </div>

          <div className="flex flex-col gap-3 font-mono text-xs">
            <div>
              <span className="text-gray-400 block text-[10px] uppercase">Algorand Application ID</span>
              <span className="text-white font-bold text-sm">1027</span>
            </div>

            <div>
              <span className="text-gray-400 block text-[10px] uppercase">Registration Transaction ID</span>
              <span className="text-cyan-400 break-all select-all">{registrationTxId || 'Not Registered On-Chain'}</span>
            </div>

            <HashDisplay hash={uploader} label="Original Uploader Address" truncateLength={12} />
            <HashDisplay hash={currentCustodian} label="Current Custodian Address" truncateLength={12} />
          </div>
        </div>
      </div>

      {/* Verification History & Chain of Custody */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: On-Chain Custody Timeline */}
        <div className="glass-panel p-6 rounded-2xl flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-gray-800 pb-3">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <History className="w-4 h-4 text-cyan-400" />
              <span>Algorand Box Custody History</span>
            </div>
            <span className="text-xs font-mono text-gray-400">
              {custodyData?.custodyCount ?? 0} Events Recorded
            </span>
          </div>

          {!custodyData || custodyData.timeline.length === 0 ? (
            <div className="py-8 text-center text-xs text-gray-400">
              No custody transitions recorded on-chain yet.
            </div>
          ) : (
            <div className="flex flex-col gap-4 relative pl-4 border-l border-gray-800">
              {custodyData.timeline.map((item, idx) => (
                <div key={idx} className="relative flex flex-col gap-1">
                  <div className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-cyan-400 ring-4 ring-slate-900" />
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-cyan-400">Event #{item.index}</span>
                    <span className="text-[10px] text-gray-400 font-mono">
                      {new Date(Number(item.timestamp) * 1000).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-xs text-white font-medium">{item.actionReason}</p>
                  <div className="text-[11px] text-gray-400 font-mono">
                    To Custodian: <span className="text-gray-300">{item.toCustodian.slice(0, 10)}...</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Verification History Logs */}
        <div className="glass-panel p-6 rounded-2xl flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-gray-800 pb-3">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Verification Attempt Log</span>
            </div>
            <span className="text-xs font-mono text-gray-400">
              {appMeta?.verifications?.length ?? 0} Attempts
            </span>
          </div>

          {!appMeta?.verifications || appMeta.verifications.length === 0 ? (
            <div className="py-8 text-center text-xs text-gray-400">
              No verification attempts logged for this evidence yet.
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {appMeta.verifications.map((v) => (
                <div key={v.id} className="glass-card p-3 rounded-xl flex items-center justify-between text-xs">
                  <div className="flex flex-col gap-0.5">
                    <StatusBadge status={v.result} />
                    <span className="font-mono text-[10px] text-gray-400 mt-1">
                      Verified at: {new Date(v.verifiedAt).toLocaleString()}
                    </span>
                  </div>
                  <div className="text-right font-mono text-[10px] text-gray-400">
                    Calculated: <span className="text-cyan-300">{v.calculatedHash.slice(0, 8)}...</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Transfer Custody Modal */}
      {showTransferModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-panel p-6 rounded-2xl max-w-md w-full flex flex-col gap-4 border-cyan-500/40">
            <h3 className="text-lg font-bold text-white">Transfer Evidence Custody</h3>
            <p className="text-xs text-gray-400">
              Submits a transferCustody transaction to Algorand smart contract App #1027 box storage.
            </p>

            {transferError && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
                {transferError}
              </div>
            )}

            <form onSubmit={handleTransferSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-300">New Custodian Algorand Address *</label>
                <input
                  type="text"
                  value={newCustodian}
                  onChange={(e) => setNewCustodian(e.target.value)}
                  placeholder="e.g. F5IYZGPCK4YWJSMSCSVO3GBJE47N5LRJROMYYUBHWB5VFMAMTGEHVBF3UQ"
                  className="bg-surface-card border border-gray-800 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-cyan-500"
                  required
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-300">Action Reason *</label>
                <input
                  type="text"
                  value={actionReason}
                  onChange={(e) => setActionReason(e.target.value)}
                  placeholder="e.g. Transferring to District Forensic Vault B"
                  className="bg-surface-card border border-gray-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-gray-800">
                <button
                  type="button"
                  onClick={() => setShowTransferModal(false)}
                  className="px-4 py-2 rounded-lg bg-gray-800 text-gray-300 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={transferMutation.isPending}
                  className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs"
                >
                  {transferMutation.isPending ? 'Transferring...' : 'Submit Transaction'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
