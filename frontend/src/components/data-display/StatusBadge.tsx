import React from 'react'
import { ShieldCheck, Clock, CheckCircle2, AlertTriangle, FolderKanban } from 'lucide-react'

interface StatusBadgeProps {
  status: 'REGISTERED' | 'PREPARED' | 'AUTHENTIC' | 'TAMPERED' | 'OPEN' | 'ACTIVE' | 'CLOSED' | string
  className?: string
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className = '' }) => {
  switch (status) {
    case 'REGISTERED':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-mono font-semibold bg-emerald-950/80 text-emerald-300 border border-emerald-500/40 ${className}`}
        >
          <ShieldCheck className="w-3 h-3 text-emerald-400" />
          REGISTERED
        </span>
      )
    case 'PREPARED':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-mono font-semibold bg-amber-950/80 text-amber-300 border border-amber-500/40 ${className}`}
        >
          <Clock className="w-3 h-3 text-amber-400" />
          PREPARED
        </span>
      )
    case 'AUTHENTIC':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-mono font-semibold bg-emerald-950/90 text-emerald-200 border border-emerald-400/60 shadow-sm ${className}`}
        >
          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
          AUTHENTIC
        </span>
      )
    case 'TAMPERED':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-mono font-semibold bg-rose-950/90 text-rose-200 border border-rose-500/60 shadow-sm ${className}`}
        >
          <AlertTriangle className="w-3 h-3 text-rose-400" />
          TAMPERED
        </span>
      )
    case 'OPEN':
    case 'ACTIVE':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-mono font-semibold bg-ec-navy text-ec-light border border-ec-tealSlate/40 ${className}`}
        >
          <FolderKanban className="w-3 h-3 text-ec-tealSlate" />
          {status}
        </span>
      )
    default:
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-mono font-medium bg-ec-navySecondary text-slate-300 border border-ec-navy ${className}`}
        >
          {status}
        </span>
      )
  }
}
