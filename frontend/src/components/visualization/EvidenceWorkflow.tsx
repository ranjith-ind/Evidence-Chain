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
  num: number
  title: string
  subtitle: string
  icon: React.ComponentType<{ className?: string }>
}

interface EvidenceWorkflowProps {
  activeStep?: WorkflowStepKey
  autoPlay?: boolean
  className?: string
}

const STEPS: StepDef[] = [
  { key: 'upload', num: 1, title: 'UPLOAD', subtitle: 'File Ingestion', icon: UploadCloud },
  { key: 'sha256', num: 2, title: 'SHA-256', subtitle: 'Fingerprint', icon: Fingerprint },
  { key: 'ipfs', num: 3, title: 'IPFS', subtitle: 'Content Pinning', icon: HardDrive },
  { key: 'blockchain', num: 4, title: 'BLOCKCHAIN', subtitle: 'App #1027 Anchor', icon: Cpu },
  { key: 'evidence-id', num: 5, title: 'EVIDENCE ID', subtitle: 'Unique Identity', icon: FileKey },
  { key: 'verify', num: 6, title: 'VERIFY (x402)', subtitle: 'Cryptographic Check', icon: ShieldCheck },
  { key: 'compare', num: 7, title: 'HASH COMPARE', subtitle: 'On-Chain Digest', icon: GitCompare },
  { key: 'report', num: 8, title: 'REPORT', subtitle: 'Integrity Report', icon: FileCheck2 },
]

export const EvidenceWorkflow: React.FC<EvidenceWorkflowProps> = ({
  activeStep: controlledActiveStep,
  autoPlay = true,
  className = '',
}) => {
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0)

  // Handle AutoPlay Looper Cycle (16-20 seconds total)
  useEffect(() => {
    if (!autoPlay || controlledActiveStep) return

    const interval = setInterval(() => {
      setCurrentStepIndex((prev) => {
        if (prev >= STEPS.length - 1) {
          // Pause at REPORT then reset gracefully
          return 0
        }
          return prev + 1
      })
    }, 2200)

    return () => clearInterval(interval)
  }, [autoPlay, controlledActiveStep])

  // Sync controlled active step if provided
  useEffect(() => {
    if (controlledActiveStep) {
      const idx = STEPS.findIndex((s) => s.key === controlledActiveStep)
      if (idx !== -1) setCurrentStepIndex(idx)
    }
  }, [controlledActiveStep])

  return (
    <div className={`w-full bg-ec-deepNavy border border-ec-navy/80 rounded-lg p-6 shadow-inner font-sans select-none overflow-hidden ${className}`}>
      {/* Visual Section Header */}
      <div className="flex items-center justify-between mb-6 border-b border-ec-navy/60 pb-3">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
          <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
            Cryptographic Evidence Lifecycle Workflow
          </h3>
        </div>

        <span className="text-[10px] font-mono text-ec-tealSlate bg-ec-navySecondary px-2.5 py-1 rounded border border-ec-navy">
          {autoPlay ? '● AUTOMATED BLUEPRINT SIMULATION' : '● REAL INGESTION TELEMETRY'}
        </span>
      </div>

      {/* Horizontal Flow for Desktop / Tablet */}
      <div className="hidden md:flex items-center justify-between relative py-4">
        {STEPS.map((step, idx) => {
          const Icon = step.icon
          const isCompleted = idx < currentStepIndex
          const isActive = idx === currentStepIndex

          return (
            <React.Fragment key={step.key}>
              {/* Step Node Card */}
              <div className="flex flex-col items-center gap-2 relative z-10 group">
                <div
                  className={`w-12 h-12 rounded-lg flex items-center justify-center border transition-all duration-300 relative ${
                    isActive
                      ? 'bg-ec-navy border-ec-tealSlate text-white scale-110 shadow-lg shadow-ec-teal/30 ring-2 ring-ec-teal/40'
                      : isCompleted
                      ? 'bg-ec-navySecondary border-emerald-500/60 text-emerald-300 shadow-sm'
                      : 'bg-ec-navySecondary/60 border-ec-navy/80 text-slate-500'
                  }`}
                >
                  <Icon className={`w-5 h-5 ${isActive ? 'text-ec-light animate-pulse' : isCompleted ? 'text-emerald-400' : 'text-slate-500'}`} />

                  {/* Completed Checkmark Badge */}
                  {isCompleted && (
                    <span className="absolute -top-1 -right-1 bg-emerald-950 border border-emerald-400 rounded-full p-0.5 shadow">
                      <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                    </span>
                  )}

                  {/* Active Traveling Energy Particle Signal */}
                  {isActive && (
                    <span className="absolute inset-0 rounded-lg border-2 border-ec-tealSlate animate-ping opacity-30 pointer-events-none" />
                  )}
                </div>

                <div className="flex flex-col items-center text-center">
                  <span className={`text-[10px] font-mono font-bold uppercase tracking-wider ${
                    isActive ? 'text-white' : isCompleted ? 'text-emerald-300' : 'text-slate-500'
                  }`}>
                    {step.num}. {step.title}
                  </span>
                  <span className="text-[9px] font-mono text-ec-tealSlate">
                    {step.subtitle}
                  </span>
                </div>
              </div>

              {/* Connector Path Segment between Nodes */}
              {idx < STEPS.length - 1 && (
                <div className="flex-1 h-0.5 relative mx-1 self-center -mt-6">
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

      {/* Vertical Flow for Mobile Screens */}
      <div className="flex md:hidden flex-col gap-4 relative pl-4 border-l-2 border-ec-navy">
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
                <span className={`text-xs font-mono font-bold ${isActive ? 'text-white' : 'text-slate-400'}`}>
                  {step.num}. {step.title} {isCompleted && '✓'}
                </span>
                <span className="text-[10px] text-ec-tealSlate">{step.subtitle}</span>
              </div>
            </div>
          )
        })}
      </div>

      {/* Climax Footer Status Indicator */}
      <div className="mt-4 border-t border-ec-navy/60 pt-3 flex items-center justify-between font-mono text-[11px]">
        <span className="text-slate-400">Current Step:</span>
        <span className="text-emerald-400 font-bold flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5" />
          {currentStepIndex === STEPS.length - 1 ? '✓ INTEGRITY REPORT READY' : `STEP ${currentStepIndex + 1}: ${STEPS[currentStepIndex].title}`}
        </span>
      </div>
    </div>
  )
}
