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
    <header
      style={{ background: 'rgba(24,27,30,0.65)', backdropFilter: 'blur(12px)' }}
      className="h-14 border-b border-[#30353A] px-4 flex items-center justify-between shrink-0 font-sans shadow-sm z-20 relative"
    >
      {/* Left: Breadcrumbs */}
      <div className="flex items-center gap-1.5 text-xs text-[#9CA1A5] font-mono">
        <span className="text-[#F7F7F5] font-bold uppercase tracking-wider">EvidenceChain</span>
        {pathSegments.length === 0 ? (
          <>
            <ChevronRight className="w-3.5 h-3.5 text-[#9CA1A5]" />
            <span className="text-[#D5D9DC] font-semibold">Integrity Command Center</span>
          </>
        ) : (
          pathSegments.map((segment, idx) => (
            <React.Fragment key={idx}>
              <ChevronRight className="w-3.5 h-3.5 text-[#9CA1A5]" />
              <span className={idx === pathSegments.length - 1 ? 'text-[#D5D9DC] font-semibold' : 'text-[#9CA1A5]'}>
                {segment}
              </span>
            </React.Fragment>
          ))
        )}
      </div>

      {/* Center: Command Search Bar with ⌘ K Hint */}
      <form onSubmit={handleSearchSubmit} className="relative w-96 max-w-lg">
        <Search className="w-3.5 h-3.5 text-[#9CA1A5] absolute left-3 top-2.5" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search evidence, SHA-256, CID, case..."
          className="w-full bg-[#111315]/80 border border-[#30353A] rounded pl-8 pr-12 py-1.5 font-sans text-xs text-[#F7F7F5] focus:outline-none focus:border-[#D5D9DC]/60 placeholder:text-[#9CA1A5]"
        />
        <kbd className="absolute right-2.5 top-2 px-1.5 py-0.5 rounded bg-[#181B1E] text-[10px] font-mono text-[#D5D9DC] border border-[#30353A] pointer-events-none">
          ⌘ K
        </kbd>
      </form>

      {/* Right: SINGLE Compact Network Status Pill */}
      <div className="flex items-center gap-2 font-mono text-[11px]">
        <div className="flex items-center gap-2 px-3 py-1 rounded bg-[#181B1E] border border-[#30353A] text-[#F7F7F5] shadow-sm">
          <Activity className="w-3.5 h-3.5 text-[#49C995] animate-pulse" />
          <span>LocalNet</span>
          <span className="text-[#9CA1A5]">•</span>
          <span className="text-[#D5D9DC] font-bold">App #1006</span>
          <span className="text-[#9CA1A5]">•</span>
          <span className="text-[#9CA1A5]">IPFS</span>
        </div>
      </div>
    </header>
  )
}
