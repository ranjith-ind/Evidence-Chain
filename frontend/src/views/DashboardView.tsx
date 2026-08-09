import React from 'react'
import { Link } from 'react-router-dom'
import { useDashboardStats, useCases } from '../hooks/useEvidenceChain'
import { StatusBadge } from '../components/data-display/StatusBadge'
import { HashDisplay } from '../components/data-display/HashDisplay'
import {
  FolderKanban,
  FileSearch,
  UploadCloud,
  FileCheck2,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react'

export const DashboardView: React.FC = () => {
  const { data: stats, isLoading: statsLoading } = useDashboardStats()
  const { data: cases, isLoading: casesLoading } = useCases()

  const allEvidence = cases ? cases.flatMap((c) => (c.evidence || []).map((e) => ({ ...e, caseNumber: c.caseNumber }))) : []

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto font-sans">
      {/* PPT Hero Header Banner */}
      <div className="bg-ec-hero p-6 rounded-lg border border-ec-navy shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-white tracking-tight">Forensic Operations Center</h1>
            <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-ec-teal/30 text-ec-light border border-ec-teal/50">
              REAL-TIME INTEGRITY
            </span>
          </div>
          <p className="text-xs text-slate-300 mt-1">
            Digital evidence protection, cryptographic SHA-256 digests, and Algorand smart contract box storage.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/cases/new"
            className="btn-ec-secondary"
          >
            + New Case
          </Link>
          <Link
            to="/evidence/upload"
            className="btn-ec-primary"
          >
            + Evidence Intake
          </Link>
        </div>
      </div>

      {/* Investigation Summary Panel (Structured, non-card bar) */}
      <div className="ec-panel p-4 flex flex-wrap items-center justify-between gap-6 border-l-4 border-l-ec-navy">
        <div className="flex items-center gap-6">
          <div className="flex flex-col">
            <span className="text-[10px] font-mono uppercase text-ec-tealSlate">Active Cases</span>
            <span className="text-lg font-bold font-mono text-white">
              {statsLoading ? '...' : stats?.totalCases ?? 0}
            </span>
          </div>
          <div className="h-8 w-px bg-ec-navy" />
          <div className="flex flex-col">
            <span className="text-[10px] font-mono uppercase text-ec-tealSlate">Total Evidence</span>
            <span className="text-lg font-bold font-mono text-white">
              {statsLoading ? '...' : stats?.totalEvidence ?? 0}
            </span>
          </div>
          <div className="h-8 w-px bg-ec-navy" />
          <div className="flex flex-col">
            <span className="text-[10px] font-mono uppercase text-emerald-400">Blockchain Anchored</span>
            <span className="text-lg font-bold font-mono text-emerald-400">
              {statsLoading ? '...' : stats?.registeredEvidence ?? 0}
            </span>
          </div>
          <div className="h-8 w-px bg-ec-navy" />
          <div className="flex flex-col">
            <span className="text-[10px] font-mono uppercase text-amber-400">Pending Registration</span>
            <span className="text-lg font-bold font-mono text-amber-400">
              {statsLoading ? '...' : stats?.preparedEvidence ?? 0}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-6 border-t sm:border-t-0 sm:border-l border-ec-navy pt-3 sm:pt-0 sm:pl-6">
          <div className="flex flex-col">
            <span className="text-[10px] font-mono uppercase text-emerald-400">Authentic Verifications</span>
            <span className="text-lg font-bold font-mono text-emerald-400">
              {statsLoading ? '...' : stats?.authenticVerifications ?? 0}
            </span>
          </div>
          <div className="h-8 w-px bg-ec-navy" />
          <div className="flex flex-col">
            <span className="text-[10px] font-mono uppercase text-rose-400">Tamper Attempts</span>
            <span className="text-lg font-bold font-mono text-rose-400">
              {statsLoading ? '...' : stats?.tamperedVerifications ?? 0}
            </span>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Active Cases Table (2 cols) */}
        <div className="lg:col-span-2 ec-panel">
          <div className="ec-panel-header">
            <div className="flex items-center gap-2">
              <FolderKanban className="w-4 h-4 text-ec-tealSlate" />
              <span>Active Investigation Cases</span>
            </div>
            <Link to="/cases" className="text-ec-light hover:underline flex items-center gap-1 font-mono text-[11px]">
              <span>View All</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {casesLoading ? (
            <div className="p-8 text-center text-xs text-slate-400 font-mono">Querying PostgreSQL database...</div>
          ) : !cases || cases.length === 0 ? (
            <div className="p-8 text-center flex flex-col items-center gap-2">
              <p className="text-xs text-slate-400">No active investigation cases recorded.</p>
              <Link to="/cases/new" className="text-xs text-ec-light hover:underline font-mono">
                Open New Case
              </Link>
            </div>
          ) : (
            <table className="ec-table">
              <thead>
                <tr>
                  <th>Case ID</th>
                  <th>Title / Subject</th>
                  <th>Evidence Items</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {cases.slice(0, 5).map((c) => (
                  <tr key={c.id}>
                    <td className="font-mono font-bold text-ec-light">{c.caseNumber}</td>
                    <td className="font-medium text-white max-w-xs truncate">{c.title}</td>
                    <td className="font-mono text-slate-300">{c.evidence?.length ?? 0} Assets</td>
                    <td>
                      <StatusBadge status={c.status} />
                    </td>
                    <td>
                      <Link
                        to={`/cases/${c.id}`}
                        className="text-xs text-ec-tealSlate hover:text-white font-mono underline"
                      >
                        Inspect
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Right Column: Quick Operations & System Integrity Console */}
        <div className="flex flex-col gap-6">
          <div className="ec-panel">
            <div className="ec-panel-header">
              <span>Quick Operations</span>
            </div>
            <div className="p-3 flex flex-col gap-2">
              <Link
                to="/evidence/verify"
                className="p-3 rounded bg-ec-deepNavy border border-emerald-500/30 hover:border-emerald-500/60 transition-colors flex items-center justify-between group"
              >
                <div className="flex items-center gap-2.5">
                  <FileCheck2 className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs font-semibold text-white group-hover:text-emerald-300">
                    Verify Evidence Integrity
                  </span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-emerald-400" />
              </Link>

              <Link
                to="/evidence/upload"
                className="p-3 rounded bg-ec-deepNavy border border-ec-navy hover:border-ec-teal transition-colors flex items-center justify-between group"
              >
                <div className="flex items-center gap-2.5">
                  <UploadCloud className="w-4 h-4 text-ec-tealSlate" />
                  <span className="text-xs font-semibold text-white group-hover:text-ec-light">
                    Evidence Intake Wizard
                  </span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-ec-light" />
              </Link>

              <Link
                to="/evidence/explorer"
                className="p-3 rounded bg-ec-deepNavy border border-ec-navy hover:border-ec-teal transition-colors flex items-center justify-between group"
              >
                <div className="flex items-center gap-2.5">
                  <FileSearch className="w-4 h-4 text-slate-400" />
                  <span className="text-xs font-semibold text-white group-hover:text-slate-200">
                    Search Evidence Index
                  </span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
              </Link>
            </div>
          </div>

          {/* Telemetry Console */}
          <div className="ec-panel p-4 flex flex-col gap-3">
            <div className="flex items-center gap-2 font-mono text-xs font-semibold text-slate-300 border-b border-ec-navy pb-2">
              <ShieldCheck className="w-4 h-4 text-ec-tealSlate" />
              <span>System Integrity Status</span>
            </div>

            <div className="flex flex-col gap-2 font-mono text-[11px]">
              <div className="flex justify-between items-center text-slate-300">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" /> Algorand LocalNet
                </span>
                <span className="text-emerald-400 font-bold">Connected</span>
              </div>
              <div className="flex justify-between items-center text-slate-300">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-ec-tealSlate" /> EvidenceRegistry
                </span>
                <span className="text-ec-light font-bold">App #1027</span>
              </div>
              <div className="flex justify-between items-center text-slate-300">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-ec-tealSlate" /> IPFS Storage
                </span>
                <span className="text-ec-light font-bold">Available</span>
              </div>
              <div className="flex justify-between items-center text-slate-300">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-ec-tealSlate" /> PostgreSQL DB
                </span>
                <span className="text-ec-light font-bold">Connected</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Table: Recent Evidence Ingestions */}
      <div className="ec-panel">
        <div className="ec-panel-header">
          <div className="flex items-center gap-2">
            <FileSearch className="w-4 h-4 text-ec-tealSlate" />
            <span>Recent Evidence Ingestions</span>
          </div>
          <Link to="/evidence/explorer" className="text-ec-light hover:underline flex items-center gap-1 font-mono text-[11px]">
            <span>Full Evidence Index</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        {allEvidence.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400 font-mono">No evidence records ingested yet.</div>
        ) : (
          <table className="ec-table">
            <thead>
              <tr>
                <th>Evidence ID</th>
                <th>File Name</th>
                <th>Case Number</th>
                <th>SHA-256 Digest</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {allEvidence.slice(0, 5).map((ev) => (
                <tr key={ev.id}>
                  <td className="font-mono font-bold text-ec-light">{ev.evidenceId}</td>
                  <td className="font-medium text-white">{ev.fileName}</td>
                  <td className="font-mono text-slate-300">{ev.caseNumber}</td>
                  <td>
                    <HashDisplay hash={ev.sha256Hash} truncateLength={6} />
                  </td>
                  <td>
                    <StatusBadge status={ev.status} />
                  </td>
                  <td>
                    <Link
                      to={`/evidence/${ev.evidenceId}`}
                      className="text-xs text-ec-tealSlate hover:underline font-mono"
                    >
                      Inspect Record →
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
