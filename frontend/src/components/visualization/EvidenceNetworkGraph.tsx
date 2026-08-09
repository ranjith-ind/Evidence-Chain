import React, { useState } from 'react'
import { ShieldCheck, HardDrive, Cpu, FolderKanban, CheckCircle2 } from 'lucide-react'
import { StatusBadge } from '../data-display/StatusBadge'
import { HashDisplay } from '../data-display/HashDisplay'

interface NodeItem {
  id: string
  label: string
  type: 'CORE' | 'EVIDENCE' | 'IPFS' | 'ALGORAND' | 'CASE'
  x: number
  y: number
  status?: 'AUTHENTIC' | 'REGISTERED' | 'PREPARED' | 'TAMPERED'
  details?: {
    sha256?: string
    ipfsCid?: string
    txId?: string
    caseId?: string
  }
}

export const EvidenceNetworkGraph: React.FC = () => {
  const [activeNode, setActiveNode] = useState<NodeItem | null>(null)

  const nodes: NodeItem[] = [
    {
      id: 'core',
      label: 'EVIDENCECHAIN CORE',
      type: 'CORE',
      x: 350,
      y: 180,
    },
    {
      id: 'ev-1',
      label: 'memory_dump_node_01.raw',
      type: 'EVIDENCE',
      x: 180,
      y: 110,
      status: 'AUTHENTIC',
      details: {
        sha256: '52de8c83667431dd0883762b292e87f172cf0468924b020c0a2809a62eb74a15',
        ipfsCid: 'bafybei52de8c83667431dd0883762b292e87f172cf0468',
        caseId: 'CASE-2026-FORENSIC-ALPHA',
      },
    },
    {
      id: 'ev-2',
      label: 'audit_ledger.xlsx',
      type: 'EVIDENCE',
      x: 520,
      y: 110,
      status: 'AUTHENTIC',
      details: {
        sha256: '197a0efbc398fefdcc9f503c910bbfd77dd46f7129c52f704f098ce05de0689e',
        ipfsCid: 'bafybei197a0efbc398fefdcc9f503c910bbfd77dd46f71',
        caseId: 'CASE-2026-FINANCIAL-AUDIT',
      },
    },
    {
      id: 'algo',
      label: 'Algorand App #1027',
      type: 'ALGORAND',
      x: 530,
      y: 260,
      status: 'REGISTERED',
      details: {
        txId: 'Z2GIU2J7AJCAH7VII7GT2DO7F27WOGV64NF3HPSNQFZUOTDQXS7A',
      },
    },
    {
      id: 'ipfs',
      label: 'IPFS Content Gateway',
      type: 'IPFS',
      x: 170,
      y: 260,
      status: 'REGISTERED',
      details: {
        ipfsCid: 'bafybeibda999c22f77256fecf4e6e1ccb5c8f418e09a1c',
      },
    },
    {
      id: 'case-1',
      label: 'CASE-2026-FORENSIC-ALPHA',
      type: 'CASE',
      x: 350,
      y: 50,
      status: 'REGISTERED',
      details: {
        caseId: 'CASE-2026-FORENSIC-ALPHA',
      },
    },
  ]

  const connections = [
    { from: 'core', to: 'ev-1' },
    { from: 'core', to: 'ev-2' },
    { from: 'core', to: 'algo' },
    { from: 'core', to: 'ipfs' },
    { from: 'core', to: 'case-1' },
    { from: 'ev-1', to: 'ipfs' },
    { from: 'ev-2', to: 'algo' },
  ]

  return (
    <div className="relative w-full bg-ec-deepNavy border border-ec-navy/80 rounded-lg p-6 overflow-hidden shadow-inner font-sans select-none">
      {/* Visual Header */}
      <div className="flex items-center justify-between mb-4 border-b border-ec-navy/60 pb-3">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-ec-tealSlate animate-pulse" />
          <h2 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
            Cryptographic Evidence Network Graph
          </h2>
        </div>
        <span className="text-[10px] font-mono text-ec-tealSlate bg-ec-navySecondary px-2.5 py-1 rounded border border-ec-navy">
          Hover node to inspect cryptographic state
        </span>
      </div>

      {/* SVG Interactive Canvas */}
      <div className="relative h-[320px] w-full flex items-center justify-center">
        <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 700 320">
          <defs>
            <linearGradient id="lineGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#5E858F" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#1A3C5C" stopOpacity="0.4" />
            </linearGradient>
          </defs>

          {/* Connection Lines */}
          {connections.map((conn, idx) => {
            const source = nodes.find((n) => n.id === conn.from)
            const target = nodes.find((n) => n.id === conn.to)
            if (!source || !target) return null

            return (
              <g key={idx}>
                <line
                  x1={source.x}
                  y1={source.y}
                  x2={target.x}
                  y2={target.y}
                  stroke="url(#lineGrad)"
                  strokeWidth="1.5"
                  strokeDasharray="4,4"
                  className="animate-[dash_20s_linear_infinite]"
                />
              </g>
            )
          })}
        </svg>

        {/* Render Interactive Nodes */}
        {nodes.map((node) => {
          const isSelected = activeNode?.id === node.id

          return (
            <div
              key={node.id}
              style={{ left: `${node.x}px`, top: `${node.y}px` }}
              onMouseEnter={() => setActiveNode(node)}
              onMouseLeave={() => setActiveNode(null)}
              className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer transition-all duration-200 z-10 ${
                isSelected ? 'scale-110' : 'hover:scale-105'
              }`}
            >
              {node.type === 'CORE' ? (
                <div className="px-3 py-2 rounded-lg bg-ec-navy border-2 border-ec-tealSlate text-white font-mono text-xs font-bold flex items-center gap-2 shadow-lg ring-4 ring-ec-teal/20">
                  <ShieldCheck className="w-4 h-4 text-ec-light" />
                  <span>EVIDENCECHAIN CORE</span>
                </div>
              ) : (
                <div
                  className={`px-2.5 py-1.5 rounded border flex items-center gap-2 font-mono text-[11px] transition-all shadow-md ${
                    isSelected
                      ? 'bg-ec-navy text-white border-ec-tealSlate shadow-ec-teal/30'
                      : 'bg-ec-navySecondary/90 text-slate-200 border-ec-navy/80 hover:border-ec-teal'
                  }`}
                >
                  {node.type === 'EVIDENCE' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                  {node.type === 'ALGORAND' && <Cpu className="w-3.5 h-3.5 text-ec-tealSlate" />}
                  {node.type === 'IPFS' && <HardDrive className="w-3.5 h-3.5 text-ec-teal" />}
                  {node.type === 'CASE' && <FolderKanban className="w-3.5 h-3.5 text-ec-light" />}

                  <span className="font-semibold truncate max-w-[130px]">{node.label}</span>
                </div>
              )}
            </div>
          )
        })}

        {/* Hover Popover Details Overlay */}
        {activeNode && activeNode.type !== 'CORE' && (
          <div className="absolute right-4 bottom-4 max-w-sm bg-ec-navySecondary border border-ec-teal/60 rounded-lg p-4 shadow-2xl z-30 flex flex-col gap-2 font-mono text-xs animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-ec-navy pb-2">
              <span className="font-bold text-white truncate max-w-[180px]">{activeNode.label}</span>
              {activeNode.status && <StatusBadge status={activeNode.status} />}
            </div>

            {activeNode.details?.sha256 && (
              <HashDisplay hash={activeNode.details.sha256} label="SHA-256 Fingerprint" truncateLength={10} />
            )}

            {activeNode.details?.ipfsCid && (
              <HashDisplay hash={activeNode.details.ipfsCid} label="IPFS Content ID" truncateLength={10} />
            )}

            {activeNode.details?.txId && (
              <div className="flex flex-col gap-0.5">
                <span className="text-[10px] text-ec-tealSlate uppercase">Algorand TxID</span>
                <span className="text-emerald-400 font-bold truncate">{activeNode.details.txId}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
