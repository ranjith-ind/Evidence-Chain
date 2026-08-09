import React from 'react'
import { Link } from 'react-router-dom'
import { useCases } from '../hooks/useEvidenceChain'
import { StatusBadge } from '../components/common/StatusBadge'
import { FolderKanban, PlusCircle, ArrowRight } from 'lucide-react'

export const CasesListView: React.FC = () => {
  const { data: cases, isLoading, error } = useCases()

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass-panel p-6 rounded-2xl">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Cases Explorer</h1>
          <p className="text-xs text-gray-400 mt-1">Legal & forensic investigation case registry</p>
        </div>
        <Link
          to="/cases/new"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition-all shadow-md shadow-cyan-500/20"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Create New Case</span>
        </Link>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="glass-panel p-12 text-center text-xs text-gray-400">Loading cases from PostgreSQL...</div>
      ) : error ? (
        <div className="glass-panel p-12 text-center text-xs text-rose-400">
          Failed to load cases: {(error as any).message}
        </div>
      ) : !cases || cases.length === 0 ? (
        <div className="glass-panel p-12 text-center flex flex-col items-center gap-3 rounded-2xl">
          <FolderKanban className="w-12 h-12 text-gray-600" />
          <p className="text-base font-semibold text-gray-300">No Cases Found</p>
          <p className="text-xs text-gray-500 max-w-md">
            Create an investigation case to organize uploaded digital evidence records.
          </p>
          <Link
            to="/cases/new"
            className="mt-2 px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs"
          >
            Create Case
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {cases.map((c) => (
            <Link
              key={c.id}
              to={`/cases/${c.id}`}
              className="glass-card p-6 rounded-2xl flex flex-col justify-between gap-4 hover:border-cyan-500/40 transition-all group"
            >
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-cyan-400 bg-cyan-950/60 px-2.5 py-1 rounded border border-cyan-800/40">
                    {c.caseNumber}
                  </span>
                  <StatusBadge status={c.status} />
                </div>
                <h3 className="font-bold text-lg text-white group-hover:text-cyan-300 transition-colors">
                  {c.title}
                </h3>
                {c.description && <p className="text-xs text-gray-400 line-clamp-2">{c.description}</p>}
              </div>

              <div className="pt-4 border-t border-gray-800/80 flex items-center justify-between text-xs text-gray-400">
                <span className="font-mono">{c.evidence?.length ?? 0} Evidence Items</span>
                <span className="group-hover:text-cyan-400 flex items-center gap-1 font-semibold">
                  <span>View Details</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
