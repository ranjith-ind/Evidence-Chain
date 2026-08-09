import React from 'react'
import { ShieldCheck, Clock, CheckCircle2, AlertTriangle } from 'lucide-react'

interface StatusBadgeProps {
  status: 'REGISTERED' | 'PREPARED' | 'AUTHENTIC' | 'TAMPERED' | string
  className?: string
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className = '' }) => {
  switch (status) {
    case 'REGISTERED':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 ${className}`}
        >
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          REGISTERED ON ALGORAND
        </span>
      )
    case 'PREPARED':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30 ${className}`}
        >
          <Clock className="w-3.5 h-3.5 text-amber-400" />
          PREPARED (PENDING)
        </span>
      )
    case 'AUTHENTIC':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 shadow-sm shadow-emerald-900/20 ${className}`}
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          AUTHENTIC (INTEGRITY MATCH)
        </span>
      )
    case 'TAMPERED':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/40 shadow-sm shadow-rose-900/20 ${className}`}
        >
          <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
          TAMPERED (HASH MISMATCH)
        </span>
      )
    default:
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-gray-800 text-gray-300 border border-gray-700 ${className}`}
        >
          {status}
        </span>
      )
  }
}
