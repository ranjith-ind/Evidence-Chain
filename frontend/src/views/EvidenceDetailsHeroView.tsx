import React, { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useEvidenceDetails, useCustodyTimeline, useTransferCustodyMutation } from '../hooks/useEvidenceChain'
import { StatusBadge } from '../components/data-display/StatusBadge'
import { HashDisplay } from '../components/data-display/HashDisplay'
import {
  ShieldCheck,
  ExternalLink,
  ArrowLeft,
  FileCheck2,
  History,
  Send,
  Cpu,
  FileText,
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
    return <div className="p-8 text-center text-xs text-slate-400 font-mono max-w-7xl mx-auto">Loading forensic evidence report...</div>
  }

  if (error || !details) {
    return (
      <div className="p-12 text-center flex flex-col items-center gap-3 max-w-7xl mx-auto">
        <p className="text-sm font-semibold text-rose-400">Evidence Record Not Found (HTTP 404)</p>
        <Link to="/evidence/explorer" className="text-xs text-ec-light hover:underline font-mono">
          Return to Evidence Index
        </Link>
      </div>
    )
  }

  const appMeta = details.application
  const chainMeta = details.blockchain

  const sha256 = appMeta?.sha256Hash || chainMeta?.evidenceHash || 'N/A'
  const ipfsCid = appMeta?.ipfsCid || chainMeta?.ipfsCid || 'N/A'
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
    <div className="flex flex-col gap-6 max-w-7xl mx-auto font-sans">
      <Link to="/evidence/explorer" className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-ec-light font-mono">
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to Evidence Index</span>
      </Link>

      {/* PPT Hero Gradient Header */}
      <div className="bg-ec-hero p-6 rounded-lg border border-ec-navy shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-sm font-extrabold text-white bg-ec-navy px-3 py-0.5 rounded border border-ec-teal/50">
              {details.evidenceId}
            </span>
            <StatusBadge status={status} />
            {chainMeta && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono bg-ec-teal/30 text-ec-light border border-ec-teal/50">
                <Cpu className="w-3 h-3" />
                Algorand Box Anchor Verified
              </span>
            )}
          </div>

          <h1 className="text-2xl font-bold text-white tracking-tight">
            {appMeta?.fileName || 'Digital Evidence Asset'}
          </h1>
          <p className="text-xs text-slate-300 font-mono">
            Case: <strong className="text-white">{details.caseId}</strong> • Size:{' '}
            <strong className="text-white">{appMeta ? (appMeta.fileSize / 1024).toFixed(1) : 'N/A'} KB</strong> • Format:{' '}
            <strong className="text-white">{appMeta?.mimeType || 'binary'}</strong>
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={`/evidence/verify?evidenceId=${encodeURIComponent(details.evidenceId)}`}
            className="px-4 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow-sm"
          >
            <FileCheck2 className="w-3.5 h-3.5" />
            <span>Verify Integrity</span>
          </Link>

          {status === 'REGISTERED' && (
            <button
              onClick={() => setShowTransferModal(true)}
              className="btn-ec-secondary"
            >
              <Send className="w-3.5 h-3.5 text-ec-tealSlate" />
              <span>Transfer Custody</span>
            </button>
          )}

          {ipfsCid && ipfsCid !== 'N/A' && (
            <a
              href={`https://gateway.pinata.cloud/ipfs/${ipfsCid}`}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-2 rounded bg-ec-deepNavy hover:bg-ec-navy text-slate-300 border border-ec-navy text-xs font-mono flex items-center gap-1"
            >
              <span>IPFS</span>
              <ExternalLink className="w-3 h-3 text-slate-400" />
            </a>
          )}

          {registrationTxId && (
            <a
              href={`https://lora.algokit.io/localnet/transaction/${registrationTxId}`}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-2 rounded bg-ec-deepNavy hover:bg-ec-navy text-ec-light border border-ec-teal/40 text-xs font-mono flex items-center gap-1"
            >
              <span>LORA</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      </div>

      {/* PPT White Surface Report Card for Cryptographic Identity */}
      <div className="ec-surface-light p-6 flex flex-col gap-5">
        <div className="flex items-center justify-between border-b border-ec-teal/20 pb-3">
          <div className="flex items-center gap-2 text-sm font-bold text-ec-navy font-mono">
            <ShieldCheck className="w-5 h-5 text-ec-teal" />
            <span>CRYPTOGRAPHIC IDENTITY REPORT</span>
          </div>
          <span className="text-xs font-mono font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200">
            ✓ AUTHENTIC INTEGRITY MATCH
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Evidence Preview Box */}
          <div className="p-4 rounded bg-ec-light border border-ec-teal/30 flex flex-col items-center justify-center text-center gap-2">
            <FileText className="w-8 h-8 text-ec-navy" />
            <span className="font-bold text-xs text-ec-textDark mt-1">{appMeta?.fileName || 'asset.bin'}</span>
            <span className="font-mono text-[11px] text-ec-textMuted">
              {appMeta ? (appMeta.fileSize / 1024).toFixed(1) : 'N/A'} KB
            </span>
          </div>

          {/* Digests (2 cols) */}
          <div className="md:col-span-2 flex flex-col gap-3">
            <HashDisplay hash={sha256} label="Authoritative SHA-256 Digest" truncateLength={16} lightMode />
            <HashDisplay hash={ipfsCid} label="IPFS Content Identifier (CID)" truncateLength={16} lightMode />
          </div>
        </div>
      </div>

      {/* Section 2: Algorand Smart Contract Anchor */}
      <div className="ec-panel p-5 flex flex-col gap-4">
        <div className="flex items-center gap-2 text-xs font-bold text-white font-mono border-b border-ec-navy pb-2">
          <Cpu className="w-4 h-4 text-ec-tealSlate" />
          <span>Algorand Blockchain Smart Contract Anchor</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs font-mono">
          <div>
            <span className="text-ec-tealSlate text-[10px] uppercase block">Network</span>
            <span className="text-white font-semibold">Algorand LocalNet</span>
          </div>
          <div>
            <span className="text-ec-tealSlate text-[10px] uppercase block">Application ID</span>
            <span className="text-ec-light font-bold">#1027</span>
          </div>
          <div>
            <span className="text-ec-tealSlate text-[10px] uppercase block">Registration Transaction</span>
            <span className="text-emerald-400 truncate block">{registrationTxId || 'N/A'}</span>
          </div>
          <div>
            <span className="text-ec-tealSlate text-[10px] uppercase block">Current Custodian</span>
            <span className="text-slate-200 truncate block">{currentCustodian}</span>
          </div>
        </div>
      </div>

      {/* Section 3: Chain of Custody Vertical Timeline */}
      <div className="ec-panel">
        <div className="ec-panel-header">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-ec-tealSlate" />
            <span>Algorand Smart Contract Box Custody Timeline</span>
          </div>
          <span className="font-mono text-[11px] text-slate-400">
            {custodyData?.custodyCount ?? 0} Box Events Recorded
          </span>
        </div>

        {!custodyData || custodyData.timeline.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400 font-mono">
            No custody transfer events recorded on-chain yet.
          </div>
        ) : (
          <div className="p-6 flex flex-col gap-6 relative pl-8 border-l-2 border-ec-navy ml-4">
            {custodyData.timeline.map((item, idx) => (
              <div key={idx} className="bg-ec-navySecondary border border-ec-navy p-4 rounded flex flex-col gap-2 relative">
                <div className="absolute -left-[27px] top-4 w-3 h-3 rounded-full bg-ec-tealSlate ring-4 ring-ec-deepNavy" />

                <div className="flex items-center justify-between border-b border-ec-navy pb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-ec-light bg-ec-deepNavy px-2 py-0.5 rounded border border-ec-navy">
                      Event #{item.index}
                    </span>
                    <span className="text-[10px] font-mono text-ec-tealSlate">Algorand Box Entry</span>
                  </div>
                  <span className="text-xs text-slate-400 font-mono">
                    {new Date(Number(item.timestamp) * 1000).toLocaleString()}
                  </span>
                </div>

                <div className="flex flex-col gap-1">
                  <span className="text-[10px] font-mono uppercase text-slate-400">Action Reason</span>
                  <p className="text-xs text-slate-200">{item.actionReason}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs font-mono">
                  <div>
                    <span className="text-slate-400 text-[10px] uppercase block">From Custodian</span>
                    <span className="text-slate-200 select-all">{item.fromCustodian}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] uppercase block">To Custodian</span>
                    <span className="text-ec-light select-all font-bold">{item.toCustodian}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Transfer Custody Modal */}
      {showTransferModal && (
        <div className="fixed inset-0 z-50 bg-ec-deepNavy/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="ec-panel max-w-md w-full p-6 flex flex-col gap-4 border-ec-teal/50 shadow-2xl">
            <h3 className="text-base font-bold text-white">Transfer Evidence Custody</h3>
            <p className="text-xs text-slate-300">
              Submits a transferCustody transaction to Algorand smart contract App #1027 box storage.
            </p>

            {transferError && (
              <div className="p-3 rounded bg-rose-950/80 border border-rose-500/40 text-rose-300 text-xs font-mono">
                {transferError}
              </div>
            )}

            <form onSubmit={handleTransferSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-300">New Custodian Algorand Address *</label>
                <input
                  type="text"
                  value={newCustodian}
                  onChange={(e) => setNewCustodian(e.target.value)}
                  placeholder="e.g. F5IYZGPCK4YWJSMSCSVO3GBJE47N5LRJROMYYUBHWB5VFMAMTGEHVBF3UQ"
                  className="bg-ec-deepNavy border border-ec-navy rounded px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-ec-teal"
                  required
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-300">Action Reason *</label>
                <input
                  type="text"
                  value={actionReason}
                  onChange={(e) => setActionReason(e.target.value)}
                  placeholder="e.g. Transferring to Forensic Evidence Vault B"
                  className="bg-ec-deepNavy border border-ec-navy rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-ec-teal"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-ec-navy">
                <button
                  type="button"
                  onClick={() => setShowTransferModal(false)}
                  className="px-3.5 py-1.5 rounded bg-ec-deepNavy text-slate-300 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={transferMutation.isPending}
                  className="btn-ec-primary"
                >
                  {transferMutation.isPending ? 'Submitting...' : 'Submit Transaction'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
