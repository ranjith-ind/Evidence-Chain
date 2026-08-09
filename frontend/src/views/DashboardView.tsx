import React from 'react'
import { Link } from 'react-router-dom'
import { useDashboardStats, useCases } from '../hooks/useEvidenceChain'
import { EvidenceNetworkGraph } from '../components/visualization/EvidenceNetworkGraph'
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
    <div className="flex flex-col gap-6 max-w-7xl mx-auto font-sans">
      {/* Hero Header Area */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-ec-navy/80 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-white tracking-tight">EVIDENCECHAIN</h1>
            <span className="text-xs font-semibold text-ec-light">Evidence Integrity Command Center</span>
          </div>
          <p className="text-xs text-slate-400 mt-1 font-sans">
            Cryptographic evidence protection • IPFS • Algorand App #1027 • x402
          </p>
        </div>

        {/* Right Side Action Cluster */}
        <div className="flex items-center gap-2">
          <Link to="/evidence/upload" className="btn-ec-primary text-xs">
            <PlusCircle className="w-3.5 h-3.5" />
            <span>+ Add Evidence</span>
          </Link>
          <Link to="/evidence/verify" className="btn-ec-secondary text-xs">
            <FileCheck2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>Verify</span>
          </Link>
          <Link to="/evidence/explorer" className="btn-ec-secondary text-xs">
            <FileSearch className="w-3.5 h-3.5 text-ec-tealSlate" />
            <span>Search</span>
          </Link>
        </div>
      </div>

      {/* Animated Evidence Lifecycle Workflow (8-Step Signal Travel) */}
      <EvidenceWorkflow autoPlay />

      {/* LEVEL 1: Evidence Integrity Network Visualization */}
      <EvidenceNetworkGraph />

      {/* LEVEL 2: ONE Compact Typography-Based Integrity Summary */}
      <div className="ec-panel p-4 flex flex-wrap items-center justify-around gap-6 border-l-4 border-l-ec-navy">
        <div className="flex flex-col items-center">
          <span className="text-2xl font-bold font-mono text-white">
            {statsLoading ? '...' : stats?.registeredEvidence ?? 0}
          </span>
          <span className="text-[10px] font-mono uppercase text-ec-tealSlate tracking-wider">Anchored</span>
        </div>

        <div className="h-8 w-px bg-ec-navy" />

        <div className="flex flex-col items-center">
          <span className="text-2xl font-bold font-mono text-emerald-400">
            {statsLoading ? '...' : stats?.authenticVerifications ?? 0}
          </span>
          <span className="text-[10px] font-mono uppercase text-emerald-400 tracking-wider">Verified</span>
        </div>

        <div className="h-8 w-px bg-ec-navy" />

        <div className="flex flex-col items-center">
          <span className="text-2xl font-bold font-mono text-amber-400">
            {statsLoading ? '...' : stats?.preparedEvidence ?? 0}
          </span>
          <span className="text-[10px] font-mono uppercase text-amber-400 tracking-wider">Pending</span>
        </div>

        <div className="h-8 w-px bg-ec-navy" />

        <div className="flex flex-col items-center">
          <span className="text-2xl font-bold font-mono text-rose-400">
            {statsLoading ? '...' : stats?.tamperedVerifications ?? 0}
          </span>
          <span className="text-[10px] font-mono uppercase text-rose-400 tracking-wider">Tampered</span>
        </div>
      </div>

      {/* LEVEL 3: Primary Evidence Objects Cards Grid */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold text-white uppercase tracking-wider font-mono flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-ec-tealSlate" />
            <span>Protected Digital Evidence Objects</span>
          </h2>
          <Link to="/evidence/explorer" className="text-xs text-ec-light hover:underline font-mono">
            View All Index →
          </Link>
        </div>

        {allEvidence.length === 0 ? (
          <div className="ec-panel p-8 text-center text-xs text-slate-400 font-mono">
            No evidence records ingested yet. Click + Add Evidence to start.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {allEvidence.slice(0, 3).map((ev) => (
              <div
                key={ev.id}
                className="bg-ec-navySecondary border border-ec-navy p-4 rounded-lg flex flex-col justify-between gap-3 hover:border-ec-teal transition-all shadow-md group"
              >
                <div className="flex items-start justify-between">
                  <div className="flex flex-col">
                    <span className="font-mono text-xs font-bold text-ec-light group-hover:text-white">
                      {ev.evidenceId}
                    </span>
                    <span className="text-xs font-medium text-white truncate max-w-[180px]">{ev.fileName}</span>
                  </div>
                  <StatusBadge status={ev.status} />
                </div>

                <HashDisplay hash={ev.sha256Hash} label="SHA-256 Digest" truncateLength={8} />

                <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 pt-2 border-t border-ec-navy">
                  <span>Case: {ev.caseNumber}</span>
                  <Link
                    to={`/evidence/${ev.evidenceId}`}
                    className="text-ec-tealSlate hover:text-white flex items-center gap-1 font-semibold"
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

      {/* LEVEL 4 & 5: Activity Feed & Investigations Selector Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* LEVEL 4: Recent Evidence Activity Feed Stream */}
        <div className="ec-panel">
          <div className="ec-panel-header">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-ec-tealSlate" />
              <span>Recent Evidence Activity Feed</span>
            </div>
          </div>

          <div className="p-4 flex flex-col gap-3 font-mono text-xs">
            {allEvidence.length === 0 ? (
              <div className="text-slate-400 text-center py-4">No recent evidence activity.</div>
            ) : (
              allEvidence.slice(0, 4).map((ev, idx) => (
                <div key={idx} className="flex items-center justify-between p-2.5 rounded bg-ec-deepNavy/80 border border-ec-navy/60">
                  <div className="flex items-center gap-2.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    <div className="flex flex-col">
                      <span className="font-bold text-white">{ev.evidenceId}</span>
                      <span className="text-[10px] text-slate-400">
                        {ev.status === 'REGISTERED' ? 'Blockchain anchored on App #1027' : 'Prepared for registration'}
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] text-ec-tealSlate">
                    {new Date(ev.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* LEVEL 5: Investigations Selector */}
        <div className="ec-panel">
          <div className="ec-panel-header">
            <div className="flex items-center gap-2">
              <FolderKanban className="w-4 h-4 text-ec-tealSlate" />
              <span>Investigations</span>
            </div>
            <Link to="/cases" className="text-ec-light hover:underline text-[11px]">
              Manage
            </Link>
          </div>

          <div className="p-4 flex flex-col gap-2.5">
            {casesLoading ? (
              <div className="text-xs text-slate-400 font-mono">Loading cases...</div>
            ) : !cases || cases.length === 0 ? (
              <div className="text-xs text-slate-400 font-mono text-center py-4">No cases opened yet.</div>
            ) : (
              cases.slice(0, 4).map((c) => (
                <Link
                  key={c.id}
                  to={`/cases/${c.id}`}
                  className="p-3 rounded bg-ec-deepNavy/80 border border-ec-navy/60 hover:border-ec-teal flex items-center justify-between transition-colors group"
                >
                  <div className="flex flex-col">
                    <span className="font-mono text-xs font-bold text-ec-light group-hover:text-white">{c.caseNumber}</span>
                    <span className="text-xs font-medium text-slate-300 truncate max-w-xs">{c.title}</span>
                  </div>
                  <span className="font-mono text-xs text-ec-tealSlate">{c.evidence?.length ?? 0} Evidence</span>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
