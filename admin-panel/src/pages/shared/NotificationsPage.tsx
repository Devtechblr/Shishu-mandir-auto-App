// Admin & Super Admin: send a notification to every driver, or a message to one driver.
// It appears in the bell of the driver app; "Seen" counts drivers who opened their notifications after it.
import React, { useMemo, useState } from 'react';
import {
  BellRing,
  CalendarDays,
  CheckCheck,
  Clock,
  Eye,
  FileText,
  GraduationCap,
  Megaphone,
  Search,
  Send,
  Sun,
  Trash2,
  TriangleAlert,
  UserRound,
  Users,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { SkeletonList } from '../../components/Skeleton';

const todayIso = () => new Date().toLocaleDateString('en-CA');
const niceDate = (iso: string) =>
  iso ? new Date(iso.length === 10 ? iso + 'T00:00:00' : iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const niceTime = (iso: string) =>
  iso ? new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';

export const KINDS = [
  {
    key: 'general',
    label: 'General',
    icon: Megaphone,
    tone: 'bg-emerald-50 text-[#0D642F] ring-emerald-200',
    title: '',
    message: '',
  },
  {
    key: 'meeting',
    label: 'Meeting',
    icon: CalendarDays,
    tone: 'bg-sky-50 text-sky-700 ring-sky-200',
    title: 'Drivers meeting',
    message: 'All drivers must attend a meeting on [day, date] at [time] at [place]. Please be on time.',
  },
  {
    key: 'holiday',
    label: 'Holiday',
    icon: Sun,
    tone: 'bg-amber-50 text-amber-700 ring-amber-200',
    title: 'Holiday notice',
    message: 'There is a holiday on [date] for [reason].',
  },
  {
    key: 'training',
    label: 'Training',
    icon: GraduationCap,
    tone: 'bg-violet-50 text-violet-700 ring-violet-200',
    title: 'Training session',
    message: 'A training session is on [date] at [time] at [place].',
  },
  {
    key: 'documents',
    label: 'Documents',
    icon: FileText,
    tone: 'bg-slate-100 text-slate-700 ring-slate-200',
    title: 'Bring your documents',
    message: 'Please bring your licence, RC and insurance papers to the office by [date].',
  },
  {
    key: 'urgent',
    label: 'Urgent',
    icon: TriangleAlert,
    tone: 'bg-red-50 text-red-700 ring-red-200',
    title: '',
    message: '',
  },
] as const;
const kindOf = (k: string) => KINDS.find((x) => x.key === k) || KINDS[0];

const inputClass =
  'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#168D45] focus:ring-2 focus:ring-[#168D45]/20';

type Row = {
  id: string;
  to: 'all' | 'one';
  toName: string;
  toPhone: string;
  kind: string;
  title: string;
  message: string;
  date: string; // all: the day it shows
  sentAt: string;
  sentBy: string;
  sentById: string;
  /** when drivers start seeing it (ms) */
  at: number;
};

export const NotificationsPage: React.FC = () => {
  const {
    session,
    drivers,
    announcements,
    driverMessages,
    sendAnnouncement,
    deleteAnnouncement,
    sendDriverMessage,
    deleteDriverMessage,
    showToast,
    loaded,
  } = useApp();

  const [to, setTo] = useState<'all' | 'one'>('all');
  const [driverId, setDriverId] = useState('');
  const [driverSearch, setDriverSearch] = useState('');
  const [kind, setKind] = useState('general');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [date, setDate] = useState(todayIso());
  const [busy, setBusy] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [tab, setTab] = useState<'all' | 'broadcast' | 'one'>('all');
  const [q, setQ] = useState('');

  const today = todayIso();
  const appDrivers = useMemo(() => drivers.filter((d) => d.appRegistered), [drivers]);
  const isSuper = session?.role === 'super-admin';

  const pickable = useMemo(() => {
    const t = driverSearch.trim().toLowerCase();
    return [...drivers]
      .filter((d) => !t || d.fullName.toLowerCase().includes(t) || d.phone.includes(t) || (d.autoRegistrationNumber || '').toLowerCase().includes(t))
      .sort((a, b) => Number(Boolean(b.appRegistered)) - Number(Boolean(a.appRegistered)) || a.fullName.localeCompare(b.fullName))
      .slice(0, 30);
  }, [drivers, driverSearch]);
  const chosen = drivers.find((d) => d.id === driverId);

  const rows = useMemo<Row[]>(() => {
    const a: Row[] = announcements.map((x) => ({
      id: 'a:' + x.id,
      to: 'all',
      toName: '',
      toPhone: '',
      kind: x.kind,
      title: x.title,
      message: x.message,
      date: x.date,
      sentAt: x.sentAt,
      sentBy: x.sentBy,
      sentById: x.sentById || '',
      at: Math.max(new Date(x.date + 'T08:00:00+05:30').getTime(), x.sentAt ? new Date(x.sentAt).getTime() : 0),
    }));
    const m: Row[] = driverMessages.map((x) => ({
      id: 'm:' + x.id,
      to: 'one',
      toName: x.toName,
      toPhone: x.toPhone,
      kind: x.kind,
      title: x.title,
      message: x.message,
      date: x.sentAt.slice(0, 10),
      sentAt: x.sentAt,
      sentBy: x.sentBy,
      sentById: x.sentById,
      at: new Date(x.sentAt).getTime(),
    }));
    return [...a, ...m].sort((x, y) => y.at - x.at);
  }, [announcements, driverMessages]);

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (tab === 'all' || (tab === 'broadcast' ? r.to === 'all' : r.to === 'one')) &&
        (!t || r.title.toLowerCase().includes(t) || r.message.toLowerCase().includes(t) || r.toName.toLowerCase().includes(t))
    );
  }, [rows, tab, q]);

  const seen = (r: Row) => {
    if (r.to === 'one') {
      const d = drivers.find((x) => x.phone === r.toPhone);
      return { n: d && (d.notifSeenAt || 0) >= r.at ? 1 : 0, of: 1 };
    }
    return { n: appDrivers.filter((d) => (d.notifSeenAt || 0) >= r.at).length, of: appDrivers.length };
  };

  const pickKind = (k: string) => {
    setKind(k);
    const t = kindOf(k);
    // fill the template only if the admin has not typed anything yet (or is still on another template)
    const onTemplate = !title || KINDS.some((x) => x.title && x.title === title);
    if (t.title && onTemplate) {
      setTitle(t.title);
      setMessage(t.message);
    }
  };

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (/\[[^\]]+\]/.test(title + message)) {
      showToast({ type: 'error', title: 'Fill in the blanks', message: 'Replace the [ ] parts with the real details.' });
      return;
    }
    if (to === 'one' && !chosen) {
      showToast({ type: 'error', title: 'Choose the driver', message: 'Search and pick the driver to send to.' });
      return;
    }
    setBusy(true);
    try {
      if (to === 'all') await sendAnnouncement({ title, message, date, kind });
      else await sendDriverMessage({ driverId, title, message, kind });
      setTitle('');
      setMessage('');
      setDate(todayIso());
      setKind('general');
    } catch (err: any) {
      showToast({ type: 'error', title: 'Not sent', message: err?.message || 'Please try again.' });
    } finally {
      setBusy(false);
    }
  };

  const remove = async (r: Row) => {
    try {
      if (r.to === 'all') await deleteAnnouncement(r.id.slice(2));
      else await deleteDriverMessage(r.id.slice(2));
    } catch (err: any) {
      showToast({ type: 'error', title: 'Not removed', message: err?.message || 'Please try again.' });
    }
    setConfirmId(null);
  };

  const K = kindOf(kind);
  const KIcon = K.icon;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0D642F]">Communication</p>
        <h1 className="mt-1 text-2xl font-extrabold text-slate-900 font-heading">Notifications</h1>
        <p className="mt-1 text-sm text-slate-500">
          Send a notice to every driver, or a message to one driver. It appears in the bell of the driver app.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        {/* Compose */}
        <form onSubmit={send} className="h-fit space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2">
          <h2 className="text-sm font-bold text-slate-900">New notification</h2>

          <div>
            <p className="mb-1.5 text-xs font-semibold text-slate-700">Send to</p>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Send to">
              {(
                [
                  ['all', Users, 'All drivers', `${appDrivers.length} in the app`],
                  ['one', UserRound, 'One driver', 'Personal message'],
                ] as const
              ).map(([v, Icon, label, sub]) => (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={to === v}
                  onClick={() => setTo(v)}
                  className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition cursor-pointer ${
                    to === v ? 'border-[#168D45] bg-emerald-50 ring-1 ring-[#168D45]' : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${to === v ? 'text-[#0D642F]' : 'text-slate-400'}`} />
                  <span>
                    <span className="block text-sm font-semibold text-slate-900">{label}</span>
                    <span className="block text-[11px] text-slate-500">{sub}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>

          {to === 'one' && (
            <div>
              <p className="mb-1.5 text-xs font-semibold text-slate-700">Driver</p>
              {chosen ? (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-[#168D45] bg-emerald-50/60 px-3.5 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{chosen.fullName}</p>
                    <p className="text-xs text-slate-500">
                      {chosen.phone} · {chosen.autoRegistrationNumber || 'No auto'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDriverId('')}
                    className="shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    Change
                  </button>
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200">
                  <div className="relative border-b border-slate-100">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      value={driverSearch}
                      onChange={(e) => setDriverSearch(e.target.value)}
                      placeholder="Search name, phone or auto number"
                      aria-label="Search drivers"
                      className="w-full rounded-t-xl bg-transparent py-2.5 pl-9 pr-3 text-sm outline-none"
                    />
                  </div>
                  <ul className="max-h-56 overflow-y-auto py-1">
                    {pickable.length === 0 && <li className="px-3.5 py-3 text-sm text-slate-500">No driver matches.</li>}
                    {pickable.map((d) => (
                      <li key={d.id}>
                        <button
                          type="button"
                          disabled={!d.appRegistered}
                          onClick={() => setDriverId(d.id)}
                          className="flex w-full items-center justify-between gap-2 px-3.5 py-2 text-left hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-medium text-slate-900">{d.fullName}</span>
                            <span className="block text-[11px] text-slate-500">
                              {d.phone} · {d.autoRegistrationNumber || 'No auto'}
                            </span>
                          </span>
                          {!d.appRegistered && <span className="shrink-0 text-[11px] text-slate-500">Not in the app</span>}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          <div>
            <p className="mb-1.5 text-xs font-semibold text-slate-700">Type</p>
            <div className="flex flex-wrap gap-2">
              {KINDS.map((k) => {
                const Icon = k.icon;
                const on = kind === k.key;
                return (
                  <button
                    key={k.key}
                    type="button"
                    aria-pressed={on}
                    onClick={() => pickKind(k.key)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      on ? `${k.tone} ring-1 border-transparent` : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" /> {k.label}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-700">Title</span>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
              required
              placeholder="e.g. Drivers meeting on Saturday"
              className={inputClass}
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-700">Message</span>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={1000}
              rows={4}
              placeholder="Day, time, place and what the driver should do"
              className={inputClass}
            />
            <span className="mt-1 block text-right text-[11px] text-slate-500">{message.length}/1000</span>
          </label>

          {to === 'all' && (
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-700">Show to drivers from</span>
              <input type="date" value={date} min={today} onChange={(e) => setDate(e.target.value)} required className={inputClass} />
              <span className="mt-1 block text-[11px] text-slate-500">
                {date === today ? 'Drivers get it now.' : 'Drivers get it from 8 AM that day.'}
              </span>
            </label>
          )}

          {/* how it looks in the driver app */}
          {(title || message) && (
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Preview in the driver app</p>
              <div className="flex gap-3 rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200">
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 ${K.tone}`}>
                  <KIcon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900">{title || 'Title'}</p>
                  {message && <p className="mt-0.5 whitespace-pre-line text-xs text-slate-600">{message}</p>}
                </div>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={busy || (to === 'one' && !chosen)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0D642F] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#0B5528] disabled:opacity-60 cursor-pointer"
          >
            <Send className="h-4 w-4" />
            {busy ? 'Sending…' : to === 'all' ? `Send to all drivers` : chosen ? `Send to ${chosen.fullName}` : 'Choose a driver'}
          </button>
        </form>

        {/* Sent */}
        <div className="space-y-4 xl:col-span-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="inline-flex rounded-xl bg-slate-100 p-1" role="tablist">
              {(
                [
                  ['all', 'All'],
                  ['broadcast', 'To all drivers'],
                  ['one', 'To one driver'],
                ] as const
              ).map(([v, label]) => (
                <button
                  key={v}
                  role="tab"
                  aria-selected={tab === v}
                  onClick={() => setTab(v)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    tab === v ? 'bg-white text-[#0D642F] shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="relative sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search sent notifications"
                aria-label="Search sent notifications"
                className={`${inputClass} py-2 pl-9`}
              />
            </div>
          </div>

          {!loaded.notices ? (
            <SkeletonList rows={4} title={false} />
          ) : (
            <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
              {shown.length === 0 ? (
                <div className="flex flex-col items-center gap-2 px-5 py-12 text-center">
                  <BellRing className="h-8 w-8 text-slate-300" />
                  <p className="text-sm font-medium text-slate-600">{rows.length ? 'Nothing matches.' : 'No notifications sent yet.'}</p>
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {shown.map((r) => {
                    const k = kindOf(r.kind);
                    const Icon = k.icon;
                    const scheduled = r.to === 'all' && r.date > today;
                    const s = seen(r);
                    const canRemove = isSuper || (r.sentById && r.sentById === session?.userId);
                    return (
                      <li key={r.id} className="flex gap-3 px-5 py-4">
                        <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 ${k.tone}`}>
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <p className="font-semibold text-slate-900">{r.title}</p>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                r.to === 'all' ? 'bg-slate-100 text-slate-600' : 'bg-sky-50 text-sky-700'
                              }`}
                            >
                              {r.to === 'all' ? <Users className="h-3 w-3" /> : <UserRound className="h-3 w-3" />}
                              {r.to === 'all' ? 'All drivers' : r.toName}
                            </span>
                          </div>
                          {r.message && <p className="mt-0.5 whitespace-pre-line text-sm text-slate-600">{r.message}</p>}
                          <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                            {scheduled ? (
                              <span className="inline-flex items-center gap-1 font-medium text-sky-700">
                                <Clock className="h-3.5 w-3.5" /> Shows on {niceDate(r.date)}
                              </span>
                            ) : (
                              <span>{r.to === 'all' && r.date !== r.sentAt.slice(0, 10) ? `Shown from ${niceDate(r.date)}` : niceTime(r.sentAt) || niceDate(r.date)}</span>
                            )}
                            {r.sentBy && <span>by {r.sentBy}</span>}
                            {!scheduled && (
                              <span
                                className={`inline-flex items-center gap-1 font-medium ${s.n && s.n === s.of ? 'text-[#0D642F]' : 'text-slate-600'}`}
                                title="Drivers who opened their notifications after this was sent"
                              >
                                {s.n && s.n === s.of ? <CheckCheck className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                                {r.to === 'one' ? (s.n ? 'Seen' : 'Not seen yet') : `Seen by ${s.n} of ${s.of}`}
                              </span>
                            )}
                          </p>
                        </div>
                        {canRemove &&
                          (confirmId === r.id ? (
                            <div className="flex shrink-0 items-start gap-2">
                              <button
                                onClick={() => remove(r)}
                                className="rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
                              >
                                Remove
                              </button>
                              <button
                                onClick={() => setConfirmId(null)}
                                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                              >
                                Keep
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setConfirmId(r.id)}
                              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                              title="Remove from the driver app"
                              aria-label={`Remove ${r.title}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          ))}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
