import { createBrowserRouter, Navigate } from 'react-router-dom'
import { AppLayout } from '../components/layout/AppLayout'
import { DashboardView } from '../views/DashboardView'
import { CasesListView } from '../views/CasesListView'
import { CreateCaseView } from '../views/CreateCaseView'
import { CaseDetailsView } from '../views/CaseDetailsView'
import { UploadEvidenceView } from '../views/UploadEvidenceView'
import { EvidenceExplorerView } from '../views/EvidenceExplorerView'
import { EvidenceDetailsHeroView } from '../views/EvidenceDetailsHeroView'
import { EvidenceVerifyView } from '../views/EvidenceVerifyView'
import { CustodyTimelineView } from '../views/CustodyTimelineView'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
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
