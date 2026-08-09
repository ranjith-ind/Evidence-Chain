import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useCreateCaseMutation } from '../hooks/useEvidenceChain'
import { FolderPlus, ArrowLeft } from 'lucide-react'

export const CreateCaseView: React.FC = () => {
  const navigate = useNavigate()
  const createMutation = useCreateCaseMutation()

  const [caseNumber, setCaseNumber] = useState(`CASE-2026-${Math.floor(1000 + Math.random() * 9000)}`)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)

    if (!caseNumber.trim() || !title.trim()) {
      setErrorMessage('Case Number and Title are required.')
      return
    }

    try {
      const created = await createMutation.mutateAsync({
        caseNumber: caseNumber.trim(),
        title: title.trim(),
        description: description.trim() ? description.trim() : undefined,
      })
      navigate(`/cases/${created.id}`)
    } catch (err: any) {
      setErrorMessage(err.response?.data?.error || err.message || 'Failed to create case.')
    }
  }

  return (
    <div className="flex flex-col gap-6 max-w-2xl mx-auto font-sans">
      <Link to="/cases" className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-sky-400 font-mono">
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to Cases Registry</span>
      </Link>

      <div className="forensic-panel">
        <div className="forensic-panel-header">
          <div className="flex items-center gap-2">
            <FolderPlus className="w-4 h-4 text-sky-400" />
            <span>Open Investigation Case</span>
          </div>
        </div>

        <div className="p-6 flex flex-col gap-5">
          <p className="text-xs text-slate-400">
            Create a new investigation case record in PostgreSQL to group and organize digital evidence assets.
          </p>

          {errorMessage && (
            <div className="p-3.5 rounded bg-rose-950/80 border border-rose-500/40 text-rose-300 text-xs font-mono">
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-300 font-mono uppercase">
                Case Number (Unique) *
              </label>
              <input
                type="text"
                value={caseNumber}
                onChange={(e) => setCaseNumber(e.target.value)}
                placeholder="e.g. CASE-2026-9042"
                className="bg-slate-900 border border-slate-800 rounded px-3 py-2 font-mono text-xs text-white focus:outline-none focus:border-sky-500"
                required
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-300 font-mono uppercase">
                Case Title / Subject *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Cyber Forensics Server Intrusion Investigation"
                className="bg-slate-900 border border-slate-800 rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
                required
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-300 font-mono uppercase">Investigation Notes</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                placeholder="Add optional incident summary, investigation context, or scope..."
                className="bg-slate-900 border border-slate-800 rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="pt-3 flex justify-end gap-2 border-t border-slate-800">
              <Link to="/cases" className="px-3.5 py-1.5 rounded bg-slate-800 text-slate-300 text-xs font-medium">
                Cancel
              </Link>
              <button
                type="submit"
                disabled={createMutation.isPending}
                className="px-4 py-1.5 rounded bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-bold text-xs shadow-sm font-mono"
              >
                {createMutation.isPending ? 'Creating...' : 'Open Case Record'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
