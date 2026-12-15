// My Profile, for every role: details, editable name/phone, password & security
import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Mail,
  Phone,
  CalendarDays,
  Clock,
  User,
  KeyRound,
  Eye,
  EyeOff,
  Save,
  Send,
  BadgeCheck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

const roleLabel = (r?: string) =>
  r === 'super-admin' ? 'Super Admin' : r === 'registration-admin' ? 'Registration Admin' : 'Admin';

const roleAccess = (r?: string) =>
  r === 'super-admin'
    ? 'Full access: drivers, status, notifications, reports and admin accounts'
    : r === 'registration-admin'
      ? 'New driver applications, steps 1 to 6 and auto allotment'
      : 'Daily monitoring of the drivers: km, earnings, meter photos and reports';

const initials = (name?: string) =>
  (name || '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');

const niceDate = (v?: string) => {
  if (!v || v === 'Never') return v || '—';
  const d = new Date(v.length === 10 ? v + 'T00:00:00' : v);
  return isNaN(d.getTime()) ? v : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

const inputClass =
  'h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#168D45] focus:outline-none focus:ring-2 focus:ring-[#168D45]/15 disabled:bg-slate-50 disabled:text-slate-500';
const labelClass = 'mb-1.5 block text-xs font-semibold text-slate-700';

const Card: React.FC<{ title: string; icon: React.ElementType; subtitle?: string; children: React.ReactNode }> = ({
  title,
  icon: Icon,
  subtitle,
  children,
}) => (
  <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
    <div className="flex items-start gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-[#0D642F]">
        <Icon className="h-4 w-4" />
      </span>
      <div>
        <h2 className="text-sm font-bold text-slate-900">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
      </div>
    </div>
    <div className="p-5 sm:p-6">{children}</div>
  </section>
);

const Message: React.FC<{ kind: 'error' | 'ok'; text: string }> = ({ kind, text }) => (
  <p
    role={kind === 'error' ? 'alert' : 'status'}
    className={`rounded-lg border px-3 py-2 text-xs font-medium ${
      kind === 'error' ? 'border-red-200 bg-red-50 text-red-700' : 'border-emerald-200 bg-emerald-50 text-emerald-800'
    }`}
  >
    {text}
  </p>
);

export const ProfilePage: React.FC = () => {
  const { session, updateMyProfile, changeMyPassword, resetPassword } = useApp();

  // personal details
  const [name, setName] = useState(session?.name || '');
  const [phone, setPhone] = useState(session?.phone || '');
  const [savingDetails, setSavingDetails] = useState(false);
  const [detailsError, setDetailsError] = useState('');
  useEffect(() => {
    setName(session?.name || '');
    setPhone(session?.phone || '');
  }, [session?.userId]);
  const detailsChanged = name.trim() !== (session?.name || '') || phone.trim() !== (session?.phone || '');

  // password
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ kind: 'error' | 'ok'; text: string } | null>(null);
  const [resetSent, setResetSent] = useState(false);

  if (!session) return null;

  const saveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setDetailsError('');
    setSavingDetails(true);
    try {
      await updateMyProfile({ name, phone });
    } catch (err) {
      setDetailsError((err as Error).message);
    } finally {
      setSavingDetails(false);
    }
  };

  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    if (next !== confirm) return setPwMsg({ kind: 'error', text: 'The two new passwords do not match.' });
    setSavingPw(true);
    try {
      await changeMyPassword(current, next);
      setCurrent('');
      setNext('');
      setConfirm('');
      setShowPw(false);
      setPwMsg({ kind: 'ok', text: 'Password changed. Use the new one next time you sign in.' });
    } catch (err) {
      setPwMsg({ kind: 'error', text: (err as Error).message });
    } finally {
      setSavingPw(false);
    }
  };

  const sendReset = async () => {
    setPwMsg(null);
    try {
      await resetPassword(session.email);
      setResetSent(true);
    } catch (err) {
      setPwMsg({ kind: 'error', text: (err as Error).message });
    }
  };

  const strength = next.length === 0 ? 0 : next.length < 8 ? 1 : /[A-Z]/.test(next) && /\d/.test(next) && next.length >= 10 ? 3 : 2;

  const facts = [
    { icon: ShieldCheck, label: 'Role', value: roleLabel(session.role) },
    { icon: CalendarDays, label: 'Member since', value: niceDate(session.joinedDate) },
    { icon: Clock, label: 'Previous sign-in', value: niceDate(session.lastActive) },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Header */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="h-24 bg-gradient-to-r from-[#083D1C] via-[#0D642F] to-[#168D45] sm:h-28">
          <div className="h-full w-full bg-[radial-gradient(circle_at_85%_20%,rgba(245,166,20,0.25),transparent_45%)]" />
        </div>
        <div className="flex flex-col gap-4 px-5 pb-5 sm:flex-row sm:items-end sm:gap-5 sm:px-6">
          <div className="-mt-10 flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-[#0D642F] text-2xl font-extrabold text-white shadow-lg ring-4 ring-white sm:-mt-12 sm:h-24 sm:w-24 sm:text-3xl font-heading">
            {initials(session.name)}
          </div>
          <div className="min-w-0 flex-1 sm:pb-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-xl font-extrabold text-slate-900 font-heading sm:text-2xl">{session.name}</h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 ring-1 ring-emerald-200">
                <BadgeCheck className="h-3.5 w-3.5" /> Active
              </span>
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#0D642F]">
                <ShieldCheck className="h-4 w-4" /> {roleLabel(session.role)}
              </span>
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <Mail className="h-4 w-4 shrink-0" /> <span className="truncate">{session.email}</span>
              </span>
            </p>
          </div>
        </div>
        <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-3 text-xs text-slate-600 sm:px-6">
          <span className="font-semibold text-slate-700">Access: </span>
          {roleAccess(session.role)}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left: details + password */}
        <div className="space-y-6 lg:col-span-2">
          <Card title="Personal details" icon={User} subtitle="Your name and phone number as others see them in the panel.">
            <form onSubmit={saveDetails} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="pf-name" className={labelClass}>
                    Full name
                  </label>
                  <input id="pf-name" required value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
                </div>
                <div>
                  <label htmlFor="pf-phone" className={labelClass}>
                    Phone number
                  </label>
                  <input
                    id="pf-phone"
                    type="tel"
                    inputMode="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                    className={inputClass}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="pf-email" className={labelClass}>
                  E-mail (used to sign in)
                </label>
                <input id="pf-email" value={session.email} disabled className={inputClass} />
                <p className="mt-1.5 text-[11px] text-slate-500">
                  {session.role === 'super-admin'
                    ? 'The sign-in e-mail cannot be changed here.'
                    : 'To change your sign-in e-mail, ask the Super Admin.'}
                </p>
              </div>
              {detailsError && <Message kind="error" text={detailsError} />}
              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
                {detailsChanged && (
                  <button
                    type="button"
                    onClick={() => {
                      setName(session.name);
                      setPhone(session.phone || '');
                      setDetailsError('');
                    }}
                    className="h-10 rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Undo
                  </button>
                )}
                <button
                  type="submit"
                  disabled={!detailsChanged || savingDetails}
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#0D642F] px-4 text-sm font-semibold text-white hover:bg-[#0B5528] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                >
                  <Save className="h-4 w-4" /> {savingDetails ? 'Saving…' : 'Save changes'}
                </button>
              </div>
            </form>
          </Card>

          <Card title="Password & security" icon={KeyRound} subtitle="Change the password you sign in with.">
            <form onSubmit={savePassword} className="space-y-4">
              <div>
                <label htmlFor="pf-current" className={labelClass}>
                  Current password
                </label>
                <div className="relative">
                  <input
                    id="pf-current"
                    type={showPw ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={current}
                    onChange={(e) => setCurrent(e.target.value)}
                    className={`${inputClass} pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw(!showPw)}
                    className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                    aria-label={showPw ? 'Hide passwords' : 'Show passwords'}
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="pf-new" className={labelClass}>
                    New password
                  </label>
                  <input
                    id="pf-new"
                    type={showPw ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={next}
                    onChange={(e) => setNext(e.target.value)}
                    placeholder="At least 8 characters"
                    className={inputClass}
                  />
                  {next && (
                    <div className="mt-2 flex items-center gap-2">
                      <div className="flex flex-1 gap-1">
                        {[1, 2, 3].map((i) => (
                          <span
                            key={i}
                            className={`h-1 flex-1 rounded-full ${
                              strength >= i ? (strength === 1 ? 'bg-red-500' : strength === 2 ? 'bg-amber-500' : 'bg-emerald-600') : 'bg-slate-200'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-[11px] font-medium text-slate-500">
                        {strength === 1 ? 'Too short' : strength === 2 ? 'OK' : 'Strong'}
                      </span>
                    </div>
                  )}
                </div>
                <div>
                  <label htmlFor="pf-confirm" className={labelClass}>
                    Confirm new password
                  </label>
                  <input
                    id="pf-confirm"
                    type={showPw ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>
              {pwMsg && <Message kind={pwMsg.kind} text={pwMsg.text} />}
              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-slate-500">
                  Forgot your current password?{' '}
                  {resetSent ? (
                    <span className="font-semibold text-emerald-700">Reset link sent to {session.email}.</span>
                  ) : (
                    <button type="button" onClick={sendReset} className="inline-flex items-center gap-1 font-semibold text-[#0D642F] hover:underline cursor-pointer">
                      <Send className="h-3 w-3" /> E-mail me a reset link
                    </button>
                  )}
                </p>
                <button
                  type="submit"
                  disabled={savingPw}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#0D642F] px-4 text-sm font-semibold text-white hover:bg-[#0B5528] disabled:opacity-60 cursor-pointer"
                >
                  <KeyRound className="h-4 w-4" /> {savingPw ? 'Changing…' : 'Change password'}
                </button>
              </div>
            </form>
          </Card>
        </div>

        {/* Right: account facts */}
        <div className="space-y-6">
          <Card title="Account" icon={ShieldCheck}>
            <dl className="space-y-4">
              {facts.map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-start gap-3">
                  <Icon className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  <div className="min-w-0">
                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</dt>
                    <dd className="mt-0.5 text-sm font-medium text-slate-900">{value}</dd>
                  </div>
                </div>
              ))}
              {session.phone && (
                <div className="flex items-start gap-3">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  <div>
                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Phone</dt>
                    <dd className="mt-0.5 text-sm font-medium text-slate-900">{session.phone}</dd>
                  </div>
                </div>
              )}
            </dl>
          </Card>

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900">
            <p className="font-semibold">Keep your account safe</p>
            <p className="mt-1">Do not share your password. Sign out when you use a shared computer.</p>
          </div>
        </div>
      </div>
    </div>
  );
};
