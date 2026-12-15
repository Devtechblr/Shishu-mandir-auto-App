import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Bell, Save, Mail, ArrowRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const SettingsPage: React.FC = () => {
  const { showToast } = useApp();
  const [requireDocVerification, setRequireDocVerification] = useState(true);
  const [requireEditApproval, setRequireEditApproval] = useState(true);
  const [notifyOnSubmission, setNotifyOnSubmission] = useState(true);

  const handleSave = () => {
    showToast({
      type: 'success',
      title: 'Governance Settings Saved',
      message: 'Approval workflow preferences have been updated.',
    });
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 font-heading">
          Governance Settings
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Configure approval policies, document verification rules, and demo data state.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm space-y-5">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
          <ShieldCheck className="h-5 w-5 text-purple-700" />
          <h2 className="text-base font-bold text-slate-900 font-heading">
            Approval &amp; Compliance Rules
          </h2>
        </div>

        <label className="flex items-center justify-between gap-4 cursor-pointer">
          <div>
            <p className="text-sm font-semibold text-slate-900">
              Mandatory Document Verification
            </p>
            <p className="text-xs text-slate-500">
              Require Aadhaar, Driving Licence, and Auto RC upload before submission.
            </p>
          </div>
          <input
            type="checkbox"
            checked={requireDocVerification}
            onChange={(e) => setRequireDocVerification(e.target.checked)}
            className="h-5 w-5 rounded border-slate-300 text-purple-600"
          />
        </label>

        <label className="flex items-center justify-between gap-4 cursor-pointer pt-3 border-t border-slate-100">
          <div>
            <p className="text-sm font-semibold text-slate-900">
              Super Admin Approval for Profile Edits
            </p>
            <p className="text-xs text-slate-500">
              Admin edits create a Pending Approval request instead of immediate updates.
            </p>
          </div>
          <input
            type="checkbox"
            checked={requireEditApproval}
            onChange={(e) => setRequireEditApproval(e.target.checked)}
            className="h-5 w-5 rounded border-slate-300 text-purple-600"
          />
        </label>

        <label className="flex items-center justify-between gap-4 cursor-pointer pt-3 border-t border-slate-100">
          <div className="flex items-start gap-2">
            <Bell className="h-4 w-4 text-slate-400 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-slate-900">
                Real-time Submission Alerts
              </p>
              <p className="text-xs text-slate-500">
                Highlight new Admin submissions in the Super Admin notification badge.
              </p>
            </div>
          </div>
          <input
            type="checkbox"
            checked={notifyOnSubmission}
            onChange={(e) => setNotifyOnSubmission(e.target.checked)}
            className="h-5 w-5 rounded border-slate-300 text-purple-600"
          />
        </label>

        <div className="flex justify-end pt-3 border-t border-slate-100">
          <button
            onClick={handleSave}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#0D642F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#168D45] cursor-pointer"
          >
            <Save className="h-4 w-4" />
            <span>Save Settings</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5 sm:p-6 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0D642F] text-white">
            <Mail className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">
              Centralized Email Management
            </p>
            <p className="text-xs text-slate-600">
              Manage organization email, update Admin email accounts, and review verification
              history.
            </p>
          </div>
        </div>
        <Link
          to="/super-admin/settings/email-management"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#0D642F] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#168D45] transition-colors shrink-0"
        >
          <span>Open Email Management</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

    </div>
  );
};
