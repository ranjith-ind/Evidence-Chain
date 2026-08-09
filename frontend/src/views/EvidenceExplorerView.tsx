import React, { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useCases } from '../hooks/useEvidenceChain'
import { StatusBadge } from '../components/data-display/StatusBadge'
import { HashDisplay } from '../components/data-display/HashDisplay'
import { FileSearch, Search, Filter, ArrowRight } from 'lucide-react'

export const EvidenceExplorerView: React.FC = () => {
  const [searchParams] = useSearchParams()
  const initialQuery = searchParams.get('q') || ''

  const { data: cases, isLoading } = useCases()
  const [searchTerm, setSearchTerm] = useState(initialQuery)
  const [statusFilter, setStatusFilter] = useState<string>('ALL')

  // Flatten all evidence items across cases
  const allEvidence = cases ? cases.flatMap((c) => (c.evidence || []).map((e) => ({ ...e, caseNumber: c.caseNumber }))) : []

  const filtered = allEvidence.filter((item) => {
    const matchesSearch =
      item.evidenceId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.fileName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.sha256Hash.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.ipfsCid.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.caseNumber.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesStatus = statusFilter === 'ALL' || item.status === statusFilter

    return matchesSearch && matchesStatus
  })

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <FileSearch className="w-5 h-5 text-sky-400" />
            <span>Forensic Evidence Index</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Searchable index of all digital evidence assets, cryptographic SHA-256 digests, and IPFS CIDs
          </p>
        </div>

        {/* Filter Controls */}
        <div className="flex items-center gap-3">
          <div className="relative w-64">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search Evidence ID, SHA-256, CID..."
              className="w-full bg-slate-900 border border-slate-800 rounded pl-8 pr-3 py-1.5 font-mono text-xs text-slate-200 focus:outline-none focus:border-sky-500/60"
            />
          </div>

          <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-300">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent font-mono focus:outline-none cursor-pointer"
            >
              <option value="ALL" className="bg-slate-900">All Statuses</option>
              <option value="REGISTERED" className="bg-slate-900">Registered</option>
              <option value="PREPARED" className="bg-slate-900">Prepared</option>
            </select>
          </div>
        </div>
      </div>

      {/* Index Table */}
      <div className="forensic-panel">
        <div className="forensic-panel-header">
          <span>Index Records ({filtered.length} Ingested Assets)</span>
        </div>

        {isLoading ? (
          <div className="p-8 text-center text-xs text-slate-400 font-mono">Querying evidence registry...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center gap-2">
            <FileSearch className="w-8 h-8 text-slate-600" />
            <p className="text-xs text-slate-400">No matching evidence records found in registry.</p>
          </div>
        ) : (
          <table className="forensic-table">
            <thead>
              <tr>
                <th>Evidence ID</th>
                <th>File Name</th>
                <th>Case ID</th>
                <th>SHA-256 Digest</th>
                <th>IPFS CID</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={item.id}>
                  <td className="font-mono font-bold text-sky-400">{item.evidenceId}</td>
                  <td className="font-medium text-white">{item.fileName}</td>
                  <td className="font-mono text-slate-300">{item.caseNumber}</td>
                  <td>
                    <HashDisplay hash={item.sha256Hash} truncateLength={6} />
                  </td>
                  <td>
                    <HashDisplay hash={item.ipfsCid} truncateLength={6} />
                  </td>
                  <td>
                    <StatusBadge status={item.status} />
                  </td>
                  <td>
                    <Link
                      to={`/evidence/${item.evidenceId}`}
                      className="text-xs text-sky-400 hover:underline font-mono inline-flex items-center gap-1"
                    >
                      <span>Showcase</span>
                      <ArrowRight className="w-3 h-3" />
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
