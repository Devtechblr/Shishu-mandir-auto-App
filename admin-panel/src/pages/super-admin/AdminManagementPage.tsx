// Super Admin: the panel's admin accounts (Registration Admins and Admins)
import React, { useMemo, useState } from 'react';
import {
  UserPlus,
  Eye,
  EyeOff,
  Pencil,
  Trash2,
  X,
  KeyRound,
  Copy,
  Check,
  Mail,
  Phone,
  Search,
  Users,
  UserCheck,
  ClipboardList,
  ShieldCheck,
  CalendarDays,
  Clock,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AdminAccount } from '../../types';

type RoleFilter = 'all' | 'admin' | 'registration-admin';

const roleName = (r?: string) => (r === 'registration-admin' ? 'Registration Admin' : 'Admin');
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
  'h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#168D45] focus:outline-none focus:ring-2 focus:ring-[#168D45]/15 disabled:bg-slate-50 disabled:text-slate-500';
const labelClass = 'mb-1 block text-xs font-semibold text-slate-700';

const Modal: React.FC<{ title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }> = ({ title, onClose, children, wide }) => (
  <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-0 backdrop-blur-xs sm:items-center sm:p-4" role="dialog" aria-modal="true">
    <div
      className={`max-h-[94vh] w-full overflow-y-auto rounded-t-2xl bg-white shadow-2xl sm:rounded-xl ${wide ? 'sm:max-w-lg' : 'sm:max-w-md'}`}
    >
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4">
        <h3 className="text-base font-bold text-slate-900 font-heading">{title}</h3>
        <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer" aria-label="Close">
          <X className="h-5 w-5" />
        </button>
      </div>
      {children}
    </div>
  </div>
);

export const AdminManagementPage: React.FC = () => {
  const { admins, addAdmin, updateAdmin, deleteAdmin, resetPassword, setAdminPassword, showToast } = useApp();

  const [filter, setFilter] = useState<RoleFilter>('all');
  const [q, setQ] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState<AdminAccount | null>(null);
  const [viewingAdmin, setViewingAdmin] = useState<AdminAccount | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<AdminAccount | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [assignedHub, setAssignedHub] = useState('');
  const [role, setRole] = useState<'admin' | 'registration-admin'>('admin');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  // shown once after creating, so the Super Admin can pass the details on
  const [created, setCreated] = useState<{ name: string; email: string; password: string; changed?: boolean } | null>(null);
  // Edit: also give the admin a new password
  const [changePw, setChangePw] = useState(false);
  const [copied, setCopied] = useState(false);

  const counts = useMemo(
    () => ({
      all: admins.length,
      active: admins.filter((a) => a.status === 'Active').length,
      inactive: admins.filter((a) => a.status !== 'Active').length,
      reg: admins.filter((a) => a.role === 'registration-admin').length,
      admin: admins.filter((a) => a.role !== 'registration-admin').length,
    }),
    [admins]
  );

  const visible = useMemo(() => {
    const t = q.trim().toLowerCase();
    return [...admins]
      .filter((a) =>
        filter === 'all'
          ? true
          : filter === 'registration-admin'
            ? a.role === 'registration-admin'
            : a.role !== 'registration-admin'
      )
      .filter(
        (a) =>
          !t ||
          a.name.toLowerCase().includes(t) ||
          a.email.toLowerCase().includes(t) ||
          (a.phone || '').includes(t)
      )
      .sort((a, b) => (a.status === b.status ? a.name.localeCompare(b.name) : a.status === 'Active' ? -1 : 1));
  }, [admins, filter, q]);

  // easy to read out or type: no 0/O, 1/l/I
  const generatePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    const n = crypto.getRandomValues(new Uint32Array(10));
    const pw = Array.from(n, (x) => chars[x % chars.length]).join('') + '@' + ((n[0] % 90) + 10);
    setPassword(pw);
    setConfirm(pw);
    setShowPw(true);
  };

  const openAdd = () => {
    setEditingAdmin(null);
    setName('');
    setEmail('');
    setPhone('');
    setAssignedHub('');
    setRole('admin');
    setPassword('');
    setConfirm('');
    setShowPw(false);
    setFormError('');
    setShowModal(true);
  };

  const openEdit = (admin: AdminAccount) => {
    setViewingAdmin(null);
    setEditingAdmin(admin);
    setName(admin.name);
    setEmail(admin.email);
    setPhone(admin.phone);
    setAssignedHub(admin.assignedHub);
    setRole(admin.role === 'registration-admin' ? 'registration-admin' : 'admin');
    setChangePw(false);
    setPassword('');
    setConfirm('');
    setShowPw(false);
    setFormError('');
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (editingAdmin && !changePw) {
      updateAdmin(editingAdmin.id, { name, email, phone, assignedHub });
      setShowModal(false);
      return;
    }
    if (password.length < 8) return setFormError('Use a password of at least 8 characters.');
    if (password !== confirm) return setFormError('The two passwords do not match.');
    if (editingAdmin) {
      setBusy(true);
      try {
        await setAdminPassword(editingAdmin.id, password);
        const changedDetails =
          name !== editingAdmin.name || phone !== editingAdmin.phone || assignedHub !== editingAdmin.assignedHub;
        if (changedDetails) updateAdmin(editingAdmin.id, { name, email, phone, assignedHub });
        setShowModal(false);
        setCopied(false);
        setCreated({ name, email: editingAdmin.email, password, changed: true });
      } catch (err) {
        setFormError((err as Error).message);
      } finally {
        setBusy(false);
      }
      return;
    }
    setBusy(true);
    try {
      await addAdmin({ name, email, phone, assignedHub, status: 'Active', role }, password);
      setShowModal(false);
      setCopied(false);
      setCreated({ name, email: email.trim(), password });
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const copyDetails = async () => {
    if (!created) return;
    const text = `Shishu Mandir admin panel\nhttps://shishu-mandir-admin.web.app\nE-mail: ${created.email}\nPassword: ${created.password}\nYou can change it with "Forgot password?" on the sign-in page.`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      showToast({ type: 'error', title: 'Could not copy', message: 'Please write the details down instead.' });
    }
  };

  const sendReset = async (a: AdminAccount) => {
    try {
      await resetPassword(a.email);
      showToast({ type: 'success', title: 'Reset link sent', message: `${a.name} will get an e-mail at ${a.email} to set a new password.` });
    } catch (err) {
      showToast({ type: 'error', title: 'Not sent', message: (err as Error).message });
    }
  };

  const filters: { key: RoleFilter; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: counts.all },
    { key: 'registration-admin', label: 'Registration Admins', count: counts.reg },
    { key: 'admin', label: 'Admins', count: counts.admin },
  ];

  const stats = [
    { label: 'Total accounts', value: counts.all, icon: Users, tone: 'bg-slate-100 text-slate-700' },
    { label: 'Active', value: counts.active, icon: UserCheck, tone: 'bg-emerald-50 text-emerald-700' },
    { label: 'Registration Admins', value: counts.reg, icon: ClipboardList, tone: 'bg-sky-50 text-sky-700' },
    { label: 'Admins', value: counts.admin, icon: ShieldCheck, tone: 'bg-emerald-50 text-[#0D642F]' },
  ];

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0D642F]">Administration</p>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900 font-heading">Admin Accounts</h1>
          <p className="mt-1 text-sm text-slate-500">Create sign-ins for Registration Admins and Admins, change their details or password, and delete accounts.</p>
        </div>
        <button
          onClick={openAdd}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#0D642F] px-4 text-sm font-semibold text-white shadow-sm hover:bg-[#0B5528] cursor-pointer"
        >
          <UserPlus className="h-4 w-4" /> Add admin account
        </button>
      </div>

      {/* Counts */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, tone }) => (
          <div key={label} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${tone}`}>
              <Icon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-2xl font-extrabold leading-none text-slate-900 font-heading tabular-nums">{value}</p>
              <p className="mt-1 text-xs font-medium leading-tight text-slate-500">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-0.5">
          {filters.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition cursor-pointer ${
                filter === f.key ? 'bg-[#0D642F] text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {f.label}
              <span
                className={`rounded-full px-1.5 text-[11px] font-bold ${filter === f.key ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}`}
              >
                {f.count}
              </span>
            </button>
          ))}
        </div>
        <label className="relative lg:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, e-mail or phone"
            className="h-9 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-sm focus:border-[#168D45] focus:outline-none focus:ring-2 focus:ring-[#168D45]/15"
          />
        </label>
      </div>

      {/* Accounts */}
      {visible.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <Users className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-3 text-sm font-semibold text-slate-700">
            {admins.length === 0 ? 'No admin accounts yet' : 'No accounts match'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {admins.length === 0 ? 'Add the first Registration Admin or Admin.' : 'Try another filter or search.'}
          </p>
          {admins.length === 0 && (
            <button
              onClick={openAdd}
              className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-[#0D642F] px-4 text-sm font-semibold text-white hover:bg-[#0B5528] cursor-pointer"
            >
              <UserPlus className="h-4 w-4" /> Add admin account
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((a) => {
            const active = a.status === 'Active';
            const reg = a.role === 'registration-admin';
            return (
              <article
                key={a.id}
                className={`flex flex-col rounded-xl border bg-white shadow-sm transition hover:shadow-md ${active ? 'border-slate-200' : 'border-slate-200 bg-slate-50/60'}`}
              >
                <div className="flex items-start gap-3 p-4">
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-base font-bold text-white font-heading ${
                      active ? (reg ? 'bg-sky-700' : 'bg-[#0D642F]') : 'bg-slate-400'
                    }`}
                  >
                    {initials(a.name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-slate-900">{a.name}</p>
                    <p
                      className={`mt-0.5 inline-flex items-center gap-1 text-xs font-semibold ${reg ? 'text-sky-700' : 'text-[#0D642F]'}`}
                    >
                      {reg ? <ClipboardList className="h-3.5 w-3.5" /> : <ShieldCheck className="h-3.5 w-3.5" />}
                      {roleName(a.role)}
                    </p>
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${
                      active ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-rose-50 text-rose-700 ring-rose-200'
                    }`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                    {active ? 'Active' : 'Off'}
                  </span>
                </div>

                <dl className="space-y-1.5 border-t border-slate-100 px-4 py-3 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span className="truncate">{a.email}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>{a.phone || '—'}</span>
                  </div>
                </dl>

                <div className="mt-auto grid grid-cols-3 border-t border-slate-100 text-xs font-semibold">
                  <button
                    onClick={() => setViewingAdmin(a)}
                    className="flex items-center justify-center gap-1.5 py-2.5 text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5" /> View
                  </button>
                  <button
                    onClick={() => openEdit(a)}
                    className="flex items-center justify-center gap-1.5 border-x border-slate-100 py-2.5 text-[#0D642F] hover:bg-emerald-50/60 cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button
                    onClick={() => setConfirmDelete(a)}
                    className="flex items-center justify-center gap-1.5 py-2.5 text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add / Edit */}
      {showModal && (
        <Modal title={editingAdmin ? 'Edit admin account' : 'Add admin account'} onClose={() => setShowModal(false)} wide>
          <form onSubmit={handleSave} className="space-y-4 p-5">
            {!editingAdmin && (
              <div>
                <p className={labelClass}>Role</p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {(
                    [
                      { v: 'registration-admin', t: 'Registration Admin', d: 'Registers new drivers, steps 1 to 6', icon: ClipboardList },
                      { v: 'admin', t: 'Admin', d: 'Daily monitoring of drivers', icon: ShieldCheck },
                    ] as const
                  ).map((o) => (
                    <label
                      key={o.v}
                      className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 transition ${
                        role === o.v ? 'border-[#168D45] bg-emerald-50/60 ring-1 ring-[#168D45]' : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="role"
                        value={o.v}
                        checked={role === o.v}
                        onChange={() => setRole(o.v)}
                        className="mt-0.5 accent-[#0D642F]"
                      />
                      <span>
                        <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                          <o.icon className="h-3.5 w-3.5 text-[#0D642F]" /> {o.t}
                        </span>
                        <span className="mt-0.5 block text-[11px] text-slate-500">{o.d}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label htmlFor="am-name" className={labelClass}>
                Full name *
              </label>
              <input id="am-name" required value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="am-email" className={labelClass}>
                  E-mail (sign-in) *
                </label>
                <input
                  id="am-email"
                  type="email"
                  required
                  disabled={Boolean(editingAdmin)}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="am-phone" className={labelClass}>
                  Phone *
                </label>
                <input id="am-phone" type="tel" inputMode="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} />
              </div>
            </div>

            {editingAdmin && (
              <label
                className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg border p-3.5 transition ${
                  changePw ? 'border-[#168D45] bg-emerald-50/50' : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-[#0D642F]">
                    <KeyRound className="h-4 w-4" />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-slate-900">Change password</span>
                    <span className="block text-[11px] text-slate-500">Set a new sign-in password for this admin</span>
                  </span>
                </span>
                <input
                  type="checkbox"
                  role="switch"
                  checked={changePw}
                  onChange={(e) => {
                    setChangePw(e.target.checked);
                    setFormError('');
                    if (!e.target.checked) {
                      setPassword('');
                      setConfirm('');
                    }
                  }}
                  className="peer sr-only"
                />
                <span
                  aria-hidden="true"
                  className={`relative h-6 w-11 shrink-0 rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-[#168D45]/40 ${
                    changePw ? 'bg-[#0D642F]' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${changePw ? 'left-[22px]' : 'left-0.5'}`}
                  />
                </span>
              </label>
            )}

            {(!editingAdmin || changePw) && (
              <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <KeyRound className="h-3.5 w-3.5 text-[#0D642F]" /> {editingAdmin ? 'New password *' : 'Sign-in password *'}
                  </p>
                  <button type="button" onClick={generatePassword} className="text-xs font-semibold text-[#0D642F] hover:underline cursor-pointer">
                    Generate one
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="relative">
                    <input
                      type={showPw ? 'text' : 'password'}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 8 characters"
                      aria-label={editingAdmin ? 'New password' : 'Password'}
                      className={`${inputClass} pr-10`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw(!showPw)}
                      className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-slate-400 hover:text-slate-700 cursor-pointer"
                      aria-label={showPw ? 'Hide password' : 'Show password'}
                    >
                      {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <input
                    type={showPw ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    placeholder="Confirm: type it again"
                    aria-label="Confirm password"
                    className={inputClass}
                  />
                </div>
                {confirm && password !== confirm && (
                  <p className="text-[11px] font-medium text-red-600">The two passwords do not match yet.</p>
                )}
                {confirm && password === confirm && password.length >= 8 && (
                  <p className="flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                    <Check className="h-3.5 w-3.5" /> Passwords match
                  </p>
                )}
                <p className="text-[11px] leading-relaxed text-slate-500">
                  {editingAdmin
                    ? 'The old password stops working at once and the admin is signed out. Give them the new one.'
                    : 'Give this password to the admin. They can change it later with “Forgot password?” or from their Profile.'}
                </p>
              </div>
            )}

            {formError && (
              <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {formError}
              </p>
            )}

            <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="h-10 rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="h-10 rounded-lg bg-[#0D642F] px-5 text-sm font-semibold text-white hover:bg-[#0B5528] disabled:opacity-60 cursor-pointer"
              >
                {busy ? (editingAdmin ? 'Saving…' : 'Creating…') : editingAdmin ? (changePw ? 'Save and change password' : 'Save changes') : 'Create account'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Delete confirmation */}
      {confirmDelete && (
        <Modal title="Delete this account?" onClose={() => !deleting && setConfirmDelete(null)}>
          <div className="space-y-4 p-5">
            <div className="flex items-start gap-3 rounded-lg border border-rose-200 bg-rose-50 p-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-rose-600">
                <Trash2 className="h-4 w-4" />
              </span>
              <div className="min-w-0 text-sm">
                <p className="font-semibold text-slate-900">{confirmDelete.name}</p>
                <p className="text-xs text-slate-600">
                  {roleName(confirmDelete.role)} · <span className="break-all">{confirmDelete.email}</span>
                </p>
              </div>
            </div>
            <p className="text-sm text-slate-600">
              They will be signed out and can no longer sign in to the admin panel. This cannot be undone. Drivers and
              applications they worked on are kept.
            </p>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                onClick={() => setConfirmDelete(null)}
                disabled={deleting}
                className="h-10 rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
              >
                Cancel
              </button>
              <button
                disabled={deleting}
                onClick={async () => {
                  setDeleting(true);
                  try {
                    await deleteAdmin(confirmDelete.id);
                    setConfirmDelete(null);
                  } catch (err) {
                    showToast({ type: 'error', title: 'Not deleted', message: (err as Error).message });
                  } finally {
                    setDeleting(false);
                  }
                }}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-5 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" /> {deleting ? 'Deleting…' : 'Delete account'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Details to give the new admin */}
      {created && (
        <Modal title={created.changed ? 'Password changed' : 'Account created'} onClose={() => setCreated(null)}>
          <div className="space-y-4 p-5">
            <p className="text-sm text-slate-600">Give {created.changed ? 'the new' : 'these'} sign-in details to {created.name}.</p>
            <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
              <p className="flex justify-between gap-3">
                <span className="text-slate-500">Sign-in page</span>
                <span className="break-all text-right font-medium text-slate-900">shishu-mandir-admin.web.app</span>
              </p>
              <p className="flex justify-between gap-3">
                <span className="text-slate-500">E-mail</span>
                <span className="break-all text-right font-medium text-slate-900">{created.email}</span>
              </p>
              <p className="flex justify-between gap-3">
                <span className="text-slate-500">Password</span>
                <span className="break-all text-right font-mono font-semibold text-slate-900">{created.password}</span>
              </p>
            </div>
            <p className="text-xs text-slate-500">This password is shown only now. The admin can change it later.</p>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                onClick={copyDetails}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {copied ? <Check className="h-4 w-4 text-[#0D642F]" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied' : 'Copy details'}
              </button>
              <button
                onClick={() => setCreated(null)}
                className="h-10 rounded-lg bg-[#0D642F] px-5 text-sm font-semibold text-white hover:bg-[#0B5528] cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* View */}
      {viewingAdmin && (
        <Modal title="Admin account" onClose={() => setViewingAdmin(null)}>
          <div className="space-y-4 p-5">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-xl text-lg font-bold text-white font-heading ${
                  viewingAdmin.status === 'Active' ? (viewingAdmin.role === 'registration-admin' ? 'bg-sky-700' : 'bg-[#0D642F]') : 'bg-slate-400'
                }`}
              >
                {initials(viewingAdmin.name)}
              </div>
              <div className="min-w-0">
                <p className="truncate text-base font-bold text-slate-900">{viewingAdmin.name}</p>
                <p className="text-xs font-semibold text-[#0D642F]">
                  {roleName(viewingAdmin.role)} · {viewingAdmin.status === 'Active' ? 'Active' : 'Switched off'}
                </p>
              </div>
            </div>
            <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200 text-sm">
              {[
                { icon: Mail, k: 'E-mail', v: viewingAdmin.email },
                { icon: Phone, k: 'Phone', v: viewingAdmin.phone || '—' },
                { icon: CalendarDays, k: 'Added on', v: niceDate(viewingAdmin.joinedDate) },
                { icon: Clock, k: 'Last sign-in', v: niceDate(viewingAdmin.lastActive) },
              ].map(({ icon: Icon, k, v }) => (
                <div key={k} className="flex items-center gap-3 px-3.5 py-2.5">
                  <Icon className="h-4 w-4 shrink-0 text-slate-400" />
                  <dt className="w-24 shrink-0 text-xs text-slate-500">{k}</dt>
                  <dd className="min-w-0 break-all font-medium text-slate-900">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
              <button
                onClick={() => sendReset(viewingAdmin)}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Mail className="h-4 w-4" /> Send password reset link
              </button>
              <button
                onClick={() => openEdit(viewingAdmin)}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#0D642F] px-4 text-sm font-semibold text-white hover:bg-[#0B5528] cursor-pointer"
              >
                <Pencil className="h-4 w-4" /> Edit
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
