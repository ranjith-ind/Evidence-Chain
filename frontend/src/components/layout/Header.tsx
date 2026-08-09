import React, { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Search, ChevronRight, Activity } from 'lucide-react'

export const Header: React.FC = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchTerm, setSearchTerm] = useState('')

  const pathSegments = location.pathname.split('/').filter(Boolean)

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchTerm.trim()) {
      navigate(`/evidence/explorer?q=${encodeURIComponent(searchTerm.trim())}`)
    }
  }

  return (
    <header className="h-14 bg-ec-deepNavy/90 border-b border-ec-navy/80 px-4 flex items-center justify-between shrink-0 font-sans shadow-sm">
      {/* Left: Breadcrumbs */}
      <div className="flex items-center gap-1.5 text-xs text-slate-400 font-mono">
        <span className="text-slate-200 font-bold uppercase tracking-wider">EvidenceChain</span>
        {pathSegments.length === 0 ? (
          <>
            <ChevronRight className="w-3.5 h-3.5 text-ec-tealSlate" />
            <span className="text-ec-light font-semibold">Operations Console</span>
          </>
        ) : (
          pathSegments.map((segment, idx) => (
            <React.Fragment key={idx}>
              <ChevronRight className="w-3.5 h-3.5 text-ec-tealSlate" />
              <span className={idx === pathSegments.length - 1 ? 'text-ec-light font-semibold' : 'text-slate-400'}>
                {segment}
              </span>
            </React.Fragment>
          ))
        )}
      </div>

      {/* Center: Search Bar */}
      <form onSubmit={handleSearchSubmit} className="relative w-80 max-w-md">
        <Search className="w-3.5 h-3.5 text-ec-tealSlate absolute left-3 top-2.5" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search evidence ID, SHA-256, IPFS CID..."
          className="w-full bg-ec-navySecondary border border-ec-navy rounded pl-8 pr-3 py-1.5 font-mono text-xs text-slate-200 focus:outline-none focus:border-ec-tealSlate/80 placeholder:text-slate-500"
        />
      </form>

      {/* Right: Network & System Telemetry Pills */}
      <div className="flex items-center gap-2 font-mono text-[11px]">
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-ec-navySecondary border border-ec-navy text-slate-300">
          <Activity className="w-3 h-3 text-emerald-400 animate-pulse" />
          <span>LocalNet</span>
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-ec-navy border border-ec-teal/50 text-ec-light font-semibold">
          <span>App #1027</span>
        </div>
      </div>
    </header>
  )
}
