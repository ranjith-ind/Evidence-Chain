import React from 'react'
import { useParams, Link } from 'react-router-dom'
import { useCustodyTimeline } from '../hooks/useEvidenceChain'
import { HashDisplay } from '../components/data-display/HashDisplay'
import { ArrowLeft, History, Cpu } from 'lucide-react'

export const CustodyTimelineView: React.FC = () => {
  const { evidenceId } = useParams<{ evidenceId: string }>()
  const { data: timelineData, isLoading } = useCustodyTimeline(evidenceId || '')

  if (isLoading) {
    return <div className="p-8 text-center text-xs text-slate-400 font-mono max-w-4xl mx-auto">Loading chain of custody timeline...</div>
  }

  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto font-sans">
      <Link
        to={`/evidence/${evidenceId}`}
        className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-sky-400 font-mono"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to Evidence Showcase Record</span>
      </Link>

      <div className="forensic-panel">
        <div className="forensic-panel-header">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-sky-400" />
            <span>Chain of Custody Audit Trail</span>
          </div>
          <span className="font-mono text-[11px] text-slate-400">
            {timelineData?.custodyCount ?? 0} Box Events Recorded
          </span>
        </div>

        <div className="p-6 flex flex-col gap-6">
          <div className="flex flex-col gap-1 border-b border-slate-800 pb-3">
            <span className="text-[10px] font-mono uppercase text-slate-400">Target Asset</span>
            <span className="text-sm font-mono font-bold text-sky-400">{evidenceId}</span>
          </div>

          {!timelineData || timelineData.timeline.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400 font-mono">
              No custody transitions recorded on-chain yet.
            </div>
          ) : (
            <div className="flex flex-col gap-4 relative pl-6 border-l-2 border-slate-800 ml-2">
              {timelineData.timeline.map((entry, idx) => (
                <div key={idx} className="forensic-card flex flex-col gap-2 relative">
                  <div className="absolute -left-[27px] top-4 w-3 h-3 rounded-full bg-sky-400 ring-4 ring-background" />

                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-sky-400 bg-sky-950 px-2 py-0.5 rounded">
                        Index #{entry.index}
                      </span>
                      <span className="text-[10px] font-mono text-purple-400 flex items-center gap-1">
                        <Cpu className="w-3 h-3" /> Algorand Box Entry
                      </span>
                    </div>
                    <span className="text-xs text-slate-400 font-mono">
                      {new Date(Number(entry.timestamp) * 1000).toLocaleString()}
                    </span>
                  </div>

                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-mono uppercase text-slate-400">Action Reason</span>
                    <p className="text-xs text-slate-200">{entry.actionReason}</p>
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
    </div>
  )
}
