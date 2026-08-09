import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { useCases } from '../hooks/useEvidenceChain'
import { StatusBadge } from '../components/data-display/StatusBadge'
import { FolderKanban, Search, PlusCircle, ArrowRight } from 'lucide-react'

export const CasesListView: React.FC = () => {
  const { data: cases, isLoading, error } = useCases()
  const [searchTerm, setSearchTerm] = useState('')

  const filteredCases = cases
    ? cases.filter(
        (c) =>
          c.caseNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
          c.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (c.description && c.description.toLowerCase().includes(searchTerm.toLowerCase())),
      )
    : []

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto font-sans">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <FolderKanban className="w-5 h-5 text-sky-400" />
            <span>Investigation Cases Explorer</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">Registry of open and historical forensic investigation cases</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative w-64">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter by Case ID or title..."
              className="w-full bg-slate-900 border border-slate-800 rounded pl-8 pr-3 py-1.5 font-mono text-xs text-slate-200 focus:outline-none focus:border-sky-500/60"
            />
          </div>

          <Link
            to="/cases/new"
            className="px-3.5 py-1.5 rounded bg-sky-600 hover:bg-sky-500 text-white font-semibold text-xs transition-colors flex items-center gap-1.5 shadow-sm"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>New Case</span>
          </Link>
        </div>
      </div>

      {/* Investigation Table */}
      <div className="forensic-panel">
        <div className="forensic-panel-header">
          <span>Case Registry ({filteredCases.length} Records)</span>
        </div>

        {isLoading ? (
          <div className="p-8 text-center text-xs text-slate-400 font-mono">Loading cases from PostgreSQL...</div>
        ) : error ? (
          <div className="p-8 text-center text-xs text-rose-400 font-mono">
            Failed to query cases: {(error as any).message}
          </div>
        ) : filteredCases.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center gap-3">
            <FolderKanban className="w-8 h-8 text-slate-600" />
            <p className="text-xs text-slate-400">No matching investigation cases found.</p>
            <Link to="/cases/new" className="text-xs text-sky-400 hover:underline font-mono">
              + Create Case Record
            </Link>
          </div>
        ) : (
          <table className="forensic-table">
            <thead>
              <tr>
                <th>Case ID</th>
                <th>Title / Description</th>
                <th>Creator Identity</th>
                <th>Evidence Items</th>
                <th>Status</th>
                <th>Created Date</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredCases.map((c) => (
                <tr key={c.id}>
                  <td className="font-mono font-bold text-sky-400">{c.caseNumber}</td>
                  <td>
                    <div className="flex flex-col">
                      <span className="font-medium text-white">{c.title}</span>
                      {c.description && <span className="text-[11px] text-slate-400 truncate max-w-sm">{c.description}</span>}
                    </div>
                  </td>
                  <td className="font-mono text-slate-400 text-[11px]">DEV_INVESTIGATOR</td>
                  <td className="font-mono text-slate-300">{c.evidence?.length ?? 0} Assets</td>
                  <td>
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="font-mono text-[11px] text-slate-400">
                    {new Date(c.createdAt).toLocaleDateString()}
                  </td>
                  <td>
                    <Link
                      to={`/cases/${c.id}`}
                      className="text-xs text-sky-400 hover:underline font-mono inline-flex items-center gap-1"
                    >
                      <span>Inspect</span>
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
