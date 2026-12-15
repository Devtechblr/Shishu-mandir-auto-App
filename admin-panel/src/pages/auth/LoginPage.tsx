// The one sign-in page for the panel. The account's role (set by the Super Admin)
// decides which dashboard opens: Super Admin, Registration Admin or Admin.
import React, { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, ArrowRight, User, ShieldCheck, ClipboardList, Users, KeyRound } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { UserRole } from '../../types';

export const homeFor = (role: UserRole) =>
  role === 'super-admin' ? '/super-admin/dashboard' : role === 'registration-admin' ? '/registration/dashboard' : '/admin/dashboard';

export const LoginPage: React.FC = () => {
  const { login, showToast, session, authReady, ownerExists, setupOwner, resetPassword } = useApp();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [resetSentTo, setResetSentTo] = useState('');
  // First-time setup: shown only while no Super Admin exists yet
  const [setupMode, setSetupMode] = useState(false);
  const [name, setName] = useState('');
  const [confirm, setConfirm] = useState('');

  useEffect(() => {
    ownerExists()
      .then((exists) => setSetupMode(!exists))
      .catch(() => setSetupMode(false));
  }, []);

  if (authReady && session) return <Navigate to={homeFor(session.role)} replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (setupMode) {
      if (password.length < 8) return setError('Use a password of at least 8 characters.');
      if (password !== confirm) return setError('Passwords do not match.');
    }
    setBusy(true);
    try {
      if (setupMode) {
        await setupOwner(name, email, password);
        showToast({ type: 'success', title: 'Super Admin account created', message: 'Welcome to the Shishu Mandir panel.' });
        navigate(homeFor('super-admin'));
      } else {
        navigate(homeFor(await login(email, password)));
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const sendReset = async () => {
    if (!email.trim()) return setError('Type your e-mail above first.');
    setError('');
    setResetBusy(true);
    try {
      await resetPassword(email);
      setResetSentTo(email.trim().toLowerCase());
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setResetBusy(false);
    }
  };

  const field = (
    id: string,
    label: string,
    icon: React.ElementType,
    input: React.InputHTMLAttributes<HTMLInputElement>,
    trailing?: React.ReactNode
  ) => {
    const Icon = icon;
    return (
      <div>
        <label htmlFor={id} className="mb-1.5 block text-[13px] font-semibold text-slate-700">
          {label}
        </label>
        <div className="group relative">
          <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-[#0D642F]" />
          <input
            id={id}
            {...input}
            className={`h-11 w-full rounded-md border border-slate-300 bg-white pl-10 ${
              trailing ? 'pr-12' : 'pr-4'
            } text-[15px] text-slate-900 placeholder:text-slate-400 transition focus:border-[#168D45] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#168D45]/15`}
          />
          {trailing}
        </div>
      </div>
    );
  };


  const roles = [
    { icon: ShieldCheck, t: 'Super Admin', d: 'Overall supervision, drivers, status, notifications and reports' },
    { icon: ClipboardList, t: 'Registration Admin', d: 'Registration of new drivers, steps 1 to 6' },
    { icon: Users, t: 'Admin', d: 'Daily monitoring of drivers: km, earnings and reports' },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-slate-100">
      {/* ===== Official header ===== */}
      <header className="border-t-4 border-[#0D642F] bg-white shadow-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <img src="/shishu-mandir-logo.jpg" alt="Shishu Mandir" className="h-12 w-12 shrink-0 object-contain" />
            <div className="min-w-0 border-l border-slate-200 pl-3">
              <p className="font-heading text-lg font-extrabold leading-tight text-[#0D642F]">Shishu Mandir</p>
              <p className="truncate text-xs font-medium text-slate-600">Women Auto Driver Management System</p>
            </div>
          </div>
          <span className="hidden shrink-0 items-center gap-1.5 rounded border border-[#0D642F]/20 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-[#0D642F] sm:inline-flex">
            <Lock className="h-3.5 w-3.5" /> Administration Portal
          </span>
        </div>
        <div className="h-1 bg-[#F5A614]" />
      </header>

      {/* ===== Sign-in ===== */}
      <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
        <div className="grid w-full max-w-4xl overflow-hidden rounded-lg border border-slate-200 bg-white shadow-md lg:grid-cols-[1fr_1.1fr]">
          {/* information panel (computer) */}
          <aside className="hidden flex-col bg-[#0D642F] p-8 text-white lg:flex">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#F5A614]">Authorised access</p>
            <h2 className="mt-2 font-heading text-2xl font-bold leading-snug">Administration Portal</h2>
            <p className="mt-2 text-sm leading-relaxed text-emerald-50/85">
              Registration, records and monitoring of the lady auto drivers of the Shishu Mandir Women Auto Programme.
            </p>
            <div className="my-6 h-px bg-white/15" />
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-50/70">Who signs in here</p>
            <ul className="mt-3 space-y-4">
              {roles.map(({ icon: Icon, t, d }) => (
                <li key={t} className="flex gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-white/10 text-[#F5A614]">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold">{t}</span>
                    <span className="block text-xs leading-relaxed text-emerald-50/75">{d}</span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-auto pt-8 text-xs text-emerald-50/60">
              The dashboard that opens depends on the role of your account.
            </p>
          </aside>

          {/* form */}
          <div className="p-6 sm:p-10">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded bg-emerald-50 text-[#0D642F]">
                {setupMode ? <KeyRound className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
              </span>
              <div>
                <h1 className="font-heading text-xl font-bold text-slate-900">
                  {setupMode ? 'First-time setup' : 'Sign in'}
                </h1>
                <p className="text-[13px] text-slate-500">
                  {setupMode
                    ? 'Create the Super Admin account for this panel.'
                    : 'Use the e-mail and password issued to you.'}
                </p>
              </div>
            </div>
            <div className="mt-5 h-px bg-slate-200" />

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {setupMode &&
                field('name', 'Full name', User, {
                  required: true,
                  value: name,
                  onChange: (e) => setName(e.target.value),
                  placeholder: 'Your full name',
                  autoComplete: 'name',
                })}

              {field('email', 'E-mail address', Mail, {
                type: 'email',
                required: true,
                value: email,
                onChange: (e) => setEmail(e.target.value),
                placeholder: 'name@example.com',
                autoComplete: 'username',
              })}

              {field(
                'password',
                'Password',
                Lock,
                {
                  type: showPassword ? 'text' : 'password',
                  required: true,
                  value: password,
                  onChange: (e) => setPassword(e.target.value),
                  placeholder: setupMode ? 'At least 8 characters' : 'Password',
                  autoComplete: setupMode ? 'new-password' : 'current-password',
                },
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              )}

              {setupMode &&
                field('confirm', 'Confirm password', Lock, {
                  type: showPassword ? 'text' : 'password',
                  required: true,
                  value: confirm,
                  onChange: (e) => setConfirm(e.target.value),
                  placeholder: 'Type it again',
                  autoComplete: 'new-password',
                })}

              {!setupMode && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setForgotOpen(!forgotOpen);
                      setResetSentTo('');
                    }}
                    className="text-[13px] font-semibold text-[#0D642F] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              {forgotOpen && !setupMode && (
                resetSentTo ? (
                  <div role="status" className="space-y-1.5 rounded border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] text-emerald-900">
                    <p>
                      If <strong>{resetSentTo}</strong> is the e-mail of an account here, a reset link has been sent to it.
                    </p>
                    <p>
                      It comes from <strong>noreply@shishu-mandir-app.firebaseapp.com</strong> within a few minutes.{' '}
                      <strong>Check the Spam and Promotions folders too.</strong>
                    </p>
                    <p>
                      No e-mail? Check the address is exactly the one your account was made with, or ask the Super Admin to
                      set a new password for you.{' '}
                      <button type="button" onClick={sendReset} disabled={resetBusy} className="font-bold underline cursor-pointer disabled:opacity-60">
                        {resetBusy ? 'Sending…' : 'Send again'}
                      </button>
                    </p>
                  </div>
                ) : (
                  <div className="rounded border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-900">
                    A reset link will be e-mailed to <strong>{email.trim() || 'the e-mail entered above'}</strong>.{' '}
                    <button type="button" onClick={sendReset} disabled={resetBusy} className="font-bold underline cursor-pointer disabled:opacity-60">
                      {resetBusy ? 'Sending…' : 'Send link'}
                    </button>
                  </div>
                )
              )}

              {error && (
                <p role="alert" className="rounded border border-red-200 bg-red-50 px-4 py-3 text-[13px] font-medium text-red-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[#0D642F] text-sm font-semibold text-white shadow-sm transition hover:bg-[#0B5528] disabled:opacity-60 cursor-pointer"
              >
                {busy ? 'Please wait…' : setupMode ? 'Create account' : 'Sign in'}
                {!busy && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>

            <p className="mt-6 flex items-start gap-2 rounded border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs leading-relaxed text-slate-600">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0D642F]" />
              For authorised personnel only. To get an account, contact the Super Admin.
            </p>
          </div>
        </div>
      </main>

      {/* ===== Footer ===== */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-1 px-4 py-3 text-xs text-slate-500 sm:flex-row sm:px-6">
          <p>© {new Date().getFullYear()} Shishu Mandir. All rights reserved.</p>
          <p>Women Auto Driver Management System</p>
        </div>
      </footer>
    </div>
  );
};
