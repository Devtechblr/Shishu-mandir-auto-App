import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';

export const AccessDeniedPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-lg space-y-5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <div className="space-y-2">
          <h1 className="text-xl font-bold text-slate-900 font-heading">
            Access Denied — Super Admin Only
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Centralized Email Management is restricted to <strong>Super Admin</strong>{' '}
            accounts. Regular Admin users cannot view or modify organization or Admin email
            addresses.
          </p>
        </div>
        <button
          onClick={() => navigate('/admin/dashboard')}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0D642F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#168D45] transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Return to Admin Dashboard</span>
        </button>
      </div>
    </div>
  );
};
