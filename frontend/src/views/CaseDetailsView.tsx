import React from 'react'
import { useParams, Link } from 'react-router-dom'
import { useCaseDetails } from '../hooks/useEvidenceChain'
import { StatusBadge } from '../components/common/StatusBadge'
import { HashDisplay } from '../components/common/HashDisplay'
import { ArrowLeft, PlusCircle, FileText, ArrowRight } from 'lucide-react'

export const CaseDetailsView: React.FC = () => {
  const { caseId } = useParams<{ caseId: string }>()
  const { data: caseData, isLoading, error } = useCaseDetails(caseId || '')

  if (isLoading) {
    return <div className="max-w-7xl mx-auto px-4 py-12 text-center text-xs text-gray-400">Loading case details...</div>
  }

  if (error || !caseData) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 text-center flex flex-col items-center gap-4">
        <p className="text-base font-semibold text-rose-400">Case Not Found (HTTP 404)</p>
        <Link to="/cases" className="text-xs text-cyan-400 hover:underline">
          Return to Cases Explorer
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 flex flex-col gap-6">
      <Link to="/cases" className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-cyan-400">
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Cases</span>
      </Link>

      {/* Header Info */}
      <div className="glass-panel p-6 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm font-bold text-cyan-400 bg-cyan-950/80 px-3 py-1 rounded border border-cyan-800/40">
              {caseData.caseNumber}
            </span>
            <StatusBadge status={caseData.status} />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">{caseData.title}</h1>
          {caseData.description && <p className="text-xs text-gray-300 max-w-3xl leading-relaxed">{caseData.description}</p>}
        </div>

        <Link
          to={`/evidence/upload?caseId=${encodeURIComponent(caseData.caseNumber)}`}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shadow-md shadow-cyan-500/20"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Upload Evidence to Case</span>
        </Link>
      </div>

      {/* Assigned Evidence List */}
      <div className="glass-panel p-6 rounded-2xl flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Assigned Evidence Items</h2>
          <span className="text-xs font-mono text-cyan-400">{caseData.evidence?.length ?? 0} Total Items</span>
        </div>

        {!caseData.evidence || caseData.evidence.length === 0 ? (
          <div className="py-12 text-center flex flex-col items-center gap-3">
            <FileText className="w-10 h-10 text-gray-600" />
            <p className="text-sm font-semibold text-gray-300">No Evidence Items Uploaded Yet</p>
            <p className="text-xs text-gray-500 max-w-sm">
              Upload digital evidence files to generate SHA-256 digests and IPFS CIDs for this case.
            </p>
            <Link
              to={`/evidence/upload?caseId=${encodeURIComponent(caseData.caseNumber)}`}
              className="mt-2 px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs"
            >
              Upload First Evidence Item
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {caseData.evidence.map((ev) => (
              <Link
                key={ev.id}
                to={`/evidence/${ev.evidenceId}`}
                className="glass-card p-5 rounded-xl flex flex-col justify-between gap-4 hover:border-cyan-500/40 transition-all group"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-cyan-400 truncate max-w-[160px]">
                      {ev.evidenceId}
                    </span>
                    <StatusBadge status={ev.status} />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-white group-hover:text-cyan-300 transition-colors truncate">
                      {ev.fileName}
                    </h3>
                    <p className="text-[11px] text-gray-400 font-mono mt-0.5">
                      {(ev.fileSize / 1024).toFixed(1)} KB • {ev.mimeType}
                    </p>
                  </div>
                  <HashDisplay hash={ev.sha256Hash} label="SHA-256 Digest" truncateLength={8} />
                </div>

                <div className="pt-3 border-t border-gray-800 flex items-center justify-between text-xs text-cyan-400 font-semibold">
                  <span>View Showcase Details</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
