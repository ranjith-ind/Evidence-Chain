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
    <div className="max-w-2xl mx-auto px-4 py-8 flex flex-col gap-6">
      <Link to="/cases" className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-cyan-400">
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Cases</span>
      </Link>

      <div className="glass-panel p-8 rounded-2xl flex flex-col gap-6">
        <div className="flex items-center gap-3 border-b border-gray-800 pb-4">
          <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
            <FolderPlus className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Create Investigation Case</h1>
            <p className="text-xs text-gray-400">Open a new case record in PostgreSQL to group evidence</p>
          </div>
        </div>

        {errorMessage && (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider">
              Case Number (Unique) <span className="text-cyan-400">*</span>
            </label>
            <input
              type="text"
              value={caseNumber}
              onChange={(e) => setCaseNumber(e.target.value)}
              className="bg-surface-card border border-gray-800 rounded-xl px-4 py-2.5 font-mono text-sm text-white focus:outline-none focus:border-cyan-500"
              placeholder="e.g. CASE-2026-9042"
              required
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider">
              Case Title <span className="text-cyan-400">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="bg-surface-card border border-gray-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
              placeholder="e.g. Cyber Forensics Server Breach Investigation"
              required
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              className="bg-surface-card border border-gray-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
              placeholder="Add optional investigation notes, incident context, or background..."
            />
          </div>

          <div className="pt-4 flex justify-end gap-3 border-t border-gray-800">
            <Link
              to="/cases"
              className="px-4 py-2.5 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs font-semibold"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="px-6 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-bold text-xs shadow-md shadow-cyan-500/20"
            >
              {createMutation.isPending ? 'Creating Case...' : 'Create Case Record'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
