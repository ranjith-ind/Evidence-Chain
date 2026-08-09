import React from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Shield, Cpu, Activity, PlusCircle, Search, CheckSquare } from 'lucide-react'

export const Navbar: React.FC = () => {
  const location = useLocation()

  const navItems = [
    { label: 'Dashboard', path: '/dashboard', icon: Activity },
    { label: 'Cases', path: '/cases', icon: Shield },
    { label: 'Upload Evidence', path: '/evidence/upload', icon: PlusCircle },
    { label: 'Evidence Explorer', path: '/evidence/explorer', icon: Search },
    { label: 'Verify Evidence', path: '/evidence/verify', icon: CheckSquare },
  ]

  return (
    <header className="sticky top-0 z-40 w-full glass-panel border-b border-gray-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <Link to="/dashboard" className="flex items-center gap-3 group">
          <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 group-hover:border-cyan-500/60 transition-colors shadow-lg shadow-cyan-950/40">
            <Shield className="w-6 h-6 text-cyan-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg tracking-tight text-white font-sans">EVIDENCE</span>
              <span className="font-bold text-lg tracking-tight text-cyan-400 font-sans">CHAIN</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-950/80 text-cyan-400 font-mono border border-cyan-800/50">
                v1.0
              </span>
            </div>
            <p className="text-[10px] text-gray-400 font-mono tracking-wider">GENESISX DIGITAL FORENSICS PLATFORM</p>
          </div>
        </Link>

        {/* Navigation Links */}
        <nav className="hidden md:flex items-center gap-1">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = location.pathname === item.path || location.pathname.startsWith(`${item.path}/`)
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/40 shadow-sm shadow-cyan-950/40'
                    : 'text-gray-300 hover:text-white hover:bg-gray-800/60'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-cyan-400' : 'text-gray-400'}`} />
                {item.label}
              </Link>
            )
          })}
        </nav>

        {/* Network & Environment Indicator */}
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-card border border-gray-800 text-xs font-mono">
            <Cpu className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
            <span className="text-gray-400">Algorand LocalNet</span>
            <span className="text-cyan-400 font-semibold">App #1027</span>
          </div>
        </div>
      </div>
    </header>
  )
}
