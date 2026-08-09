import React from 'react'
import { useParams, Link } from 'react-router-dom'
import { useCustodyTimeline } from '../hooks/useEvidenceChain'
import { HashDisplay } from '../components/common/HashDisplay'
import { ArrowLeft, History, Cpu } from 'lucide-react'

export const CustodyTimelineView: React.FC = () => {
  const { evidenceId } = useParams<{ evidenceId: string }>()
  const { data: timelineData, isLoading } = useCustodyTimeline(evidenceId || '')

  if (isLoading) {
    return <div className="max-w-4xl mx-auto px-4 py-12 text-center text-xs text-gray-400">Loading chain of custody...</div>
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 flex flex-col gap-6">
      <Link
        to={`/evidence/${evidenceId}`}
        className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-cyan-400"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Evidence Showcase Details</span>
      </Link>

      <div className="glass-panel p-8 rounded-2xl flex flex-col gap-6">
        <div className="flex flex-col gap-2 border-b border-gray-800 pb-4">
          <div className="flex items-center gap-2">
            <History className="w-6 h-6 text-cyan-400" />
            <h1 className="text-2xl font-bold text-white">Chain of Custody Timeline</h1>
          </div>
          <p className="text-xs text-gray-400 font-mono">
            Evidence ID: <strong className="text-cyan-400">{evidenceId}</strong> • Smart Contract Box Entries:{' '}
            <strong className="text-white">{timelineData?.custodyCount ?? 0}</strong>
          </p>
        </div>

        {!timelineData || timelineData.timeline.length === 0 ? (
          <div className="py-12 text-center text-xs text-gray-400">
            No smart contract custody transitions recorded on-chain yet.
          </div>
        ) : (
          <div className="flex flex-col gap-6 relative pl-6 border-l-2 border-cyan-500/30">
            {timelineData.timeline.map((entry, idx) => (
              <div key={idx} className="glass-card p-5 rounded-xl flex flex-col gap-3 relative">
                <div className="absolute -left-[31px] top-5 w-4 h-4 rounded-full bg-cyan-400 ring-4 ring-slate-950 flex items-center justify-center">
                  <div className="w-1.5 h-1.5 rounded-full bg-slate-950" />
                </div>

                <div className="flex items-center justify-between border-b border-gray-800 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-cyan-400 bg-cyan-950 px-2 py-0.5 rounded">
                      Index #{entry.index}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono text-purple-400">
                      <Cpu className="w-3 h-3" /> Algorand Box Entry
                    </span>
                  </div>
                  <span className="text-xs text-gray-400 font-mono">
                    {new Date(Number(entry.timestamp) * 1000).toLocaleString()}
                  </span>
                </div>

                <div className="flex flex-col gap-1">
                  <span className="text-xs font-bold text-white">Action Reason:</span>
                  <p className="text-xs text-gray-300">{entry.actionReason}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <HashDisplay hash={entry.fromCustodian} label="From Custodian Address" truncateLength={10} />
                  <HashDisplay hash={entry.toCustodian} label="To Custodian Address" truncateLength={10} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
