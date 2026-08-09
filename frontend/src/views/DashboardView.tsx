import React from 'react'
import { Link } from 'react-router-dom'
import { useDashboardStats, useCases } from '../hooks/useEvidenceChain'
import { EvidenceWorkflow } from '../components/visualization/EvidenceWorkflow'
import { StatusBadge } from '../components/data-display/StatusBadge'
import { HashDisplay } from '../components/data-display/HashDisplay'
import {
  FileSearch,
  FileCheck2,
  FolderKanban,
  ArrowRight,
  ShieldCheck,
  Activity,
  PlusCircle,
} from 'lucide-react'

export const DashboardView: React.FC = () => {
  const { data: stats, isLoading: statsLoading } = useDashboardStats()
  const { data: cases, isLoading: casesLoading } = useCases()

  const allEvidence = cases ? cases.flatMap((c) => (c.evidence || []).map((e) => ({ ...e, caseNumber: c.caseNumber }))) : []

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto font-sans text-[#F7F7F5]">
      {/* Hero Header Area */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#30353A] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-[#F7F7F5] tracking-tight font-mono">EVIDENCECHAIN</h1>
            <span className="text-xs font-semibold text-[#D5D9DC]">Evidence Integrity Command Center</span>
          </div>
          <p className="text-xs text-[#9CA1A5] mt-1 font-sans">
            Cryptographic evidence protection • IPFS • Algorand App #1027 • x402
          </p>
        </div>

        {/* Right Side Action Cluster */}
        <div className="flex items-center gap-2">
          <Link to="/evidence/upload" className="btn-gf-primary text-xs">
            <PlusCircle className="w-3.5 h-3.5" />
            <span>+ Add Evidence</span>
          </Link>
          <Link to="/evidence/verify" className="btn-gf-secondary text-xs">
            <FileCheck2 className="w-3.5 h-3.5 text-[#49C995]" />
            <span>Verify</span>
          </Link>
          <Link to="/evidence/explorer" className="btn-gf-secondary text-xs">
            <FileSearch className="w-3.5 h-3.5 text-[#D5D9DC]" />
            <span>Search</span>
          </Link>
        </div>
      </div>

      {/* Primary Visual: EVIDENCE LIFECYCLE 8-Stage Animated Workflow */}
      <EvidenceWorkflow autoPlay />

      {/* Compact Typography-Based Integrity Summary Bar */}
      <div className="gf-panel p-4 flex flex-wrap items-center justify-around gap-6 border-l-4 border-l-[#D5D9DC]">
        <div className="flex flex-col items-center">
          <span className="text-2xl font-bold font-mono text-[#F7F7F5]">
            {statsLoading ? '...' : stats?.registeredEvidence ?? 0}
          </span>
          <span className="text-[10px] font-mono uppercase text-[#9CA1A5] tracking-wider">Anchored</span>
        </div>

        <div className="h-8 w-px bg-[#30353A]" />

        <div className="flex flex-col items-center">
          <span className="text-2xl font-bold font-mono text-[#49C995]">
            {statsLoading ? '...' : stats?.authenticVerifications ?? 0}
          </span>
          <span className="text-[10px] font-mono uppercase text-[#49C995] tracking-wider">Verified</span>
        </div>

        <div className="h-8 w-px bg-[#30353A]" />

        <div className="flex flex-col items-center">
          <span className="text-2xl font-bold font-mono text-[#E4B94E]">
            {statsLoading ? '...' : stats?.preparedEvidence ?? 0}
          </span>
          <span className="text-[10px] font-mono uppercase text-[#E4B94E] tracking-wider">Pending</span>
        </div>

        <div className="h-8 w-px bg-[#30353A]" />

        <div className="flex flex-col items-center">
          <span className="text-2xl font-bold font-mono text-[#E96B7A]">
            {statsLoading ? '...' : stats?.tamperedVerifications ?? 0}
          </span>
          <span className="text-[10px] font-mono uppercase text-[#E96B7A] tracking-wider">Tampered</span>
        </div>
      </div>

      {/* Protected Digital Evidence Objects Cards Grid */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold text-[#F7F7F5] uppercase tracking-wider font-mono flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#D5D9DC]" />
            <span>Protected Digital Evidence Objects</span>
          </h2>
          <Link to="/evidence/explorer" className="text-xs text-[#D5D9DC] hover:underline font-mono">
            View All Index →
          </Link>
        </div>

        {allEvidence.length === 0 ? (
          <div className="gf-panel p-8 text-center text-xs text-[#9CA1A5] font-mono">
            No evidence records ingested yet. Click + Add Evidence to start.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {allEvidence.slice(0, 3).map((ev) => (
              <div
                key={ev.id}
                style={{ background: 'rgba(24,27,30,0.60)', backdropFilter: 'blur(10px)' }}
                className="border border-[#30353A] p-4 rounded-lg flex flex-col justify-between gap-3 hover:border-[#D5D9DC] transition-all shadow-md group"
              >
                <div className="flex items-start justify-between">
                  <div className="flex flex-col">
                    <span className="font-mono text-xs font-bold text-[#D5D9DC] group-hover:text-white">
                      {ev.evidenceId}
                    </span>
                    <span className="text-xs font-medium text-[#F7F7F5] truncate max-w-[180px]">{ev.fileName}</span>
                  </div>
                  <StatusBadge status={ev.status} />
                </div>

                <HashDisplay hash={ev.sha256Hash} label="SHA-256 Digest" truncateLength={8} />

                <div className="flex items-center justify-between text-[11px] font-mono text-[#9CA1A5] pt-2 border-t border-[#30353A]">
                  <span>Case: {ev.caseNumber}</span>
                  <Link
                    to={`/evidence/${ev.evidenceId}`}
                    className="text-[#D5D9DC] hover:text-white flex items-center gap-1 font-semibold"
                  >
                    <span>Inspect</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Activity Feed & Investigations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Evidence Activity Feed Stream */}
        <div className="gf-panel">
          <div className="gf-panel-header">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#D5D9DC]" />
              <span>Recent Evidence Activity Feed</span>
            </div>
          </div>

          <div className="p-4 flex flex-col gap-3 font-mono text-xs">
            {allEvidence.length === 0 ? (
              <div className="text-[#9CA1A5] text-center py-4">No recent evidence activity.</div>
            ) : (
              allEvidence.slice(0, 4).map((ev, idx) => (
                <div key={idx} className="flex items-center justify-between p-2.5 rounded bg-[#111315]/80 border border-[#30353A]">
                  <div className="flex items-center gap-2.5">
                    <span className="w-2 h-2 rounded-full bg-[#49C995]" />
                    <div className="flex flex-col">
                      <span className="font-bold text-[#F7F7F5]">{ev.evidenceId}</span>
                      <span className="text-[10px] text-[#9CA1A5]">
                        {ev.status === 'REGISTERED' ? 'Blockchain anchored on App #1027' : 'Prepared for registration'}
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] text-[#9CA1A5]">
                    {new Date(ev.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Investigations Selector */}
        <div className="gf-panel">
          <div className="gf-panel-header">
            <div className="flex items-center gap-2">
              <FolderKanban className="w-4 h-4 text-[#D5D9DC]" />
              <span>Investigations</span>
            </div>
            <Link to="/cases" className="text-[#D5D9DC] hover:underline text-[11px]">
              Manage
            </Link>
          </div>

          <div className="p-4 flex flex-col gap-2.5">
            {casesLoading ? (
              <div className="text-xs text-[#9CA1A5] font-mono">Loading cases...</div>
            ) : !cases || cases.length === 0 ? (
              <div className="text-xs text-[#9CA1A5] font-mono text-center py-4">No cases opened yet.</div>
            ) : (
              cases.slice(0, 4).map((c) => (
                <Link
                  key={c.id}
                  to={`/cases/${c.id}`}
                  className="p-3 rounded bg-[#111315]/80 border border-[#30353A] hover:border-[#D5D9DC] flex items-center justify-between transition-colors group"
                >
                  <div className="flex flex-col">
                    <span className="font-mono text-xs font-bold text-[#D5D9DC] group-hover:text-white">{c.caseNumber}</span>
                    <span className="text-xs font-medium text-[#9CA1A5] truncate max-w-xs">{c.title}</span>
                  </div>
                  <span className="font-mono text-xs text-[#9CA1A5]">{c.evidence?.length ?? 0} Evidence</span>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
