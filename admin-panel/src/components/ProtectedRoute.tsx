import React from 'react';
import { Navigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { UserRole } from '../types';

interface ProtectedRouteProps {
  allowedRole: UserRole;
  children: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  allowedRole,
  children,
}) => {
  const { session, authReady } = useApp();

  // wait until Firebase has checked who is signed in
  if (!authReady) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 text-sm text-slate-500" role="status">
        <span className="h-8 w-8 animate-spin rounded-full border-[3px] border-emerald-100 border-t-[#0D642F]" />
        Signing you in…
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/" replace />;
  }

  if (session.role !== allowedRole) {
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
