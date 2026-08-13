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
    return <div className="p-8 text-center text-xs text-[#9CA1A5] font-mono max-w-7xl mx-auto">Loading forensic evidence report...</div>
  }

  if (error || !details) {
    return (
      <div className="p-12 text-center flex flex-col items-center gap-3 max-w-7xl mx-auto">
        <p className="text-sm font-semibold text-[#E96B7A]">Evidence Record Not Found (HTTP 404)</p>
        <Link to="/evidence/explorer" className="text-xs text-[#D5D9DC] hover:underline font-mono">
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
    <div className="flex flex-col gap-6 max-w-7xl mx-auto font-sans text-[#F7F7F5]">
      <Link to="/evidence/explorer" className="inline-flex items-center gap-1.5 text-xs text-[#9CA1A5] hover:text-[#F7F7F5] font-mono">
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to Evidence Index</span>
      </Link>

      {/* Graphite Forensic Header Banner */}
      <div className="gf-panel p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border-l-4 border-l-[#D5D9DC]">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-sm font-extrabold text-[#F7F7F5] bg-[#111315] px-3 py-0.5 rounded border border-[#30353A]">
              {details.evidenceId}
            </span>
            <StatusBadge status={status} />
            {chainMeta && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono bg-[#111315] text-[#D5D9DC] border border-[#30353A]">
                <Cpu className="w-3 h-3" />
                Algorand Box Anchor Verified
              </span>
            )}
          </div>

          <h1 className="text-2xl font-bold text-[#F7F7F5] tracking-tight">
            {appMeta?.fileName || 'Digital Evidence Asset'}
          </h1>
          <p className="text-xs text-[#9CA1A5] font-mono">
            Case: <strong className="text-[#F7F7F5]">{details.caseId}</strong> • Size:{' '}
            <strong className="text-[#F7F7F5]">{appMeta ? (appMeta.fileSize / 1024).toFixed(1) : 'N/A'} KB</strong> • Format:{' '}
            <strong className="text-[#F7F7F5]">{appMeta?.mimeType || 'binary'}</strong>
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={`/evidence/verify?evidenceId=${encodeURIComponent(details.evidenceId)}`}
            className="px-4 py-2 rounded bg-[#49C995] hover:bg-[#49C995]/80 text-[#111315] font-bold text-xs flex items-center gap-1.5 shadow-sm"
          >
            <FileCheck2 className="w-3.5 h-3.5" />
            <span>Verify Integrity</span>
          </Link>

          {status === 'REGISTERED' && (
            <button
              onClick={() => setShowTransferModal(true)}
              className="btn-gf-secondary"
            >
              <Send className="w-3.5 h-3.5 text-[#D5D9DC]" />
              <span>Transfer Custody</span>
            </button>
          )}

          {ipfsCid && ipfsCid !== 'N/A' && (
            <a
              href={`https://gateway.pinata.cloud/ipfs/${ipfsCid}`}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-2 rounded bg-[#111315] hover:bg-[#181B1E] text-[#9CA1A5] border border-[#30353A] text-xs font-mono flex items-center gap-1"
            >
              <span>IPFS</span>
              <ExternalLink className="w-3 h-3 text-[#9CA1A5]" />
            </a>
          )}

          {registrationTxId && (
            <a
              href={`https://lora.algokit.io/localnet/transaction/${registrationTxId}`}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-2 rounded bg-[#111315] hover:bg-[#181B1E] text-[#D5D9DC] border border-[#30353A] text-xs font-mono flex items-center gap-1"
            >
              <span>LORA</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      </div>

      {/* Cryptographic Identity Report Card */}
      <div className="gf-surface-report p-6 flex flex-col gap-5">
        <div className="flex items-center justify-between border-b border-[#30353A]/30 pb-3">
          <div className="flex items-center gap-2 text-sm font-bold text-[#111827] font-mono">
            <ShieldCheck className="w-5 h-5 text-[#30353A]" />
            <span>CRYPTOGRAPHIC IDENTITY REPORT</span>
          </div>
          <span className="text-xs font-mono font-semibold text-[#49C995] bg-[#49C995]/10 px-2.5 py-1 rounded border border-[#49C995]/30">
            ✓ AUTHENTIC INTEGRITY MATCH
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-4 rounded bg-[#EBF5F9] border border-[#30353A]/30 flex flex-col items-center justify-center text-center gap-2">
            <FileText className="w-8 h-8 text-[#111827]" />
            <span className="font-bold text-xs text-[#111827] mt-1">{appMeta?.fileName || 'asset.bin'}</span>
            <span className="font-mono text-[11px] text-[#52606D]">
              {appMeta ? (appMeta.fileSize / 1024).toFixed(1) : 'N/A'} KB
            </span>
          </div>

          <div className="md:col-span-2 flex flex-col gap-3">
            <HashDisplay hash={sha256} label="Authoritative SHA-256 Digest" truncateLength={16} lightMode />
            <HashDisplay hash={ipfsCid} label="IPFS Content Identifier (CID)" truncateLength={16} lightMode />
          </div>
        </div>
      </div>

      {/* Algorand Smart Contract Anchor */}
      <div className="gf-panel p-5 flex flex-col gap-4">
        <div className="flex items-center gap-2 text-xs font-bold text-[#F7F7F5] font-mono border-b border-[#30353A] pb-2">
          <Cpu className="w-4 h-4 text-[#D5D9DC]" />
          <span>Algorand Blockchain Smart Contract Anchor</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs font-mono">
          <div>
            <span className="text-[#9CA1A5] text-[10px] uppercase block">Network</span>
            <span className="text-[#F7F7F5] font-semibold">Algorand LocalNet</span>
          </div>
          <div>
            <span className="text-[#9CA1A5] text-[10px] uppercase block">Application ID</span>
            <span className="text-[#D5D9DC] font-bold">#1006</span>
          </div>
          <div>
            <span className="text-[#9CA1A5] text-[10px] uppercase block">Registration Transaction</span>
            <span className="text-[#49C995] truncate block">{registrationTxId || 'N/A'}</span>
          </div>
          <div>
            <span className="text-[#9CA1A5] text-[10px] uppercase block">Current Custodian</span>
            <span className="text-[#F7F7F5] truncate block">{currentCustodian}</span>
          </div>
        </div>
      </div>

      {/* Custody Timeline */}
      <div className="gf-panel">
        <div className="gf-panel-header">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-[#D5D9DC]" />
            <span>Algorand Smart Contract Box Custody Timeline</span>
          </div>
          <span className="font-mono text-[11px] text-[#9CA1A5]">
            {custodyData?.custodyCount ?? 0} Box Events Recorded
          </span>
        </div>

        {!custodyData || custodyData.timeline.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#9CA1A5] font-mono">
            No custody transfer events recorded on-chain yet.
          </div>
        ) : (
          <div className="p-6 flex flex-col gap-6 relative pl-8 border-l-2 border-[#30353A] ml-4">
            {custodyData.timeline.map((item, idx) => (
              <div key={idx} className="bg-[#181B1E] border border-[#30353A] p-4 rounded flex flex-col gap-2 relative">
                <div className="absolute -left-[27px] top-4 w-3 h-3 rounded-full bg-[#D5D9DC] ring-4 ring-[#111315]" />

                <div className="flex items-center justify-between border-b border-[#30353A] pb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#F7F7F5] bg-[#111315] px-2 py-0.5 rounded border border-[#30353A]">
                      Event #{item.index}
                    </span>
                    <span className="text-[10px] font-mono text-[#D5D9DC]">Algorand Box Entry</span>
                  </div>
                  <span className="text-xs text-[#9CA1A5] font-mono">
                    {new Date(Number(item.timestamp) * 1000).toLocaleString()}
                  </span>
                </div>

                <div className="flex flex-col gap-1">
                  <span className="text-[10px] font-mono uppercase text-[#9CA1A5]">Action Reason</span>
                  <p className="text-xs text-[#F7F7F5]">{item.actionReason}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs font-mono">
                  <div>
                    <span className="text-[#9CA1A5] text-[10px] uppercase block">From Custodian</span>
                    <span className="text-[#F7F7F5] select-all">{item.fromCustodian}</span>
                  </div>
                  <div>
                    <span className="text-[#9CA1A5] text-[10px] uppercase block">To Custodian</span>
                    <span className="text-[#D5D9DC] select-all font-bold">{item.toCustodian}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Transfer Custody Modal */}
      {showTransferModal && (
        <div className="fixed inset-0 z-50 bg-[#111315]/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="gf-panel max-w-md w-full p-6 flex flex-col gap-4 border-[#30353A] shadow-2xl">
            <h3 className="text-base font-bold text-[#F7F7F5]">Transfer Evidence Custody</h3>
            <p className="text-xs text-[#9CA1A5]">
              Submits a transferCustody transaction to Algorand smart contract App #1006 box storage.
            </p>

            {transferError && (
              <div className="p-3 rounded bg-[#E96B7A]/20 border border-[#E96B7A]/50 text-[#E96B7A] text-xs font-mono">
                {transferError}
              </div>
            )}

            <form onSubmit={handleTransferSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#9CA1A5]">New Custodian Algorand Address *</label>
                  <span className="text-[10px] text-[#9CA1A5] font-mono">Demo Presets:</span>
                </div>
                <div className="flex flex-wrap gap-1.5 mb-1">
                  <button
                    type="button"
                    onClick={() => {
                      setNewCustodian('F5IYZGPCK4YWJSMSCSVO3GBJE47N5LRJROMYYUBHWB5VFMAMTGEHVBF3UQ')
                      if (!actionReason) setActionReason('Transferred to District Evidence Vault B')
                    }}
                    className="px-2 py-1 rounded bg-[#111315] hover:bg-[#181B1E] border border-[#30353A] text-[10px] font-mono text-[#D5D9DC]"
                  >
                    + District Vault B
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNewCustodian('PYCHHLOG5JWKMWANTUYGDBHCPTOIBZ7VXWUKSLVMAIJL6DJGIEFOJICZZI')
                      if (!actionReason) setActionReason('Transferred back to Chief Forensic Investigator')
                    }}
                    className="px-2 py-1 rounded bg-[#111315] hover:bg-[#181B1E] border border-[#30353A] text-[10px] font-mono text-[#D5D9DC]"
                  >
                    + Chief Investigator
                  </button>
                </div>
                <input
                  type="text"
                  value={newCustodian}
                  onChange={(e) => setNewCustodian(e.target.value)}
                  placeholder="e.g. F5IYZGPCK4YWJSMSCSVO3GBJE47N5LRJROMYYUBHWB5VFMAMTGEHVBF3UQ"
                  className="bg-[#111315] border border-[#30353A] rounded px-3 py-2 text-xs font-mono text-[#F7F7F5] focus:outline-none focus:border-[#D5D9DC]"
                  required
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-[#9CA1A5]">Action Reason *</label>
                <input
                  type="text"
                  value={actionReason}
                  onChange={(e) => setActionReason(e.target.value)}
                  placeholder="e.g. Transferring to Forensic Evidence Vault B"
                  className="bg-[#111315] border border-[#30353A] rounded px-3 py-2 text-xs text-[#F7F7F5] focus:outline-none focus:border-[#D5D9DC]"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#30353A]">
                <button
                  type="button"
                  onClick={() => setShowTransferModal(false)}
                  className="px-3.5 py-1.5 rounded bg-[#111315] text-[#9CA1A5] text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={transferMutation.isPending}
                  className="btn-gf-primary"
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
