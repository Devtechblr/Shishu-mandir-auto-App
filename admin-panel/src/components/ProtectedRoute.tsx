import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { UserRole } from '../types';
import { AccessDeniedPage } from '../pages/shared/AccessDeniedPage';

interface ProtectedRouteProps {
  allowedRole: UserRole;
  children: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  allowedRole,
  children,
}) => {
  const { session, authReady } = useApp();
  const location = useLocation();

  // wait until Firebase has checked who is signed in
  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">Loading…</div>
    );
  }

  if (!session) {
    return <Navigate to="/" replace />;
  }

  if (session.role !== allowedRole) {
    if (
      session.role === 'admin' &&
      location.pathname.includes('/super-admin/settings/email-management')
    ) {
      return <AccessDeniedPage />;
    }

    // Prevent Admin from accessing Super Admin routes and vice versa
    return (
      <Navigate
        to={
          session.role === 'super-admin'
            ? '/super-admin/dashboard'
            : session.role === 'registration-admin'
              ? '/registration/dashboard'
              : '/admin/dashboard'
        }
        replace
      />
    );
  }

  return <>{children}</>;
};
