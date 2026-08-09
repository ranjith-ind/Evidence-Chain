import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { useCases } from '../hooks/useEvidenceChain'
import { StatusBadge } from '../components/common/StatusBadge'
import { HashDisplay } from '../components/common/HashDisplay'
import { Search, FileText, ArrowRight } from 'lucide-react'

export const EvidenceExplorerView: React.FC = () => {
  const { data: cases, isLoading } = useCases()
  const [searchTerm, setSearchTerm] = useState('')

  // Flatten all evidence items across cases
  const allEvidence = cases ? cases.flatMap((c) => (c.evidence || []).map((e) => ({ ...e, caseNumber: c.caseNumber }))) : []

  const filtered = allEvidence.filter(
    (item) =>
      item.evidenceId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.fileName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.sha256Hash.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.ipfsCid.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.caseNumber.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass-panel p-6 rounded-2xl">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Evidence Explorer & Multi-Filter Search</h1>
          <p className="text-xs text-gray-400 mt-1">Lookup evidence records by ID, SHA-256 digest, IPFS CID, or Case Number</p>
        </div>

        {/* Search Bar */}
        <div className="relative min-w-[280px]">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search evidence ID, hash, CID..."
            className="w-full bg-surface-card border border-gray-800 rounded-xl pl-9 pr-4 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500"
          />
        </div>
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="glass-panel p-12 text-center text-xs text-gray-400">Loading evidence registry...</div>
      ) : filtered.length === 0 ? (
        <div className="glass-panel p-12 text-center flex flex-col items-center gap-3 rounded-2xl">
          <FileText className="w-12 h-12 text-gray-600" />
          <p className="text-base font-semibold text-gray-300">No Matching Evidence Records Found</p>
          <p className="text-xs text-gray-500">Try adjusting your search filter or upload a new evidence asset.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item) => (
            <Link
              key={item.id}
              to={`/evidence/${item.evidenceId}`}
              className="glass-card p-6 rounded-2xl flex flex-col justify-between gap-4 hover:border-cyan-500/40 transition-all group"
            >
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-cyan-400 bg-cyan-950/60 px-2 py-0.5 rounded border border-cyan-800/40">
                    {item.evidenceId}
                  </span>
                  <StatusBadge status={item.status} />
                </div>
                <div>
                  <h3 className="font-bold text-base text-white group-hover:text-cyan-300 transition-colors truncate">
                    {item.fileName}
                  </h3>
                  <p className="text-xs text-gray-400 font-mono mt-0.5">
                    Case: <span className="text-gray-200">{item.caseNumber}</span>
                  </p>
                </div>
                <HashDisplay hash={item.sha256Hash} label="SHA-256 Digest" truncateLength={8} />
              </div>

              <div className="pt-3 border-t border-gray-800 flex items-center justify-between text-xs text-cyan-400 font-semibold">
                <span>View Hero Showcase Details</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
