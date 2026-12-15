// Small pieces shared by the application screens
import React from 'react';
import { CheckCircle2, Circle, XCircle, Clock } from 'lucide-react';
import type { DriverApplication } from '../../types';
import { STEPS, stageLabel } from '../../lib/applicationSteps';

export const StatusPill: React.FC<{ app: DriverApplication }> = ({ app }) => {
  const style =
    app.status === 'Completed'
      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
      : app.status === 'Rejected'
        ? 'bg-red-50 text-red-700 border-red-200'
        : 'bg-amber-50 text-amber-800 border-amber-200';
  const text =
    app.status === 'In Progress' ? stageLabel(app.stage) : app.status === 'Rejected' ? `Rejected at ${rejectedStep(app)}` : 'Completed';
  return <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style}`}>{text}</span>;
};

export const rejectedStep = (app: DriverApplication) => {
  const s = STEPS.find((st) => app.steps?.[st.key]?.outcome === 'fail');
  return s ? `step ${s.number}: ${s.title}` : 'a step';
};

// Steps 1–6 with what happened at each
export const StepTimeline: React.FC<{ app: DriverApplication }> = ({ app }) => (
  <ol className="space-y-3">
    {STEPS.map((s) => {
      const rec = app.steps?.[s.key];
      const current = app.status === 'In Progress' && app.stage === s.key;
      const Icon = rec ? (rec.outcome === 'pass' ? CheckCircle2 : XCircle) : current ? Clock : Circle;
      const color = rec ? (rec.outcome === 'pass' ? 'text-emerald-600' : 'text-red-600') : current ? 'text-amber-500' : 'text-slate-300';
      return (
        <li key={s.key} className={`flex gap-3 rounded-xl border p-3 ${current ? 'border-amber-300 bg-amber-50/60' : 'border-slate-200 bg-white'}`}>
          <Icon className={`h-5 w-5 shrink-0 mt-0.5 ${color}`} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-slate-900">
                Step {s.number}: {s.title}
              </p>
              {rec ? (
                <span className={`text-xs font-bold ${rec.outcome === 'pass' ? 'text-emerald-700' : 'text-red-700'}`}>{rec.result}</span>
              ) : (
                <span className="text-xs text-slate-400">{current ? 'Waiting' : 'Not started'}</span>
              )}
            </div>
            {rec?.date && (
              <p className="mt-1 text-xs text-slate-600">
                Visited on {new Date(rec.date + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
              </p>
            )}
            {rec?.reason && <p className="mt-1 text-xs text-red-700">Reason: {rec.reason}</p>}
            {s.key === 'dl-test' && rec?.outcome === 'pass' && app.dlNumber && (
              <p className="mt-1 text-xs text-slate-700">DL number: <strong>{app.dlNumber}</strong></p>
            )}
            {s.key === 'auto-allotment' && rec && app.auto && (
              <p className="mt-1 text-xs text-slate-700">
                Auto <strong>{app.auto.autoNumber}</strong> · {app.auto.location} · Insurance {app.auto.insuranceNumber} · FC {app.auto.fcNumber}
              </p>
            )}
            {rec?.notes && <p className="mt-1 text-xs text-slate-600">Notes: {rec.notes}</p>}
            {rec && <p className="mt-1 text-[11px] text-slate-400">{rec.by} · {rec.at}</p>}
          </div>
        </li>
      );
    })}
  </ol>
);

export const inputClass =
  'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#168D45] focus:outline-none focus:ring-2 focus:ring-[#168D45]/20';
export const labelClass = 'block text-xs font-semibold text-slate-700 mb-1';
