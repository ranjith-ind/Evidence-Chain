import React, { useState } from 'react'
import { Copy, Check } from 'lucide-react'

interface HashDisplayProps {
  hash: string
  label?: string
  truncateLength?: number
  className?: string
}

export const HashDisplay: React.FC<HashDisplayProps> = ({
  hash,
  label,
  truncateLength = 12,
  className = '',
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
      {label && <span className="text-xs font-medium text-gray-400 uppercase tracking-wider">{label}</span>}
      <div className="flex items-center gap-2 bg-surface-card/90 border border-gray-800 rounded-lg px-3 py-1.5 font-mono text-xs text-cyan-300 shadow-inner group">
        <span className="truncate select-all" title={hash}>
          {formattedHash}
        </span>
        <button
          onClick={handleCopy}
          type="button"
          className="ml-auto p-1 text-gray-400 hover:text-cyan-400 transition-colors rounded hover:bg-gray-800"
          title="Copy full hash string to clipboard"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  )
}
