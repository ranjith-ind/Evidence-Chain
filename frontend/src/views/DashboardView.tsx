import React from 'react'
import { Link } from 'react-router-dom'
import { useDashboardStats, useCases } from '../hooks/useEvidenceChain'
import { StatusBadge } from '../components/common/StatusBadge'
import {
  FolderKanban,
  FileText,
  ShieldCheck,
  Clock,
  CheckCircle2,
  AlertTriangle,
  PlusCircle,
  Search,
  ArrowUpRight,
} from 'lucide-react'

export const DashboardView: React.FC = () => {
  const { data: stats, isLoading: statsLoading } = useDashboardStats()
  const { data: cases, isLoading: casesLoading } = useCases()

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 flex flex-col gap-8">
      {/* Top Welcome Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 glass-panel p-6 rounded-2xl border-cyan-500/20">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Forensic Investigation Dashboard</h1>
          <p className="text-xs text-gray-400 mt-1">Real-time status of legal cases, digital evidence, and on-chain verification</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/cases/new"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-surface-card hover:bg-surface-hover text-white border border-gray-700 text-xs font-semibold transition-all"
          >
            <PlusCircle className="w-4 h-4 text-cyan-400" />
            <span>New Case</span>
          </Link>
          <Link
            to="/evidence/upload"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold transition-all shadow-md shadow-cyan-500/20"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Upload Evidence</span>
          </Link>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        {/* Metric 1: Total Cases */}
        <div className="glass-card p-4 rounded-xl flex flex-col gap-2">
          <div className="flex items-center justify-between text-gray-400">
            <span className="text-xs font-medium uppercase tracking-wider">Total Cases</span>
            <FolderKanban className="w-4 h-4 text-cyan-400" />
          </div>
          <span className="text-2xl font-extrabold text-white">
            {statsLoading ? '...' : stats?.totalCases ?? 0}
          </span>
        </div>

        {/* Metric 2: Total Evidence */}
        <div className="glass-card p-4 rounded-xl flex flex-col gap-2">
          <div className="flex items-center justify-between text-gray-400">
            <span className="text-xs font-medium uppercase tracking-wider">Total Evidence</span>
            <FileText className="w-4 h-4 text-cyan-400" />
          </div>
          <span className="text-2xl font-extrabold text-white">
            {statsLoading ? '...' : stats?.totalEvidence ?? 0}
          </span>
        </div>

        {/* Metric 3: Registered Evidence */}
        <div className="glass-card p-4 rounded-xl flex flex-col gap-2">
          <div className="flex items-center justify-between text-gray-400">
            <span className="text-xs font-medium uppercase tracking-wider">Registered</span>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <span className="text-2xl font-extrabold text-emerald-400">
            {statsLoading ? '...' : stats?.registeredEvidence ?? 0}
          </span>
        </div>

        {/* Metric 4: Pending Prepared */}
        <div className="glass-card p-4 rounded-xl flex flex-col gap-2">
          <div className="flex items-center justify-between text-gray-400">
            <span className="text-xs font-medium uppercase tracking-wider">Pending</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <span className="text-2xl font-extrabold text-amber-400">
            {statsLoading ? '...' : stats?.preparedEvidence ?? 0}
          </span>
        </div>

        {/* Metric 5: Authentic Verifications */}
        <div className="glass-card p-4 rounded-xl flex flex-col gap-2">
          <div className="flex items-center justify-between text-gray-400">
            <span className="text-xs font-medium uppercase tracking-wider">Authentic</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <span className="text-2xl font-extrabold text-emerald-400">
            {statsLoading ? '...' : stats?.authenticVerifications ?? 0}
          </span>
        </div>

        {/* Metric 6: Tampered Attempts */}
        <div className="glass-card p-4 rounded-xl flex flex-col gap-2">
          <div className="flex items-center justify-between text-gray-400">
            <span className="text-xs font-medium uppercase tracking-wider">Tampered</span>
            <AlertTriangle className="w-4 h-4 text-rose-400" />
          </div>
          <span className="text-2xl font-extrabold text-rose-400">
            {statsLoading ? '...' : stats?.tamperedVerifications ?? 0}
          </span>
        </div>
      </div>

      {/* Main Grid: Active Cases & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Recent Investigation Cases (2 cols) */}
        <div className="lg:col-span-2 glass-panel p-6 rounded-2xl flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">Active Investigation Cases</h2>
            <Link to="/cases" className="text-xs font-semibold text-cyan-400 hover:underline flex items-center gap-1">
              <span>View All</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {casesLoading ? (
            <div className="py-8 text-center text-xs text-gray-400">Loading cases from PostgreSQL...</div>
          ) : !cases || cases.length === 0 ? (
            <div className="py-12 text-center flex flex-col items-center gap-3">
              <FolderKanban className="w-10 h-10 text-gray-600" />
              <p className="text-sm font-semibold text-gray-300">No Investigation Cases Found</p>
              <p className="text-xs text-gray-500 max-w-sm">
                Create your first case before uploading evidence to the Algorand blockchain.
              </p>
              <Link
                to="/cases/new"
                className="mt-2 px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs"
              >
                Create First Case
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {cases.slice(0, 5).map((c) => (
                <Link
                  key={c.id}
                  to={`/cases/${c.id}`}
                  className="glass-card p-4 rounded-xl flex items-center justify-between hover:border-cyan-500/40 transition-all group"
                >
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-cyan-400 bg-cyan-950/60 px-2 py-0.5 rounded border border-cyan-800/40">
                        {c.caseNumber}
                      </span>
                      <h3 className="font-semibold text-sm text-white group-hover:text-cyan-300 transition-colors">
                        {c.title}
                      </h3>
                    </div>
                    {c.description && <p className="text-xs text-gray-400 line-clamp-1">{c.description}</p>}
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-xs text-gray-400 font-mono">
                      {c.evidence?.length ?? 0} Evidence Items
                    </span>
                    <StatusBadge status={c.status} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Quick Verification & Navigation Panel */}
        <div className="glass-panel p-6 rounded-2xl flex flex-col gap-6">
          <h2 className="text-lg font-bold text-white">Forensic Operations</h2>

          <div className="flex flex-col gap-3">
            <Link
              to="/evidence/verify"
              className="glass-card p-4 rounded-xl border border-emerald-500/30 hover:border-emerald-500/60 transition-all flex items-center gap-3 group"
            >
              <div className="p-3 rounded-lg bg-emerald-500/10 text-emerald-400">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white group-hover:text-emerald-300">Verify Evidence</h4>
                <p className="text-xs text-gray-400">Check candidate file against Algorand on-chain hash</p>
              </div>
            </Link>

            <Link
              to="/evidence/explorer"
              className="glass-card p-4 rounded-xl border border-cyan-500/30 hover:border-cyan-500/60 transition-all flex items-center gap-3 group"
            >
              <div className="p-3 rounded-lg bg-cyan-500/10 text-cyan-400">
                <Search className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white group-hover:text-cyan-300">Search Explorer</h4>
                <p className="text-xs text-gray-400">Lookup evidence by SHA-256, IPFS CID, or ID</p>
              </div>
            </Link>
          </div>

          <div className="p-4 rounded-xl bg-surface-card border border-gray-800 flex flex-col gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-gray-300">
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
              <span>System Integrity Anchor</span>
            </div>
            <p className="text-[11px] text-gray-400 leading-relaxed">
              Algorand Smart Contract App ID <strong className="text-white font-mono">1027</strong> stores immutable evidence digests in LocalNet box storage.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
