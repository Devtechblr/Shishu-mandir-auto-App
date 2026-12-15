// Super Admin: driver status and application status in one view (view all, open any record)
import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, UserCheck, UserX, Smartphone, ListChecks, CheckCircle2, XCircle, Clock, Search } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { STEPS } from '../../lib/applicationSteps';
import { StatusPill, rejectedStep } from '../registration/applicationUi';
import type { DriverApplication } from '../../types';

const Tile: React.FC<{ label: string; value: number; icon: React.ElementType; tone: string }> = ({
  label,
  value,
  icon: Icon,
  tone,
}) => (
  <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone}`}>
      <Icon className="h-5 w-5" />
    </span>
    <div className="min-w-0">
      <p className="text-2xl font-extrabold leading-none text-slate-900 font-heading tabular-nums">{value}</p>
      <p className="mt-1 text-xs font-medium text-slate-500">{label}</p>
    </div>
  </div>
);

const Section: React.FC<{ title: string; action?: React.ReactNode; children: React.ReactNode }> = ({
  title,
  action,
  children,
}) => (
  <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
    <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
      <h2 className="text-sm font-bold text-slate-900">{title}</h2>
      {action}
    </div>
    {children}
  </section>
);

type AppFilter = 'all' | 'In Progress' | 'Completed' | 'Rejected';

export const StatusOverviewPage: React.FC = () => {
  const { drivers, applications } = useApp();
  const [filter, setFilter] = useState<AppFilter>('all');
  const [q, setQ] = useState('');

  const d = useMemo(() => {
    const active = drivers.filter((x) => x.status === 'Active');
    const absent = drivers.filter((x) => x.status !== 'Active');
    return { active, absent, inApp: drivers.filter((x) => x.appRegistered).length };
  }, [drivers]);

  const a = useMemo(() => {
    const open = applications.filter((x) => x.status === 'In Progress');
    const perStep = STEPS.map((s) => ({ step: s, count: open.filter((x) => x.stage === s.key).length }));
    return {
      open: open.length,
      completed: applications.filter((x) => x.status === 'Completed').length,
      rejected: applications.filter((x) => x.status === 'Rejected').length,
      perStep,
      maxStep: Math.max(1, ...perStep.map((p) => p.count)),
    };
  }, [applications]);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return [...applications]
      .filter((x) => filter === 'all' || x.status === filter)
      .filter(
        (x) =>
          !term ||
          x.fullName.toLowerCase().includes(term) ||
          x.phone.includes(term) ||
          (x.registrationNumber || '').toLowerCase().includes(term)
      )
      .sort((x, y) => (y.updatedAt || '').localeCompare(x.updatedAt || ''));
  }, [applications, filter, q]);

  const reasonOf = (x: DriverApplication) => STEPS.map((s) => x.steps?.[s.key]).find((r) => r?.outcome === 'fail')?.reason;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0D642F]">Overview</p>
        <h1 className="mt-1 text-2xl font-extrabold text-slate-900 font-heading">Driver &amp; Application Status</h1>
        <p className="mt-1 text-sm text-slate-500">
          Where every driver and every application stands. The Registration Admin moves applications through the steps.
        </p>
      </div>

      {/* Driver status */}
      <Section
        title="Driver status"
        action={
          <Link to="/super-admin/drivers" className="text-xs font-semibold text-[#0D642F] hover:underline">
            Driver management
          </Link>
        }
      >
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 p-5">
          <Tile label="Total drivers" value={drivers.length} icon={Users} tone="bg-slate-100 text-slate-700" />
          <Tile label="Active" value={d.active.length} icon={UserCheck} tone="bg-emerald-50 text-emerald-700" />
          <Tile label="Absent" value={d.absent.length} icon={UserX} tone="bg-amber-50 text-amber-700" />
          <Tile label="Using the driver app" value={d.inApp} icon={Smartphone} tone="bg-sky-50 text-sky-700" />
        </div>
        {d.absent.length > 0 && (
          <div className="border-t border-slate-100 px-5 py-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">Absent drivers</p>
            <ul className="flex flex-wrap gap-2">
              {d.absent.map((x) => (
                <li
                  key={x.id}
                  className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-900"
                  title={x.absenceReason || undefined}
                >
                  {x.fullName}
                  {x.absenceReason ? ` · ${x.absenceReason}` : ''}
                </li>
              ))}
            </ul>
          </div>
        )}
      </Section>

      {/* Application status */}
      <Section
        title="Application status"
        action={
          <Link to="/super-admin/applications" className="text-xs font-semibold text-[#0D642F] hover:underline">
            All applications
          </Link>
        }
      >
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 p-5">
          <Tile label="Total applications" value={applications.length} icon={ListChecks} tone="bg-slate-100 text-slate-700" />
          <Tile label="In progress" value={a.open} icon={Clock} tone="bg-amber-50 text-amber-700" />
          <Tile label="Completed (auto allotted)" value={a.completed} icon={CheckCircle2} tone="bg-emerald-50 text-emerald-700" />
          <Tile label="Rejected" value={a.rejected} icon={XCircle} tone="bg-red-50 text-red-700" />
        </div>

        {/* Where the open applications are waiting */}
        <div className="border-t border-slate-100 px-5 py-4">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            In progress, by step
          </p>
          <div className="space-y-2.5">
            {a.perStep.map(({ step, count }) => (
              <div key={step.key} className="flex items-center gap-3">
                <p className="w-44 shrink-0 truncate text-sm text-slate-700">
                  <span className="font-semibold text-slate-900">{step.number}.</span> {step.title}
                </p>
                <div className="h-2.5 flex-1 rounded-full bg-slate-100">
                  <div
                    className="h-2.5 rounded-full bg-[#168D45]"
                    style={{ width: `${(count / a.maxStep) * 100}%` }}
                  />
                </div>
                <p className="w-8 text-right text-sm font-semibold tabular-nums text-slate-900">{count}</p>
              </div>
            ))}
          </div>
        </div>
      </Section>

      {/* Every application */}
      <Section title="Applications">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 border-b border-slate-100 px-5 py-3">
          <div className="flex flex-wrap gap-2">
            {(['all', 'In Progress', 'Completed', 'Rejected'] as AppFilter[]).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  filter === f
                    ? 'border-[#0D642F] bg-[#0D642F] text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {f === 'all' ? 'All' : f}
              </button>
            ))}
          </div>
          <label className="relative sm:ml-auto sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Name, phone or reg. number"
              className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-[#168D45] focus:ring-2 focus:ring-[#168D45]/20"
            />
          </label>
        </div>
        {list.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">No applications here.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-2.5">Applicant</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Details</th>
                  <th className="px-5 py-2.5 text-right">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {list.map((x) => (
                  <tr key={x.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3">
                      <Link
                        to={`/super-admin/applications/${x.id}`}
                        className="font-semibold text-slate-900 hover:text-[#0D642F] hover:underline"
                      >
                        {x.fullName}
                      </Link>
                      <p className="text-xs text-slate-500">{x.phone}</p>
                    </td>
                    <td className="px-3 py-3">
                      <StatusPill app={x} />
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-600 max-w-64">
                      {x.status === 'Completed' && (
                        <span>
                          Reg. no. <span className="font-semibold text-slate-900">{x.registrationNumber}</span>
                          {x.auto?.autoNumber ? ` · Auto ${x.auto.autoNumber}` : ''}
                        </span>
                      )}
                      {x.status === 'Rejected' && (
                        <span title={reasonOf(x)}>
                          {rejectedStep(x)}
                          {reasonOf(x) ? ` · ${reasonOf(x)}` : ''}
                        </span>
                      )}
                      {x.status === 'In Progress' && <span>Created by {x.createdBy}</span>}
                    </td>
                    <td className="px-5 py-3 text-right text-xs text-slate-500 whitespace-nowrap">
                      {x.updatedAt ? new Date(x.updatedAt).toLocaleDateString('en-IN') : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </div>
  );
};
