// One application: details, steps 1–6, and the action for the current step
import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Smartphone, XCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { stepByKey } from '../../lib/applicationSteps';
import type { DriverApplication } from '../../types';
import { StatusPill, StepTimeline, inputClass, labelClass } from './applicationUi';
import { ApplicationFormView } from '../../components/ApplicationFormView';

export const ApplicationDetailPage: React.FC<{ basePath: string; canAct: boolean }> = ({ basePath, canAct }) => {
  const { id } = useParams();
  const { applications, drivers } = useApp();
  const app = applications.find((a) => a.id === id);

  if (!app) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Loading the application… If it does not appear, it may not exist.{' '}
        <Link to={`${basePath}/applications`} className="font-semibold text-[#0D642F] underline">
          Back to applications
        </Link>
      </div>
    );
  }

  const driver = drivers.find((d) => d.id === app.phone);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link to={`${basePath}/applications`} className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D642F] hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" /> All applications
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-heading">{app.fullName}</h1>
          <p className="mt-1 text-sm text-slate-600">
            {app.id} · created by {app.createdBy} on {app.createdAt}
          </p>
        </div>
        <StatusPill app={app} />
      </div>

      {app.status === 'Completed' && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 space-y-2">
          <p className="text-sm font-bold text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5" /> Registered · {app.registrationNumber}
          </p>
          <p className="text-sm text-emerald-900 flex items-center gap-2">
            <Smartphone className="h-4 w-4" />
            {driver?.appRegistered ? (
              <span>She has registered in the driver app. Her daily entries show in Driver Management.</span>
            ) : (
              <span>
                Waiting for her to register in the driver app with <strong>{app.phone}</strong> (web:
                shishu-mandir-app.web.app or the Android app).
              </span>
            )}
          </p>
        </div>
      )}

      <div className={`grid grid-cols-1 gap-6 ${canAct && app.status === 'In Progress' ? 'lg:grid-cols-2' : ''}`}>
        {canAct && app.status === 'In Progress' && <StepAction app={app} />}
        <div className="h-fit rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <h2 className="mb-3 text-sm font-bold text-slate-900">Steps</h2>
          <StepTimeline app={app} />
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-base font-bold text-slate-900 font-heading">Application form</h2>
        <ApplicationFormView app={app} withBasics twoColumns />
      </div>
    </div>
  );
};

// The form for the step the application is at now
const StepAction: React.FC<{ app: DriverApplication }> = ({ app }) => {
  const { recordStep, allotAuto } = useApp();
  const step = stepByKey(app.stage)!;
  const [outcome, setOutcome] = useState<'pass' | 'fail' | ''>(step.isAllotment ? 'pass' : '');
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [dlNumber, setDlNumber] = useState('');
  const [visitDate, setVisitDate] = useState(new Date().toLocaleDateString('en-CA'));
  const [auto, setAuto] = useState({ autoNumber: '', location: '', insuranceNumber: '', fcNumber: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!outcome) return setError(`Choose ${step.passLabel} or ${step.failLabel}.`);
    setBusy(true);
    try {
      if (step.isAllotment && outcome === 'pass') await allotAuto(app.id, auto, notes);
      else await recordStep(app.id, step.key, outcome, { reason, notes, dlNumber, visitDate });
      setOutcome(''); setReason(''); setNotes(''); setDlNumber('');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const choice = (value: 'pass' | 'fail', label: string) => (
    <button
      type="button"
      onClick={() => setOutcome(value)}
      className={`flex-1 inline-flex items-center justify-center gap-2 rounded-xl border-2 px-4 py-3 text-sm font-bold cursor-pointer ${
        outcome === value
          ? value === 'pass'
            ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
            : 'border-red-600 bg-red-50 text-red-700'
          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
      }`}
    >
      {value === 'pass' ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
      {label}
    </button>
  );

  return (
    <form onSubmit={save} className="rounded-2xl border-2 border-amber-300 bg-white p-5 shadow-sm space-y-4">
      <div>
        <p className="text-xs font-bold uppercase text-amber-700">Now: step {step.number}</p>
        <h2 className="text-lg font-bold text-slate-900">{step.title}</h2>
        <p className="text-sm text-slate-600">{step.description}</p>
      </div>

      <div className="flex gap-3">
        {choice('pass', step.passLabel)}
        {choice('fail', step.failLabel)}
      </div>

      {outcome === 'fail' && (
        <div>
          <label className={labelClass}>Reason * (required)</label>
          <textarea className={inputClass} rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why?" />
        </div>
      )}

      {outcome && step.needsVisitDate && (
        <div>
          <label className={labelClass}>Date of house visit *</label>
          <input
            className={inputClass}
            type="date"
            required
            max={new Date().toLocaleDateString('en-CA')}
            value={visitDate}
            onChange={(e) => setVisitDate(e.target.value)}
          />
        </div>
      )}

      {outcome === 'pass' && step.needsDlNumber && (
        <div>
          <label className={labelClass}>DL number *</label>
          <input className={inputClass} value={dlNumber} onChange={(e) => setDlNumber(e.target.value)} placeholder="e.g. KA03 20260012345" />
        </div>
      )}

      {outcome === 'pass' && step.isAllotment && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Auto number *</label>
            <input className={inputClass} value={auto.autoNumber} onChange={(e) => setAuto({ ...auto, autoNumber: e.target.value })} placeholder="e.g. KA 03 AB 1234" />
          </div>
          <div>
            <label className={labelClass}>Location *</label>
            <input className={inputClass} value={auto.location} onChange={(e) => setAuto({ ...auto, location: e.target.value })} />
          </div>
          <div>
            <label className={labelClass}>Insurance number *</label>
            <input className={inputClass} value={auto.insuranceNumber} onChange={(e) => setAuto({ ...auto, insuranceNumber: e.target.value })} />
          </div>
          <div>
            <label className={labelClass}>FC number *</label>
            <input className={inputClass} value={auto.fcNumber} onChange={(e) => setAuto({ ...auto, fcNumber: e.target.value })} />
          </div>
          <p className="sm:col-span-2 text-xs text-slate-500">
            Saving creates her registration number (SM-…) and lets her register in the driver app with {app.phone}.
          </p>
        </div>
      )}

      {outcome && (
        <div>
          <label className={labelClass}>Notes (optional)</label>
          <input className={inputClass} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
      )}

      {error && <p className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-700">{error}</p>}

      <button
        type="submit"
        disabled={busy || !outcome}
        className="w-full rounded-xl bg-[#168D45] px-4 py-3 text-sm font-semibold text-white hover:bg-[#0D642F] disabled:opacity-50 cursor-pointer"
      >
        {busy ? 'Saving...' : step.isAllotment && outcome === 'pass' ? 'Save & register the driver' : 'Save this step'}
      </button>
    </form>
  );
};
