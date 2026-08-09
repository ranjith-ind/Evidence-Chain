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
            lightMode ? 'text-[#52606D]' : 'text-[#9CA1A5]'
          }`}
        >
          {label}
        </span>
      )}
      <div
        className={`flex items-center justify-between gap-2 border rounded px-2.5 py-1.5 font-mono text-xs group ${
          lightMode
            ? 'bg-[#EBF5F9] border-[#30353A]/30 text-[#111827] font-semibold'
            : 'bg-[#111315] border-[#30353A] text-[#D5D9DC]'
        }`}
      >
        <span className="truncate select-all" title={hash}>
          {formattedHash}
        </span>
        <button
          onClick={handleCopy}
          type="button"
          className={`p-1 transition-colors rounded ${
            lightMode
              ? 'text-[#52606D] hover:text-[#111827] hover:bg-[#30353A]/20'
              : 'text-[#9CA1A5] hover:text-[#F7F7F5] hover:bg-[#181B1E]'
          }`}
          title="Copy full hash to clipboard"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-[#49C995]" /> : <Copy className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  )
}
