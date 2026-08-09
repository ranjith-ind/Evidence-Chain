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
    <header className="h-14 bg-ec-deepNavy border-b border-ec-navy/80 px-4 flex items-center justify-between shrink-0 font-sans shadow-sm">
      {/* Left: Breadcrumbs */}
      <div className="flex items-center gap-1.5 text-xs text-slate-400 font-mono">
        <span className="text-slate-200 font-bold uppercase tracking-wider">EvidenceChain</span>
        {pathSegments.length === 0 ? (
          <>
            <ChevronRight className="w-3.5 h-3.5 text-ec-tealSlate" />
            <span className="text-ec-light font-semibold">Integrity Command Center</span>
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

      {/* Center: Command Search Bar with ⌘ K Hint */}
      <form onSubmit={handleSearchSubmit} className="relative w-96 max-w-lg">
        <Search className="w-3.5 h-3.5 text-ec-tealSlate absolute left-3 top-2.5" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search evidence, SHA-256, CID, case..."
          className="w-full bg-ec-navySecondary border border-ec-navy rounded pl-8 pr-12 py-1.5 font-sans text-xs text-slate-200 focus:outline-none focus:border-ec-tealSlate/80 placeholder:text-slate-500"
        />
        <kbd className="absolute right-2.5 top-2 px-1.5 py-0.5 rounded bg-ec-navy text-[10px] font-mono text-ec-tealSlate border border-ec-teal/30 pointer-events-none">
          ⌘ K
        </kbd>
      </form>

      {/* Right: SINGLE Compact Network Status Pill */}
      <div className="flex items-center gap-2 font-mono text-[11px]">
        <div className="flex items-center gap-2 px-3 py-1 rounded bg-ec-navySecondary border border-ec-navy text-slate-200 shadow-sm">
          <Activity className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
          <span>LocalNet</span>
          <span className="text-ec-tealSlate">•</span>
          <span className="text-ec-light font-bold">App #1027</span>
          <span className="text-ec-tealSlate">•</span>
          <span className="text-slate-300">IPFS</span>
        </div>
      </div>
    </header>
  )
}
