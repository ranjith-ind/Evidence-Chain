import React from 'react'
import { useParams, Link } from 'react-router-dom'
import { useCaseDetails } from '../hooks/useEvidenceChain'
import { StatusBadge } from '../components/data-display/StatusBadge'
import { HashDisplay } from '../components/data-display/HashDisplay'
import { ArrowLeft, PlusCircle, FileSearch, ArrowRight } from 'lucide-react'

export const CaseDetailsView: React.FC = () => {
  const { caseId } = useParams<{ caseId: string }>()
  const { data: caseData, isLoading, error } = useCaseDetails(caseId || '')

  if (isLoading) {
    return <div className="p-8 text-center text-xs text-slate-400 font-mono max-w-7xl mx-auto">Loading case record...</div>
  }

  if (error || !caseData) {
    return (
      <div className="p-12 text-center flex flex-col items-center gap-3 max-w-7xl mx-auto">
        <p className="text-sm font-semibold text-rose-400">Case Record Not Found (HTTP 404)</p>
        <Link to="/cases" className="text-xs text-sky-400 hover:underline font-mono">
          Return to Cases Registry
        </Link>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto font-sans">
      <Link to="/cases" className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-sky-400 font-mono">
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to Cases Registry</span>
      </Link>

      {/* Case Header */}
      <div className="forensic-panel p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-l-4 border-l-sky-500">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm font-bold text-sky-400 bg-sky-950 px-2.5 py-0.5 rounded border border-sky-800/40">
              {caseData.caseNumber}
            </span>
            <StatusBadge status={caseData.status} />
          </div>
          <h1 className="text-xl font-bold text-white tracking-tight">{caseData.title}</h1>
        </div>

        <Link
          to={`/evidence/upload?caseId=${encodeURIComponent(caseData.caseNumber)}`}
          className="px-4 py-2 rounded bg-sky-600 hover:bg-sky-500 text-white font-semibold text-xs transition-colors flex items-center gap-1.5 shadow-sm"
        >
          <PlusCircle className="w-3.5 h-3.5" />
          <span>Upload Evidence Asset</span>
        </Link>
      </div>

      {/* Case Metadata Summary Panel */}
      <div className="forensic-panel p-5 grid grid-cols-1 md:grid-cols-4 gap-6 text-xs border-slate-800">
        <div className="md:col-span-2 flex flex-col gap-1">
          <span className="text-[10px] font-mono uppercase text-slate-400">Case Description</span>
          <p className="text-slate-300 leading-relaxed">
            {caseData.description || 'No detailed background notes provided.'}
          </p>
        </div>

        <div className="flex flex-col gap-1 font-mono">
          <span className="text-[10px] uppercase text-slate-400">Creator Identity</span>
          <span className="text-slate-200">DEV_INVESTIGATOR</span>
          <span className="text-[10px] text-slate-500">PostgreSQL ID: {caseData.createdBy.slice(0, 8)}...</span>
        </div>

        <div className="flex flex-col gap-1 font-mono">
          <span className="text-[10px] uppercase text-slate-400">Opened Date</span>
          <span className="text-slate-200">{new Date(caseData.createdAt).toLocaleString()}</span>
          <span className="text-emerald-400 font-semibold mt-1">
            {caseData.evidence?.length ?? 0} Evidence Assets
          </span>
        </div>
      </div>

      {/* Assigned Evidence Table */}
      <div className="forensic-panel">
        <div className="forensic-panel-header">
          <div className="flex items-center gap-2">
            <FileSearch className="w-4 h-4 text-sky-400" />
            <span>Ingested Evidence Assets ({caseData.evidence?.length ?? 0})</span>
          </div>
          <Link
            to={`/evidence/upload?caseId=${encodeURIComponent(caseData.caseNumber)}`}
            className="text-sky-400 hover:underline text-[11px]"
          >
            + Intake Asset
          </Link>
        </div>

        {!caseData.evidence || caseData.evidence.length === 0 ? (
          <div className="p-8 text-center flex flex-col items-center gap-2">
            <p className="text-xs text-slate-400">No evidence files uploaded for this case yet.</p>
            <Link
              to={`/evidence/upload?caseId=${encodeURIComponent(caseData.caseNumber)}`}
              className="text-xs text-sky-400 hover:underline font-mono"
            >
              Start Evidence Intake Wizard
            </Link>
          </div>
        ) : (
          <table className="forensic-table">
            <thead>
              <tr>
                <th>Evidence ID</th>
                <th>File Name</th>
                <th>Format / Size</th>
                <th>SHA-256 Digest</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {caseData.evidence.map((ev) => (
                <tr key={ev.id}>
                  <td className="font-mono font-bold text-sky-400">{ev.evidenceId}</td>
                  <td className="font-medium text-white">{ev.fileName}</td>
                  <td className="font-mono text-slate-400 text-[11px]">
                    {ev.mimeType} • {(ev.fileSize / 1024).toFixed(1)} KB
                  </td>
                  <td>
                    <HashDisplay hash={ev.sha256Hash} truncateLength={6} />
                  </td>
                  <td>
                    <StatusBadge status={ev.status} />
                  </td>
                  <td>
                    <Link
                      to={`/evidence/${ev.evidenceId}`}
                      className="text-xs text-sky-400 hover:underline font-mono inline-flex items-center gap-1"
                    >
                      <span>Showcase</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
