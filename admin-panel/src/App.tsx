import React, { lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { ToastContainer } from './components/ToastContainer';
import { ProtectedRoute } from './components/ProtectedRoute';
import { DashboardLayout } from './layouts/DashboardLayout';

import { LoginPage } from './pages/auth/LoginPage';

// Each screen downloads only when it is first opened (faster first load)
const page = <K extends string>(load: () => Promise<Record<K, React.ComponentType<any>>>, name: K) =>
  lazy(() => load().then((m) => ({ default: m[name] })));

const AdminDashboardPage = page(() => import('./pages/admin/AdminDashboardPage'), 'AdminDashboardPage');
const SuperAdminDashboardPage = page(() => import('./pages/super-admin/SuperAdminDashboardPage'), 'SuperAdminDashboardPage');
const StatusOverviewPage = page(() => import('./pages/super-admin/StatusOverviewPage'), 'StatusOverviewPage');
const AdminManagementPage = page(() => import('./pages/super-admin/AdminManagementPage'), 'AdminManagementPage');
const NotificationsPage = page(() => import('./pages/shared/NotificationsPage'), 'NotificationsPage');
const DriverManagementPage = page(() => import('./pages/shared/DriverManagementPage'), 'DriverManagementPage');
const FilteredDriversPage = page(() => import('./pages/shared/FilteredDriversPage'), 'FilteredDriversPage');
const DriverReportPage = page(() => import('./pages/shared/DriverReportPage'), 'DriverReportPage');
const ReportsPage = page(() => import('./pages/shared/ReportsPage'), 'ReportsPage');
const ProfilePage = page(() => import('./pages/shared/ProfilePage'), 'ProfilePage');
const RegistrationDashboardPage = page(() => import('./pages/registration/RegistrationDashboardPage'), 'RegistrationDashboardPage');
const NewApplicationPage = page(() => import('./pages/registration/NewApplicationPage'), 'NewApplicationPage');
const ApplicationsPage = page(() => import('./pages/registration/ApplicationsPage'), 'ApplicationsPage');
const ApplicationDetailPage = page(() => import('./pages/registration/ApplicationDetailPage'), 'ApplicationDetailPage');

export function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          {/* One login for every role */}
          <Route path="/" element={<LoginPage />} />
          <Route path="/login" element={<Navigate to="/" replace />} />
          <Route path="/admin/login" element={<Navigate to="/" replace />} />
          <Route path="/super-admin/login" element={<Navigate to="/" replace />} />
          <Route path="/registration/login" element={<Navigate to="/" replace />} />

          {/* Registration Admin: new driver applications, step by step */}
          <Route
            path="/registration"
            element={
              <ProtectedRoute allowedRole="registration-admin">
                <DashboardLayout role="registration-admin" />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/registration/dashboard" replace />} />
            <Route path="dashboard" element={<RegistrationDashboardPage />} />
            <Route path="applications" element={<ApplicationsPage basePath="/registration" canCreate />} />
            <Route path="applications/new" element={<NewApplicationPage basePath="/registration" />} />
            <Route path="applications/:id" element={<ApplicationDetailPage basePath="/registration" canAct />} />
            <Route path="drivers" element={<DriverManagementPage role="registration-admin" />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>

          {/* Admin Portal Routes */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRole="admin">
                <DashboardLayout role="admin" />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboardPage />} />
            <Route path="drivers" element={<DriverManagementPage role="admin" />} />
            <Route
              path="drivers/active"
              element={<FilteredDriversPage role="admin" mode="active" />}
            />
            <Route
              path="drivers/absent"
              element={<FilteredDriversPage role="admin" mode="absent" />}
            />
            <Route path="drivers/:id/report" element={<DriverReportPage basePath="/admin" />} />
            {/* removed for Admins: editing drivers, approval requests and hubs */}
            <Route path="drivers/edit/:id" element={<Navigate to="/admin/drivers" replace />} />
            <Route path="approvals" element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="hubs" element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>

          {/* Super Admin Portal Routes */}
          <Route
            path="/super-admin"
            element={
              <ProtectedRoute allowedRole="super-admin">
                <DashboardLayout role="super-admin" />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/super-admin/dashboard" replace />} />
            <Route path="dashboard" element={<SuperAdminDashboardPage />} />
            <Route
              path="drivers"
              element={<DriverManagementPage role="super-admin" />}
            />
            <Route
              path="drivers/active"
              element={<FilteredDriversPage role="super-admin" mode="active" />}
            />
            <Route path="drivers/:id/report" element={<DriverReportPage basePath="/super-admin" />} />
            {/* km and earnings are in Reports now */}
            <Route path="analytics/*" element={<Navigate to="/super-admin/reports" replace />} />
            <Route path="status" element={<StatusOverviewPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="applications" element={<ApplicationsPage basePath="/super-admin" canCreate />} />
            <Route path="applications/new" element={<NewApplicationPage basePath="/super-admin" />} />
            <Route path="applications/:id" element={<ApplicationDetailPage basePath="/super-admin" canAct />} />
            <Route path="admins" element={<AdminManagementPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <ToastContainer />
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
