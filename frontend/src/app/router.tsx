import { createBrowserRouter, Navigate } from 'react-router-dom'
import { Navbar } from '../components/common/Navbar'
import { LandingView } from '../views/LandingView'
import { DashboardView } from '../views/DashboardView'
import { CasesListView } from '../views/CasesListView'
import { CreateCaseView } from '../views/CreateCaseView'
import { CaseDetailsView } from '../views/CaseDetailsView'
import { UploadEvidenceView } from '../views/UploadEvidenceView'
import { EvidenceExplorerView } from '../views/EvidenceExplorerView'
import { EvidenceDetailsHeroView } from '../views/EvidenceDetailsHeroView'
import { EvidenceVerifyView } from '../views/EvidenceVerifyView'
import { CustodyTimelineView } from '../views/CustodyTimelineView'
import { Outlet } from 'react-router-dom'

const Layout = () => (
  <div className="min-h-screen bg-background flex flex-col">
    <Navbar />
    <main className="flex-1">
      <Outlet />
    </main>
    <footer className="glass-panel border-t border-gray-800/80 py-6 mt-12 text-center text-xs text-gray-500 font-mono">
      EvidenceChain Platform • Powered by Algorand Blockchain & IPFS • GenesisX Hackathon
    </footer>
  </div>
)

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <LandingView /> },
      { path: 'dashboard', element: <DashboardView /> },
      { path: 'cases', element: <CasesListView /> },
      { path: 'cases/new', element: <CreateCaseView /> },
      { path: 'cases/:caseId', element: <CaseDetailsView /> },
      { path: 'evidence/upload', element: <UploadEvidenceView /> },
      { path: 'evidence/explorer', element: <EvidenceExplorerView /> },
      { path: 'evidence/:evidenceId', element: <EvidenceDetailsHeroView /> },
      { path: 'evidence/:evidenceId/custody', element: <CustodyTimelineView /> },
      { path: 'evidence/verify', element: <EvidenceVerifyView /> },
      { path: '*', element: <Navigate to="/dashboard" replace /> },
    ],
  },
])
