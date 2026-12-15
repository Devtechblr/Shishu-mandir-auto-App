// Registration Admin home: how many applications are at each step
import React from 'react';
import { Link } from 'react-router-dom';
import { FilePlus2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { STEPS } from '../../lib/applicationSteps';
import { StatusPill } from './applicationUi';

export const RegistrationDashboardPage: React.FC<{ basePath?: string }> = ({ basePath = '/registration' }) => {
  const { applications, session, drivers } = useApp();
  const open = applications.filter((a) => a.status === 'In Progress');
  const completed = applications.filter((a) => a.status === 'Completed');
  const rejected = applications.filter((a) => a.status === 'Rejected');
  const waitingForApp = completed.filter((a) => !drivers.find((d) => d.id === a.phone)?.appRegistered);

  const card = (label: string, value: number, to: string, tone = 'text-slate-900') => (
    <Link to={to} className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm hover:border-[#168D45]">
      <p className="text-xs font-semibold text-slate-500">{label}</p>
      <p className={`mt-1 text-2xl font-extrabold ${tone}`}>{value}</p>
    </Link>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-heading">Hello, {session?.name?.split(' ')[0]}</h1>
          <p className="mt-1 text-sm text-slate-600">New lady driver applications, step by step.</p>
        </div>
        <Link
          to={`${basePath}/applications/new`}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#168D45] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0D642F]"
        >
          <FilePlus2 className="h-4 w-4" /> New Application
        </Link>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {card('In progress', open.length, `${basePath}/applications`, 'text-amber-600')}
        {card('Registered', completed.length, `${basePath}/applications?filter=completed`, 'text-emerald-700')}
        {card('Rejected', rejected.length, `${basePath}/applications?filter=rejected`, 'text-red-600')}
        {card('Waiting to join the app', waitingForApp.length, `${basePath}/applications?filter=completed`)}
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-sm font-bold text-slate-900">At each step now</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {STEPS.map((s) => (
            <Link
              key={s.key}
              to={`${basePath}/applications?filter=${s.key}`}
              className="rounded-xl border border-slate-200 bg-slate-50 p-3 hover:border-[#168D45]"
            >
              <p className="text-[11px] font-semibold text-slate-500">Step {s.number}</p>
              <p className="text-xs font-bold text-slate-800">{s.title}</p>
              <p className="mt-1 text-xl font-extrabold text-[#0D642F]">{open.filter((a) => a.stage === s.key).length}</p>
            </Link>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-sm font-bold text-slate-900">Recently updated</h2>
        {applications.length === 0 ? (
          <p className="text-sm text-slate-500">No applications yet. Start with “New Application”.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {applications.slice(0, 8).map((a) => (
              <Link key={a.id} to={`${basePath}/applications/${a.id}`} className="flex items-center justify-between gap-3 py-2.5 hover:bg-slate-50">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">{a.fullName}</p>
                  <p className="text-xs text-slate-500">{a.phone} · {a.updatedAt}</p>
                </div>
                <StatusPill app={a} />
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
