import React from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  Shield,
  LayoutDashboard,
  FolderKanban,
  FileSearch,
  UploadCloud,
  FileCheck2,
  Cpu,
  HardDrive,
  Activity,
} from 'lucide-react'

export const Sidebar: React.FC = () => {
  const location = useLocation()

  const commandItems = [
    { label: 'Overview', path: '/dashboard', icon: LayoutDashboard },
    { label: 'Investigations', path: '/cases', icon: FolderKanban },
    { label: 'Evidence', path: '/evidence/explorer', icon: FileSearch },
    { label: 'Verify', path: '/evidence/verify', icon: FileCheck2 },
  ]

  const toolItems = [
    { label: 'Evidence Intake', path: '/evidence/upload', icon: UploadCloud },
    { label: 'Evidence Explorer', path: '/evidence/explorer', icon: FileSearch },
  ]

  return (
    <aside className="w-60 bg-ec-gradient text-slate-100 flex flex-col justify-between shrink-0 select-none shadow-xl border-r border-ec-navy/60 font-sans">
      {/* Brand Header */}
      <div className="p-4 border-b border-ec-navy/50 bg-ec-deepNavy/50 flex flex-col gap-1">
        <Link to="/dashboard" className="flex items-center gap-2.5">
          <div className="p-2 rounded bg-ec-teal/20 border border-ec-tealSlate/40 text-white shadow-sm">
            <Shield className="w-5 h-5 text-ec-light" />
          </div>
          <div className="flex flex-col">
            <span className="font-bold tracking-tight text-white text-base font-sans">
              EvidenceChain
            </span>
            <span className="text-[9px] font-mono text-ec-light/80 uppercase tracking-widest">
              INTEGRITY COMMAND
            </span>
          </div>
        </Link>
      </div>

      {/* Navigation Links */}
      <div className="flex-1 px-3 py-4 flex flex-col gap-6 overflow-y-auto bg-ec-deepNavy/60 backdrop-blur-sm">
        {/* Command Center Group */}
        <div className="flex flex-col gap-1">
          <span className="px-3 text-[10px] font-mono font-semibold uppercase tracking-wider text-ec-tealSlate mb-1">
            Command Center
          </span>
          {commandItems.map((item) => {
            const Icon = item.icon
            const isActive =
              location.pathname === item.path ||
              (item.path !== '/dashboard' && location.pathname.startsWith(item.path))

            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-2.5 px-3 py-2 rounded text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-ec-navy/90 text-white font-semibold border-l-2 border-ec-tealSlate shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-ec-navy/40'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-ec-light' : 'text-ec-tealSlate'}`} />
                <span>{item.label}</span>
              </Link>
            )
          })}
        </div>

        {/* Tools Group */}
        <div className="flex flex-col gap-1 pt-3 border-t border-ec-navy/50">
          <span className="px-3 text-[10px] font-mono font-semibold uppercase tracking-wider text-ec-tealSlate mb-1">
            Tools
          </span>
          {toolItems.map((item) => {
            const Icon = item.icon
            const isActive = location.pathname === item.path

            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-2.5 px-3 py-2 rounded text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-ec-navy/90 text-white font-semibold border-l-2 border-ec-tealSlate shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-ec-navy/40'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-ec-light' : 'text-ec-tealSlate'}`} />
                <span>{item.label}</span>
              </Link>
            )
          })}
        </div>

        {/* System Health (Collapsed, Non-Dominant Control) */}
        <div className="flex flex-col gap-2 pt-4 border-t border-ec-navy/60 px-1">
          <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-ec-tealSlate flex items-center gap-1.5">
            <Activity className="w-3 h-3 text-emerald-400" />
            <span>System Health</span>
          </span>

          <div className="flex items-center justify-between text-[11px] font-mono text-slate-300 p-2 rounded bg-ec-navySecondary/90 border border-ec-navy/60">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <Cpu className="w-3.5 h-3.5 text-ec-tealSlate" />
              <span>Algorand</span>
            </div>
            <span className="text-white font-bold">App #1027</span>
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono text-slate-300 p-2 rounded bg-ec-navySecondary/90 border border-ec-navy/60">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-ec-tealSlate" />
              <HardDrive className="w-3.5 h-3.5 text-ec-tealSlate" />
              <span>IPFS</span>
            </div>
            <span className="text-ec-light">Available</span>
          </div>
        </div>
      </div>
    </aside>
  )
}
