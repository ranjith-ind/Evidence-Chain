import React, { useState } from 'react'
import { Copy, Check } from 'lucide-react'

interface HashDisplayProps {
  hash: string
  label?: string
  truncateLength?: number
  className?: string
  lightMode?: boolean
}

export const HashDisplay: React.FC<HashDisplayProps> = ({
  hash,
  label,
  truncateLength = 12,
  className = '',
  lightMode = false,
}) => {
  const [copied, setCopied] = useState(false)

  const formattedHash =
    hash.length > truncateLength * 2
      ? `${hash.slice(0, truncateLength)}...${hash.slice(-truncateLength)}`
      : hash

  const handleCopy = () => {
    navigator.clipboard.writeText(hash)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      {label && (
        <span
          className={`text-[10px] font-mono font-semibold uppercase tracking-wider ${
            lightMode ? 'text-ec-textMuted' : 'text-ec-tealSlate'
          }`}
        >
          {label}
        </span>
      )}
      <div
        className={`flex items-center justify-between gap-2 border rounded px-2.5 py-1.5 font-mono text-xs group ${
          lightMode
            ? 'bg-ec-light border-ec-teal/30 text-ec-navy font-semibold'
            : 'bg-ec-deepNavy border-ec-navy/80 text-ec-light'
        }`}
      >
        <span className="truncate select-all" title={hash}>
          {formattedHash}
        </span>
        <button
          onClick={handleCopy}
          type="button"
          className={`p-1 transition-colors rounded ${
            lightMode ? 'text-ec-teal hover:text-ec-navy hover:bg-ec-teal/20' : 'text-slate-400 hover:text-white hover:bg-ec-navy'
          }`}
          title="Copy full hash to clipboard"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  )
}
