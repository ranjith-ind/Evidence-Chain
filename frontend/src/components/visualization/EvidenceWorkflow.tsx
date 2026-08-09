import React, { useState, useEffect } from 'react'
import {
  UploadCloud,
  Fingerprint,
  HardDrive,
  Cpu,
  FileKey,
  ShieldCheck,
  GitCompare,
  FileCheck2,
  CheckCircle2,
} from 'lucide-react'

export type WorkflowStepKey =
  | 'upload'
  | 'sha256'
  | 'ipfs'
  | 'blockchain'
  | 'evidence-id'
  | 'verify'
  | 'compare'
  | 'report'

interface StepDef {
  key: WorkflowStepKey
  numStr: string
  title: string
  subtitle: string
  desc: string
  icon: React.ComponentType<{ className?: string }>
  badge?: string
}

interface EvidenceWorkflowProps {
  activeStep?: WorkflowStepKey
  autoPlay?: boolean
  className?: string
}

const STEPS: StepDef[] = [
  {
    key: 'upload',
    numStr: '01',
    title: 'UPLOAD',
    subtitle: 'File Ingestion',
    desc: 'Evidence file received',
    icon: UploadCloud,
  },
  {
    key: 'sha256',
    numStr: '02',
    title: 'SHA-256',
    subtitle: 'Fingerprint',
    desc: 'Cryptographic fingerprint generated',
    icon: Fingerprint,
  },
  {
    key: 'ipfs',
    numStr: '03',
    title: 'IPFS',
    subtitle: 'Decentralized evidence storage',
    desc: 'Evidence payload stored on decentralized storage',
    icon: HardDrive,
  },
  {
    key: 'blockchain',
    numStr: '04',
    title: 'ALGORAND',
    subtitle: 'EvidenceRegistry · App #1027',
    desc: 'Integrity hash anchored on Algorand',
    icon: Cpu,
  },
  {
    key: 'evidence-id',
    numStr: '05',
    title: 'EVIDENCE ID',
    subtitle: 'EVD-2026-001',
    desc: 'Unique evidence identity established',
    icon: FileKey,
  },
  {
    key: 'verify',
    numStr: '06',
    title: 'VERIFY',
    subtitle: 'Cryptographic check',
    desc: 'Candidate evidence submitted for verification',
    icon: ShieldCheck,
    badge: 'x402',
  },
  {
    key: 'compare',
    numStr: '07',
    title: 'HASH COMPARE',
    subtitle: '8f43...91c2 VS 8f43...91c2',
    desc: 'Candidate hash compared with registered hash',
    icon: GitCompare,
  },
  {
    key: 'report',
    numStr: '08',
    title: 'REPORT',
    subtitle: 'Integrity result generated',
    desc: 'INTEGRITY REPORT READY',
    icon: FileCheck2,
  },
]

export const EvidenceWorkflow: React.FC<EvidenceWorkflowProps> = ({
  activeStep: controlledActiveStep,
  autoPlay = true,
  className = '',
}) => {
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0)

  // Handle AutoPlay Looper Cycle (16-20 seconds total cycle)
  useEffect(() => {
    if (!autoPlay || controlledActiveStep) return

    const interval = setInterval(() => {
      setCurrentStepIndex((prev) => {
        if (prev >= STEPS.length - 1) {
          return 0
        }
        return prev + 1
      })
    }, 2200)

    return () => clearInterval(interval)
  }, [autoPlay, controlledActiveStep])

  useEffect(() => {
    if (controlledActiveStep) {
      const idx = STEPS.findIndex((s) => s.key === controlledActiveStep)
      if (idx !== -1) setCurrentStepIndex(idx)
    }
  }, [controlledActiveStep])

  return (
    <div className={`w-full bg-ec-deepNavy border border-ec-navy/80 rounded-lg p-6 shadow-xl font-sans select-none overflow-hidden ${className}`}>
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6 border-b border-ec-navy/60 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <h2 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
              EVIDENCE LIFECYCLE
            </h2>
          </div>
          <p className="text-xs text-ec-tealSlate mt-0.5 font-sans">
            From evidence intake to cryptographic verification
          </p>
        </div>

        <span className="text-[10px] font-mono text-ec-light bg-ec-navy px-3 py-1 rounded border border-ec-teal/40 font-semibold self-start sm:self-auto">
          8-STAGE INTEGRITY PIPELINE
        </span>
      </div>

      {/* Horizontal Flow for Desktop */}
      <div className="hidden lg:flex items-start justify-between relative py-2">
        {STEPS.map((step, idx) => {
          const Icon = step.icon
          const isCompleted = idx < currentStepIndex
          const isActive = idx === currentStepIndex

          return (
            <React.Fragment key={step.key}>
              {/* Step Node Box */}
              <div className="flex flex-col items-center gap-2 relative z-10 w-28 group">
                <div
                  className={`w-12 h-12 rounded-lg flex items-center justify-center border transition-all duration-300 relative ${
                    isActive
                      ? 'bg-ec-navy border-ec-tealSlate text-white scale-105 shadow-lg shadow-ec-teal/30 ring-2 ring-ec-teal/40'
                      : isCompleted
                      ? 'bg-ec-navySecondary border-emerald-500/60 text-emerald-300 shadow-sm'
                      : 'bg-ec-navySecondary/60 border-ec-navy/80 text-slate-500'
                  }`}
                >
                  <Icon className={`w-5 h-5 ${isActive ? 'text-ec-light animate-pulse' : isCompleted ? 'text-emerald-400' : 'text-slate-500'}`} />

                  {/* Optional x402 badge */}
                  {step.badge && (
                    <span className="absolute -top-2 -left-2 bg-ec-teal text-white font-mono text-[9px] font-bold px-1.5 py-0.2 rounded border border-ec-tealSlate">
                      {step.badge}
                    </span>
                  )}

                  {/* Completed Checkmark */}
                  {isCompleted && (
                    <span className="absolute -top-1.5 -right-1.5 bg-emerald-950 border border-emerald-400 rounded-full p-0.5 shadow">
                      <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                    </span>
                  )}

                  {/* Active Traveling Energy Ring */}
                  {isActive && (
                    <span className="absolute inset-0 rounded-lg border-2 border-ec-tealSlate animate-ping opacity-30 pointer-events-none" />
                  )}
                </div>

                <div className="flex flex-col items-center text-center">
                  <span className={`text-[11px] font-mono font-bold uppercase tracking-wider ${
                    isActive ? 'text-white' : isCompleted ? 'text-emerald-300' : 'text-slate-400'
                  }`}>
                    {step.numStr} — {step.title}
                  </span>
                  <span className="text-[10px] text-ec-tealSlate mt-0.5 leading-tight font-sans">
                    {step.desc}
                  </span>
                </div>
              </div>

              {/* Connector Path Segment between Nodes */}
              {idx < STEPS.length - 1 && (
                <div className="flex-1 h-0.5 relative mx-1 self-center mt-6">
                  {/* Background Base Line */}
                  <div className={`w-full h-full transition-colors duration-300 ${
                    idx < currentStepIndex ? 'bg-emerald-500/60' : 'bg-ec-navy'
                  }`} />

                  {/* Active Traveling Pulse Dot Signal */}
                  {idx === currentStepIndex && (
                    <div className="absolute top-1/2 -translate-y-1/2 left-0 w-full h-full flex items-center">
                      <div className="w-2.5 h-2.5 rounded-full bg-ec-tealSlate shadow-[0_0_8px_#5E858F] animate-[travel_2.2s_linear_infinite]" />
                    </div>
                  )}
                </div>
              )}
            </React.Fragment>
          )
        })}
      </div>

      {/* Tablet Layout (4 x 2 Grid) */}
      <div className="hidden sm:grid lg:hidden grid-cols-4 gap-4 py-2">
        {STEPS.map((step, idx) => {
          const Icon = step.icon
          const isCompleted = idx < currentStepIndex
          const isActive = idx === currentStepIndex

          return (
            <div
              key={step.key}
              className={`p-3 rounded-lg border flex flex-col gap-2 ${
                isActive
                  ? 'bg-ec-navy border-ec-tealSlate text-white'
                  : isCompleted
                  ? 'bg-ec-navySecondary border-emerald-500/40 text-slate-200'
                  : 'bg-ec-navySecondary/60 border-ec-navy/80 text-slate-400'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-ec-light">{step.numStr} {step.title}</span>
                <Icon className="w-4 h-4 text-ec-tealSlate" />
              </div>
              <span className="text-[11px] text-slate-300">{step.desc}</span>
            </div>
          )
        })}
      </div>

      {/* Mobile Vertical Layout */}
      <div className="flex sm:hidden flex-col gap-3 relative pl-4 border-l-2 border-ec-navy py-2">
        {STEPS.map((step, idx) => {
          const Icon = step.icon
          const isCompleted = idx < currentStepIndex
          const isActive = idx === currentStepIndex

          return (
            <div key={step.key} className="flex items-center gap-3 relative">
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center border transition-all ${
                  isActive
                    ? 'bg-ec-navy border-ec-tealSlate text-white'
                    : isCompleted
                    ? 'bg-ec-navySecondary border-emerald-500/60 text-emerald-300'
                    : 'bg-ec-navySecondary/60 border-ec-navy/80 text-slate-500'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <div className="flex flex-col">
                <span className={`text-xs font-mono font-bold ${isActive ? 'text-white' : 'text-slate-300'}`}>
                  {step.numStr} — {step.title} {isCompleted && '✓'}
                </span>
                <span className="text-[11px] text-ec-tealSlate">{step.desc}</span>
              </div>
            </div>
          )
        })}
      </div>

      {/* Climax Footer Status Indicator */}
      <div className="mt-4 border-t border-ec-navy/60 pt-3 flex items-center justify-between font-mono text-[11px]">
        <span className="text-slate-400">Pipeline Progression:</span>
        <span className="text-emerald-400 font-bold flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5" />
          {currentStepIndex === STEPS.length - 1 ? '✓ INTEGRITY REPORT READY' : `STAGE ${STEPS[currentStepIndex].numStr}: ${STEPS[currentStepIndex].title}`}
        </span>
      </div>
    </div>
  )
}
