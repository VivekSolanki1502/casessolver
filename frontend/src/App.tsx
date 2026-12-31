import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { PublicLayout } from './layouts/PublicLayout';
import { DashboardLayout } from './layouts/DashboardLayout';

// Pages
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { DashboardPage } from './pages/DashboardPage';
import { CreateCasePage } from './pages/CreateCasePage';
import { CaseDetailsPage } from './pages/CaseDetailsPage';
import { EvidencePage } from './pages/EvidencePage';
import { EvidenceGraphPage } from './pages/EvidenceGraphPage';
import { CaseReadinessPage } from './pages/CaseReadinessPage';
import { LegalResearchPage } from './pages/LegalResearchPage';
import { RelatedCasesPage } from './pages/RelatedCasesPage';
import { JudicialBriefPage } from './pages/JudicialBriefPage';
import { JudgeDashboardPage } from './pages/JudgeDashboardPage';
import { LawyerDashboardPage } from './pages/LawyerDashboardPage';
import { CourtStaffDashboardPage } from './pages/CourtStaffDashboardPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { AuditLogsPage } from './pages/AuditLogsPage';
import { NotFoundPage } from './pages/NotFoundPage';

export function App() {
  return (
    <BrowserRouter>
      <LanguageProvider>
        <AuthProvider>
          <Routes>
            {/* Public Routes */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<LandingPage />} />
              <Route path="/legal-library" element={<LegalResearchPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>

            {/* Authenticated Application Routes */}
            <Route element={<DashboardLayout />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/create-case" element={<CreateCasePage />} />
              <Route path="/cases/:caseId" element={<CaseDetailsPage />} />
              <Route path="/evidence" element={<EvidencePage />} />
              <Route path="/evidence-graph" element={<EvidenceGraphPage />} />
              <Route path="/cases/:caseId/evidence-graph" element={<CaseDetailsPage />} />
              <Route path="/readiness" element={<CaseReadinessPage />} />
              <Route path="/judicial-brief" element={<JudicialBriefPage />} />
              <Route path="/legal-research" element={<LegalResearchPage />} />
              <Route path="/related-cases" element={<RelatedCasesPage />} />
              <Route path="/judge-workspace" element={<JudgeDashboardPage />} />
              <Route path="/lawyer-workspace" element={<LawyerDashboardPage />} />
              <Route path="/court-staff" element={<CourtStaffDashboardPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/audit-logs" element={<AuditLogsPage />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </AuthProvider>
      </LanguageProvider>
    </BrowserRouter>
  );
}

export default App;
