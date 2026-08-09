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
    <div
      style={{ background: 'rgba(24,27,30,0.60)', backdropFilter: 'blur(10px)' }}
      className={`w-full border border-[#30353A] rounded-lg p-6 shadow-xl font-sans select-none overflow-hidden ${className}`}
    >
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6 border-b border-[#30353A] pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#49C995] animate-pulse" />
            <h2 className="text-sm font-bold text-[#F7F7F5] uppercase tracking-wider font-mono">
              EVIDENCE LIFECYCLE
            </h2>
          </div>
          <p className="text-xs text-[#9CA1A5] mt-0.5 font-sans">
            From evidence intake to cryptographic verification
          </p>
        </div>

        <span className="text-[10px] font-mono text-[#D5D9DC] bg-[#181B1E] px-3 py-1 rounded border border-[#30353A] font-semibold self-start sm:self-auto">
          8-STAGE INTEGRITY PIPELINE
        </span>
      </div>

      {/* Desktop Horizontal Sequence */}
      <div className="hidden lg:flex items-start justify-between relative py-2">
        {STEPS.map((step, idx) => {
          const Icon = step.icon
          const isCompleted = idx < currentStepIndex
          const isActive = idx === currentStepIndex

          return (
            <React.Fragment key={step.key}>
              <div className="flex flex-col items-center gap-2 relative z-10 w-28 group">
                <div
                  className={`w-12 h-12 rounded-lg flex items-center justify-center border transition-all duration-300 relative ${
                    isActive
                      ? 'bg-[#181B1E] border-[#D5D9DC] text-[#F7F7F5] scale-105 shadow-lg shadow-[#D5D9DC]/20 ring-2 ring-[#D5D9DC]/30'
                      : isCompleted
                      ? 'bg-[#181B1E] border-[#49C995]/70 text-[#49C995] shadow-sm'
                      : 'bg-[#111315]/80 border-[#30353A] text-[#9CA1A5]'
                  }`}
                >
                  <Icon className={`w-5 h-5 ${isActive ? 'text-[#F7F7F5] animate-pulse' : isCompleted ? 'text-[#49C995]' : 'text-[#9CA1A5]'}`} />

                  {step.badge && (
                    <span className="absolute -top-2 -left-2 bg-[#181B1E] text-[#D5D9DC] font-mono text-[9px] font-bold px-1.5 py-0.2 rounded border border-[#30353A]">
                      {step.badge}
                    </span>
                  )}

                  {isCompleted && (
                    <span className="absolute -top-1.5 -right-1.5 bg-[#111315] border border-[#49C995] rounded-full p-0.5 shadow">
                      <CheckCircle2 className="w-3 h-3 text-[#49C995]" />
                    </span>
                  )}

                  {isActive && (
                    <span className="absolute inset-0 rounded-lg border-2 border-[#D5D9DC] animate-ping opacity-30 pointer-events-none" />
                  )}
                </div>

                <div className="flex flex-col items-center text-center">
                  <span className={`text-[11px] font-mono font-bold uppercase tracking-wider ${
                    isActive ? 'text-[#F7F7F5]' : isCompleted ? 'text-[#49C995]' : 'text-[#9CA1A5]'
                  }`}>
                    {step.numStr} — {step.title}
                  </span>
                  <span className="text-[10px] text-[#9CA1A5] mt-0.5 leading-tight font-sans">
                    {step.desc}
                  </span>
                </div>
              </div>

              {idx < STEPS.length - 1 && (
                <div className="flex-1 h-0.5 relative mx-1 self-center mt-6">
                  <div className={`w-full h-full transition-colors duration-300 ${
                    idx < currentStepIndex ? 'bg-[#49C995]/70' : 'bg-[#30353A]'
                  }`} />

                  {idx === currentStepIndex && (
                    <div className="absolute top-1/2 -translate-y-1/2 left-0 w-full h-full flex items-center">
                      <div className="w-2.5 h-2.5 rounded-full bg-[#D5D9DC] shadow-[0_0_8px_#D5D9DC] animate-[travel_2.2s_linear_infinite]" />
                    </div>
                  )}
                </div>
              )}
            </React.Fragment>
          )
        })}
      </div>

      {/* Tablet 4x2 Grid */}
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
                  ? 'bg-[#181B1E] border-[#D5D9DC] text-[#F7F7F5]'
                  : isCompleted
                  ? 'bg-[#181B1E] border-[#49C995]/50 text-[#F7F7F5]'
                  : 'bg-[#111315]/80 border-[#30353A] text-[#9CA1A5]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-[#F7F7F5]">{step.numStr} {step.title}</span>
                <Icon className="w-4 h-4 text-[#D5D9DC]" />
              </div>
              <span className="text-[11px] text-[#9CA1A5]">{step.desc}</span>
            </div>
          )
        })}
      </div>

      {/* Mobile Vertical Flow */}
      <div className="flex sm:hidden flex-col gap-3 relative pl-4 border-l-2 border-[#30353A] py-2">
        {STEPS.map((step, idx) => {
          const Icon = step.icon
          const isCompleted = idx < currentStepIndex
          const isActive = idx === currentStepIndex

          return (
            <div key={step.key} className="flex items-center gap-3 relative">
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center border transition-all ${
                  isActive
                    ? 'bg-[#181B1E] border-[#D5D9DC] text-[#F7F7F5]'
                    : isCompleted
                    ? 'bg-[#181B1E] border-[#49C995]/60 text-[#49C995]'
                    : 'bg-[#111315]/80 border-[#30353A] text-[#9CA1A5]'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <div className="flex flex-col">
                <span className={`text-xs font-mono font-bold ${isActive ? 'text-[#F7F7F5]' : 'text-[#9CA1A5]'}`}>
                  {step.numStr} — {step.title} {isCompleted && '✓'}
                </span>
                <span className="text-[11px] text-[#9CA1A5]">{step.desc}</span>
              </div>
            </div>
          )
        })}
      </div>

      {/* Footer Status */}
      <div className="mt-4 border-t border-[#30353A] pt-3 flex items-center justify-between font-mono text-[11px]">
        <span className="text-[#9CA1A5]">Pipeline Progression:</span>
        <span className="text-[#49C995] font-bold flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5" />
          {currentStepIndex === STEPS.length - 1 ? '✓ INTEGRITY REPORT READY' : `STAGE ${STEPS[currentStepIndex].numStr}: ${STEPS[currentStepIndex].title}`}
        </span>
      </div>
    </div>
  )
}
