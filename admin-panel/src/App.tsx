import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { ToastContainer } from './components/ToastContainer';
import { ProtectedRoute } from './components/ProtectedRoute';
import { DashboardLayout } from './layouts/DashboardLayout';

import { LoginPage } from './pages/auth/LoginPage';

import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';

import { SuperAdminDashboardPage } from './pages/super-admin/SuperAdminDashboardPage';
import { StatusOverviewPage } from './pages/super-admin/StatusOverviewPage';
import { DriverNotificationsPage } from './pages/super-admin/DriverNotificationsPage';
import { AdminManagementPage } from './pages/super-admin/AdminManagementPage';

import { DriverManagementPage } from './pages/shared/DriverManagementPage';
import { FilteredDriversPage } from './pages/shared/FilteredDriversPage';
import { DriverReportPage } from './pages/shared/DriverReportPage';
import { ReportsPage } from './pages/shared/ReportsPage';
import { ProfilePage } from './pages/shared/ProfilePage';

import { RegistrationDashboardPage } from './pages/registration/RegistrationDashboardPage';
import { NewApplicationPage } from './pages/registration/NewApplicationPage';
import { ApplicationsPage } from './pages/registration/ApplicationsPage';
import { ApplicationDetailPage } from './pages/registration/ApplicationDetailPage';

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
            <Route path="notifications" element={<DriverNotificationsPage />} />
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
