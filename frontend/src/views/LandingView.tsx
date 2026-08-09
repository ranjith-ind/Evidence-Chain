import React from 'react'
import { Link } from 'react-router-dom'
import { Shield, Lock, FileCheck, Database, ArrowRight, CheckCircle2, Cpu } from 'lucide-react'

export const LandingView: React.FC = () => {
  return (
    <div className="max-w-6xl mx-auto px-4 py-12 flex flex-col items-center text-center gap-12">
      {/* Hero Header */}
      <div className="flex flex-col items-center gap-4 max-w-3xl">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs font-mono">
          <Cpu className="w-3.5 h-3.5" />
          <span>GENESISX FORENSICS • ALGORAND BLOCKCHAIN ANCHOR</span>
        </div>
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
          Blockchain-Powered Digital Evidence Integrity & Protection
        </h1>
        <p className="text-base sm:text-lg text-gray-300 leading-relaxed">
          EvidenceChain establishes an immutable, cryptographic chain of custody for digital evidence by pairing Node.js SHA-256 hashing, IPFS decentralized file storage, and Algorand smart contracts.
        </p>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap justify-center gap-4">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm transition-all shadow-lg shadow-cyan-500/25"
        >
          <span>Open Dashboard</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
        <Link
          to="/evidence/upload"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-surface-card hover:bg-surface-hover text-white border border-gray-700 font-semibold text-sm transition-all"
        >
          <Lock className="w-4 h-4 text-cyan-400" />
          <span>Upload Evidence</span>
        </Link>
        <Link
          to="/evidence/verify"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-surface-card hover:bg-surface-hover text-emerald-400 border border-emerald-500/40 font-semibold text-sm transition-all"
        >
          <FileCheck className="w-4 h-4 text-emerald-400" />
          <span>Verify Evidence</span>
        </Link>
      </div>

      {/* Core Workflow Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left w-full mt-4">
        <div className="glass-card p-6 rounded-2xl flex flex-col gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <Lock className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-white">1. SHA-256 Hashing</h3>
          <p className="text-xs text-gray-400 leading-relaxed">
            Calculates deterministic SHA-256 hash digests directly from binary evidence bytes on the server before storage.
          </p>
        </div>

        <div className="glass-card p-6 rounded-2xl flex flex-col gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Database className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-white">2. IPFS Storage</h3>
          <p className="text-xs text-gray-400 leading-relaxed">
            Uploads binary payloads to IPFS, generating immutable Content Identifiers (CIDs) addressed by data content.
          </p>
        </div>

        <div className="glass-card p-6 rounded-2xl flex flex-col gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400">
            <Shield className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-white">3. Algorand Anchor</h3>
          <p className="text-xs text-gray-400 leading-relaxed">
            Registers evidence hash and IPFS CID on Algorand App #1027 with box storage for verifiable custody management.
          </p>
        </div>
      </div>

      {/* Key Guarantees */}
      <div className="glass-panel p-8 rounded-2xl w-full flex flex-col sm:flex-row items-center justify-around gap-6 border-cyan-500/20">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span className="text-sm font-semibold text-gray-200">Zero Binary Storage on Blockchain</span>
        </div>
        <div className="flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span className="text-sm font-semibold text-gray-200">Read-Only Hash Verification</span>
        </div>
        <div className="flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span className="text-sm font-semibold text-gray-200">On-Chain Custody Audit Trail</span>
        </div>
      </div>
    </div>
  )
}
