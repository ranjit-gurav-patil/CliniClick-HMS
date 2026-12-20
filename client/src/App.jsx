import React, { useEffect, Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { bootstrapAuth } from './features/auth/authSlice.js';
import { fetchPublicBranding } from './features/ui/uiSlice.js';
import { ProtectedRoute, GuestOnlyRoute, ModuleRouteGuard } from './components/routing/ProtectedRoute.jsx';
import { DashboardLayout } from './layouts/DashboardLayout.jsx';
import { ToastContainer } from './components/ui/ToastContainer.jsx';
import { Spinner } from './components/ui/Feedback.jsx';

import { LandingPage } from './pages/public/LandingPage.jsx';
import { LoginPage } from './pages/auth/LoginPage.jsx';
import { ChangePasswordPage } from './pages/auth/ChangePasswordPage.jsx';
import { NotFoundPage, UnauthorizedPage, ModuleDisabledPage } from './pages/errors/ErrorPages.jsx';

const SuperadminDashboard = lazy(() => import('./pages/superadmin/SuperadminDashboard.jsx').then((m) => ({ default: m.SuperadminDashboard })));
const ModuleManagementPage = lazy(() => import('./pages/superadmin/ModuleManagementPage.jsx').then((m) => ({ default: m.ModuleManagementPage })));
const UsersManagementPage = lazy(() => import('./pages/superadmin/UsersManagementPage.jsx').then((m) => ({ default: m.UsersManagementPage })));
const RolesPermissionsPage = lazy(() => import('./pages/superadmin/RolesPermissionsPage.jsx').then((m) => ({ default: m.RolesPermissionsPage })));
const HospitalSettingsPage = lazy(() => import('./pages/superadmin/HospitalSettingsPage.jsx').then((m) => ({ default: m.HospitalSettingsPage })));
const AuditLogsPage = lazy(() => import('./pages/superadmin/AuditLogsPage.jsx').then((m) => ({ default: m.AuditLogsPage })));
const SystemHealthPage = lazy(() => import('./pages/superadmin/SystemHealthPage.jsx').then((m) => ({ default: m.SystemHealthPage })));
const EnquiriesPage = lazy(() => import('./pages/superadmin/EnquiriesPage.jsx').then((m) => ({ default: m.EnquiriesPage })));
const RoleDashboard = lazy(() => import('./pages/dashboard/RoleDashboard.jsx').then((m) => ({ default: m.RoleDashboard })));
const ModuleWorkspacePage = lazy(() => import('./pages/modules/ModuleWorkspacePage.jsx').then((m) => ({ default: m.ModuleWorkspacePage })));

const PatientsPage = lazy(() => import('./pages/clinical/PatientsPage.jsx').then((m) => ({ default: m.PatientsPage })));
const PatientRecordPage = lazy(() => import('./pages/clinical/PatientRecordPage.jsx').then((m) => ({ default: m.PatientRecordPage })));
const AppointmentsPage = lazy(() => import('./pages/clinical/AppointmentsPage.jsx').then((m) => ({ default: m.AppointmentsPage })));
const ConsultationsPage = lazy(() => import('./pages/clinical/ConsultationsPage.jsx').then((m) => ({ default: m.ConsultationsPage })));
const AdmissionsPage = lazy(() => import('./pages/clinical/AdmissionsPage.jsx').then((m) => ({ default: m.AdmissionsPage })));
const BillingPage = lazy(() => import('./pages/clinical/BillingPage.jsx').then((m) => ({ default: m.BillingPage })));

function PageFallback() {
  return <Spinner label="Loading page..." />;
}

export default function App() {
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(fetchPublicBranding());
    dispatch(bootstrapAuth());
  }, [dispatch]);

  return (
    <BrowserRouter>
      <ToastContainer />
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<GuestOnlyRoute><LoginPage /></GuestOnlyRoute>} />
          <Route path="/change-password" element={<ProtectedRoute><ChangePasswordPage /></ProtectedRoute>} />

          {/* Superadmin */}
          <Route path="/superadmin" element={<ProtectedRoute allowedRoles={['SUPERADMIN']}><DashboardLayout /></ProtectedRoute>}>
            <Route index element={<SuperadminDashboard />} />
            <Route path="modules" element={<ModuleManagementPage />} />
            <Route path="users" element={<UsersManagementPage />} />
            <Route path="roles" element={<RolesPermissionsPage />} />
            <Route path="hospital-settings" element={<HospitalSettingsPage />} />
            <Route path="audit-logs" element={<AuditLogsPage />} />
            <Route path="health" element={<SystemHealthPage />} />
            <Route path="enquiries" element={<EnquiriesPage />} />
          </Route>

          {/* Hospital Admin */}
          <Route path="/admin" element={<ProtectedRoute allowedRoles={['SUPERADMIN', 'HOSPITAL_ADMIN']}><DashboardLayout /></ProtectedRoute>}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="users" element={<UsersManagementPage />} />
            <Route path="hospital-settings" element={<HospitalSettingsPage />} />
            <Route path="audit-logs" element={<AuditLogsPage />} />
          </Route>

          {/* Core Everyday Hospital Workflows (Patients, Booking, Doctor Rx, IPD, Billing) */}
          <Route element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
            <Route path="/dashboard" element={<RoleDashboard />} />
            <Route path="/patients" element={<PatientsPage />} />
            <Route path="/patients/:id" element={<PatientRecordPage />} />
            <Route path="/my-health" element={<PatientRecordPage />} />
            <Route path="/appointments" element={<AppointmentsPage />} />
            <Route path="/consultations" element={<ConsultationsPage />} />
            <Route path="/admissions" element={<AdmissionsPage />} />
            <Route path="/billing" element={<BillingPage />} />
            <Route path="/modules/:moduleKey" element={<ModuleRouteGuard><ModuleWorkspacePage /></ModuleRouteGuard>} />
          </Route>

          <Route path="/unauthorized" element={<UnauthorizedPage />} />
          <Route path="/module-disabled" element={<ModuleDisabledPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
