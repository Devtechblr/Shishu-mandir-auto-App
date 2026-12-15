// Super Admin: send a notification (meeting, holiday, notice...) to every driver's app
import React, { useMemo, useState } from 'react';
import { BellRing, Send, Trash2, CalendarDays, Users, Clock } from 'lucide-react';
import { useApp } from '../../context/AppContext';

const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const niceDate = (iso: string) =>
  new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

// Quick starting points; the Super Admin edits the text before sending
const TEMPLATES = [
  {
    label: 'Meeting',
    title: 'Drivers meeting',
    message: 'All drivers must attend a meeting on [day, date] at [time] at [place]. Please be on time.',
  },
  { label: 'Holiday', title: 'Holiday notice', message: 'There is a holiday on [date] for [reason].' },
  { label: 'Training', title: 'Training session', message: 'A training session is on [date] at [time] at [place].' },
  { label: 'Documents', title: 'Bring your documents', message: 'Please bring your licence, RC and insurance papers to the office by [date].' },
];

const inputClass =
  'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#168D45] focus:ring-2 focus:ring-[#168D45]/20';

export const DriverNotificationsPage: React.FC = () => {
  const { announcements, sendAnnouncement, deleteAnnouncement, drivers, showToast } = useApp();
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [date, setDate] = useState(todayIso());
  const [busy, setBusy] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const appUsers = drivers.filter((d) => d.appRegistered).length;
  const today = todayIso();
  const { upcoming, past } = useMemo(
    () => ({
      upcoming: announcements.filter((a) => a.date > today),
      past: announcements.filter((a) => a.date <= today),
    }),
    [announcements, today]
  );

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (/\[[^\]]+\]/.test(title + message)) {
      showToast({ type: 'error', title: 'Fill in the blanks', message: 'Replace the [ ] parts with the real details.' });
      return;
    }
    setBusy(true);
    try {
      await sendAnnouncement({ title, message, date });
      setTitle('');
      setMessage('');
      setDate(todayIso());
    } catch (err: any) {
      showToast({ type: 'error', title: 'Not sent', message: err?.message || 'Please try again.' });
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    try {
      await deleteAnnouncement(id);
    } catch (err: any) {
      showToast({ type: 'error', title: 'Not removed', message: err?.message || 'Please try again.' });
    }
    setConfirmId(null);
  };

  const Item: React.FC<{ a: (typeof announcements)[number]; scheduled?: boolean }> = ({ a, scheduled }) => (
    <li className="flex gap-3 px-5 py-4">
      <span
        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
          scheduled ? 'bg-sky-50 text-sky-700' : 'bg-emerald-50 text-[#0D642F]'
        }`}
      >
        {scheduled ? <Clock className="h-4 w-4" /> : <BellRing className="h-4 w-4" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-slate-900">{a.title}</p>
        {a.message && <p className="mt-0.5 whitespace-pre-line text-sm text-slate-600">{a.message}</p>}
        <p className="mt-1.5 text-xs text-slate-500">
          {scheduled ? 'Shows on ' : 'Shown from '}
          {niceDate(a.date)}
          {a.sentBy ? ` · sent by ${a.sentBy}` : ''}
        </p>
      </div>
      {confirmId === a.id ? (
        <div className="flex shrink-0 items-start gap-2">
          <button
            onClick={() => remove(a.id)}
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
          onClick={() => setConfirmId(a.id)}
          className="h-8 w-8 shrink-0 inline-flex items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
          title="Remove from the drivers' app"
          aria-label={`Remove ${a.title}`}
        >
          <Trash2 className="h-4 w-4" />
        </button>
      )}
    </li>
  );

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0D642F]">Communication</p>
        <h1 className="mt-1 text-2xl font-extrabold text-slate-900 font-heading">Driver Notifications</h1>
        <p className="mt-1 text-sm text-slate-500">
          Inform all drivers about a meeting, holiday or anything else. It appears in the bell of the driver app.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        {/* Compose */}
        <form onSubmit={send} className="xl:col-span-2 h-fit space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-slate-900">New notification</h2>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
              <Users className="h-3.5 w-3.5" /> To all drivers ({appUsers} in the app)
            </span>
          </div>

          <div>
            <p className="mb-1.5 text-xs font-semibold text-slate-700">Start from</p>
            <div className="flex flex-wrap gap-2">
              {TEMPLATES.map((t) => (
                <button
                  key={t.label}
                  type="button"
                  onClick={() => {
                    setTitle(t.title);
                    setMessage(t.message);
                  }}
                  className="rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-600 hover:border-[#168D45] hover:text-[#0D642F] cursor-pointer"
                >
                  {t.label}
                </button>
              ))}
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
              rows={5}
              placeholder="Day, time, place and what drivers should do"
              className={inputClass}
            />
            <span className="mt-1 block text-right text-[11px] text-slate-400">{message.length}/1000</span>
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-700">Show to drivers from</span>
            <div className="relative">
              <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="date"
                value={date}
                min={today}
                onChange={(e) => setDate(e.target.value)}
                required
                className={`${inputClass} pl-9`}
              />
            </div>
            <span className="mt-1 block text-[11px] text-slate-500">
              {date === today ? 'Drivers get it now.' : 'Drivers get it on that morning.'}
            </span>
          </label>

          <button
            type="submit"
            disabled={busy}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0D642F] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#0B5528] disabled:opacity-60 cursor-pointer"
          >
            <Send className="h-4 w-4" /> {busy ? 'Sending…' : 'Send to all drivers'}
          </button>
        </form>

        {/* Sent */}
        <div className="xl:col-span-3 space-y-6">
          {upcoming.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
              <h2 className="border-b border-slate-100 px-5 py-4 text-sm font-bold text-slate-900">
                Scheduled ({upcoming.length})
              </h2>
              <ul className="divide-y divide-slate-100">
                {upcoming.map((a) => (
                  <Item key={a.id} a={a} scheduled />
                ))}
              </ul>
            </section>
          )}
          <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <h2 className="border-b border-slate-100 px-5 py-4 text-sm font-bold text-slate-900">Sent ({past.length})</h2>
            {past.length === 0 ? (
              <p className="p-5 text-sm text-slate-500">No notifications sent yet.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {past.map((a) => (
                  <Item key={a.id} a={a} />
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
