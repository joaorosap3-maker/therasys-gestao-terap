

import React, { Suspense, lazy } from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import { AuthProvider } from './contexts/AuthContext';
import { CompanyProvider } from './contexts/CompanyContext';
import { ThemeProvider } from './contexts/ThemeContext';
import ProtectedRoute from './components/ProtectedRoute';

// Lazy loading components for performance
const LoginPage = lazy(() => import('./pages/LoginPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const GeneralDashboardPage = lazy(() => import('./pages/GeneralDashboardPage'));
const POPReaderPage = lazy(() => import('./pages/POPReaderPage'));
const SOPEditorPage = lazy(() => import('./pages/SOPEditorPage'));
const SectorSettingsPage = lazy(() => import('./pages/SectorSettingsPage'));
const AIKnowledgeSettingsPage = lazy(() => import('./pages/AIKnowledgeSettingsPage'));
const PermissionSettingsPage = lazy(() => import('./pages/PermissionSettingsPage'));
const AttachmentApprovalPage = lazy(() => import('./pages/AttachmentApprovalPage'));
const POPAttachmentsPage = lazy(() => import('./pages/POPAttachmentsPage'));
const AuditPage = lazy(() => import('./pages/AuditPage'));
const CompanyPage = lazy(() => import('./pages/CompanyPage'));
const MarketplacePage = lazy(() => import('./pages/MarketplacePage'));
const StatementPage = lazy(() => import('./pages/StatementPage'));
const InventoryPage = lazy(() => import('./pages/InventoryPage'));
const TheraSafePage = lazy(() => import('./pages/TheraSafePage'));
const TheraFluxPage = lazy(() => import('./pages/TheraFluxPage'));
const TheraStockPage = lazy(() => import('./pages/TheraStockPage'));
const TheraLavPage = lazy(() => import('./pages/TheraLavPage'));

const LoadingFallback = () => (
  <div className="flex items-center justify-center h-full w-full py-20">
    <div className="flex flex-col items-center gap-4">
      <div className="size-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
      <p className="text-xs font-bold text-primary uppercase tracking-widest animate-pulse">Carregando TheraSys...</p>
    </div>
  </div>
);

const App: React.FC = () => {
  return (
    <AuthProvider>
      <CompanyProvider>
        <ThemeProvider>
          <Router>
            <Layout>

              <Suspense fallback={<LoadingFallback />}>
                <Routes>
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/overview" element={<ProtectedRoute><GeneralDashboardPage /></ProtectedRoute>} />
                  <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
                  <Route path="/pop/:id" element={<ProtectedRoute><POPReaderPage /></ProtectedRoute>} />
                  <Route path="/pop/:id/attachments" element={<ProtectedRoute><POPAttachmentsPage /></ProtectedRoute>} />
                  <Route path="/editor/:id" element={<ProtectedRoute><SOPEditorPage /></ProtectedRoute>} />
                  <Route path="/settings/sectors" element={<ProtectedRoute><SectorSettingsPage /></ProtectedRoute>} />
                  <Route path="/settings/knowledge" element={<ProtectedRoute><AIKnowledgeSettingsPage /></ProtectedRoute>} />
                  <Route path="/settings/permissions" element={<ProtectedRoute><PermissionSettingsPage /></ProtectedRoute>} />
                  <Route path="/approvals/attachments" element={<ProtectedRoute><AttachmentApprovalPage /></ProtectedRoute>} />
                  <Route path="/audit" element={<ProtectedRoute><AuditPage /></ProtectedRoute>} />
                  <Route path="/admin/companies" element={<ProtectedRoute><CompanyPage /></ProtectedRoute>} />
                  <Route path="/marketplace" element={<ProtectedRoute><MarketplacePage /></ProtectedRoute>} />
                  <Route path="/marketplace/statement" element={<ProtectedRoute><StatementPage /></ProtectedRoute>} />
                  <Route path="/marketplace/inventory" element={<ProtectedRoute><InventoryPage /></ProtectedRoute>} />
                  <Route path="/therasafe" element={<ProtectedRoute><TheraSafePage /></ProtectedRoute>} />
                  <Route path="/therasafe/:tab" element={<ProtectedRoute><TheraSafePage /></ProtectedRoute>} />
                  <Route path="/theraflux" element={<ProtectedRoute><TheraFluxPage /></ProtectedRoute>} />
                  <Route path="/theraflux/:tab" element={<ProtectedRoute><TheraFluxPage /></ProtectedRoute>} />
                  <Route path="/therastock" element={<ProtectedRoute><TheraStockPage /></ProtectedRoute>} />
                  <Route path="/theralav" element={<ProtectedRoute><TheraLavPage /></ProtectedRoute>} />
                  <Route path="/theralav/:tab" element={<ProtectedRoute><TheraLavPage /></ProtectedRoute>} />
                  <Route path="/" element={<Navigate to="/login" replace />} />
                  <Route path="/verify" element={<Navigate to="/overview" replace />} />
                </Routes>
              </Suspense>
            </Layout>
          </Router>
        </ThemeProvider>
      </CompanyProvider>
    </AuthProvider>
  );
};

export default App;
