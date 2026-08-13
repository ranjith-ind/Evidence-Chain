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
    <aside
      style={{ background: 'rgba(17,19,21,0.82)', backdropFilter: 'blur(12px)' }}
      className="w-60 text-[#F7F7F5] flex flex-col justify-between shrink-0 select-none border-r border-[#30353A] font-sans z-20 relative"
    >
      {/* Brand Header */}
      <div className="p-4 border-b border-[#30353A] bg-[#111315]/60 flex flex-col gap-1">
        <Link to="/dashboard" className="flex items-center gap-2.5">
          <div className="p-2 rounded bg-[#181B1E] border border-[#30353A] text-[#D5D9DC] shadow-sm">
            <Shield className="w-5 h-5 text-[#F7F7F5]" />
          </div>
          <div className="flex flex-col">
            <span className="font-bold tracking-tight text-[#F7F7F5] text-base font-sans">
              EvidenceChain
            </span>
            <span className="text-[9px] font-mono text-[#9CA1A5] uppercase tracking-widest">
              INTEGRITY COMMAND
            </span>
          </div>
        </Link>
      </div>

      {/* Navigation Links */}
      <div className="flex-1 px-3 py-4 flex flex-col gap-6 overflow-y-auto">
        {/* Command Center Group */}
        <div className="flex flex-col gap-1">
          <span className="px-3 text-[10px] font-mono font-semibold uppercase tracking-wider text-[#9CA1A5] mb-1">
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
                    ? 'bg-[rgba(213,217,220,0.10)] text-[#F7F7F5] font-semibold border-l-2 border-[#D5D9DC] shadow-sm'
                    : 'text-[#9CA1A5] hover:text-[#F7F7F5] hover:bg-[#181B1E]/60'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-[#D5D9DC]' : 'text-[#9CA1A5]'}`} />
                <span>{item.label}</span>
              </Link>
            )
          })}
        </div>

        {/* Tools Group */}
        <div className="flex flex-col gap-1 pt-3 border-t border-[#30353A]">
          <span className="px-3 text-[10px] font-mono font-semibold uppercase tracking-wider text-[#9CA1A5] mb-1">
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
                    ? 'bg-[rgba(213,217,220,0.10)] text-[#F7F7F5] font-semibold border-l-2 border-[#D5D9DC] shadow-sm'
                    : 'text-[#9CA1A5] hover:text-[#F7F7F5] hover:bg-[#181B1E]/60'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-[#D5D9DC]' : 'text-[#9CA1A5]'}`} />
                <span>{item.label}</span>
              </Link>
            )
          })}
        </div>

        {/* System Health */}
        <div className="flex flex-col gap-2 pt-4 border-t border-[#30353A] px-1">
          <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-[#9CA1A5] flex items-center gap-1.5">
            <Activity className="w-3 h-3 text-[#49C995]" />
            <span>System Health</span>
          </span>

          <div className="flex items-center justify-between text-[11px] font-mono text-[#F7F7F5] p-2 rounded bg-[#181B1E]/90 border border-[#30353A]">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#49C995]" />
              <Cpu className="w-3.5 h-3.5 text-[#D5D9DC]" />
              <span>Algorand</span>
            </div>
            <span className="text-[#F7F7F5] font-bold">App #1006</span>
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono text-[#F7F7F5] p-2 rounded bg-[#181B1E]/90 border border-[#30353A]">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#D5D9DC]" />
              <HardDrive className="w-3.5 h-3.5 text-[#D5D9DC]" />
              <span>IPFS</span>
            </div>
            <span className="text-[#9CA1A5]">Available</span>
          </div>
        </div>
      </div>
    </aside>
  )
}
