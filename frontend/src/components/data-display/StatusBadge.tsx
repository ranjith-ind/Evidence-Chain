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
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-mono font-semibold bg-[#49C995]/15 text-[#49C995] border border-[#49C995]/40 ${className}`}
        >
          <ShieldCheck className="w-3 h-3 text-[#49C995]" />
          REGISTERED
        </span>
      )
    case 'PREPARED':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-mono font-semibold bg-[#E4B94E]/15 text-[#E4B94E] border border-[#E4B94E]/40 ${className}`}
        >
          <Clock className="w-3 h-3 text-[#E4B94E]" />
          PREPARED
        </span>
      )
    case 'AUTHENTIC':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-mono font-semibold bg-[#49C995]/20 text-[#49C995] border border-[#49C995]/50 shadow-sm ${className}`}
        >
          <CheckCircle2 className="w-3 h-3 text-[#49C995]" />
          AUTHENTIC
        </span>
      )
    case 'TAMPERED':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-mono font-semibold bg-[#E96B7A]/20 text-[#E96B7A] border border-[#E96B7A]/50 shadow-sm ${className}`}
        >
          <AlertTriangle className="w-3 h-3 text-[#E96B7A]" />
          TAMPERED
        </span>
      )
    case 'OPEN':
    case 'ACTIVE':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-mono font-semibold bg-[#181B1E] text-[#F7F7F5] border border-[#30353A] ${className}`}
        >
          <FolderKanban className="w-3 h-3 text-[#D5D9DC]" />
          {status}
        </span>
      )
    default:
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-mono font-medium bg-[#181B1E] text-[#9CA1A5] border border-[#30353A] ${className}`}
        >
          {status}
        </span>
      )
  }
}
