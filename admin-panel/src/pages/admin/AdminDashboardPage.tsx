// Admin: daily monitoring of the drivers' entries (km, earnings, km-meter photo),
// who has not reported, and who earns the most this month.
import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  Route,
  IndianRupee,
  Phone,
  Trophy,
  CalendarX2,
  ArrowRight,
  Smartphone,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { MeterPhoto } from '../../components/MeterPhoto';

const pad = (n: number) => String(n).padStart(2, '0');
const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (key: string, by: number) => {
  const d = new Date(key + 'T00:00:00');
  d.setDate(d.getDate() + by);
  return isoDay(d);
};
const inr = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');
const km = (n: number) => `${(Math.round(n * 10) / 10).toLocaleString('en-IN')} km`;
const longDay = (key: string) =>
  new Date(key + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const shortDay = (key: string) => new Date(key + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
const timeOf = (iso: string) => (iso ? new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) : '');
const daysBetween = (a: string, b: string) => Math.round((new Date(b + 'T00:00:00').getTime() - new Date(a + 'T00:00:00').getTime()) / 86400000);

export const AdminDashboardPage: React.FC = () => {
  const { drivers, dailyEntries, session } = useApp();
  const today = isoDay(new Date());
  const [day, setDay] = useState(today);
  const month = day.slice(0, 7);

  const data = useMemo(() => {
    // drivers who have the driver app and are not marked absent (on leave) are expected to report
    const reporting = drivers.filter((d) => d.appRegistered && d.status === 'Active');
    const notInApp = drivers.filter((d) => !d.appRegistered).length;
    const byDriver = new Map<string, typeof dailyEntries>();
    for (const e of dailyEntries) {
      if (!byDriver.has(e.driverId)) byDriver.set(e.driverId, []);
      byDriver.get(e.driverId)!.push(e);
    }
    const dayEntries = dailyEntries.filter((e) => e.date === day);
    const reportedIds = new Set(dayEntries.map((e) => e.driverId));

    const reported = dayEntries
      .map((e) => ({ e, d: drivers.find((x) => x.id === e.driverId) }))
      .filter((r) => r.d)
      .sort((a, b) => b.e.earnings - a.e.earnings);

    const notReported = reporting
      .filter((d) => !reportedIds.has(d.id))
      .map((d) => {
        const last = (byDriver.get(d.id) || []).filter((e) => e.date < day).reduce((m, e) => (e.date > m ? e.date : m), '');
        return { d, last, gap: last ? daysBetween(last, day) : null };
      })
      .sort((a, b) => (b.gap ?? 9999) - (a.gap ?? 9999));

    // month up to the chosen day
    const daysSoFar = Number(day.slice(8, 10));
    const monthRows = reporting.map((d) => {
      const mine = (byDriver.get(d.id) || []).filter((e) => e.date.startsWith(month) && e.date <= day);
      const firstDay = d.joinedDate && d.joinedDate.startsWith(month) ? Number(d.joinedDate.slice(8, 10)) : 1;
      const expected = Math.max(0, daysSoFar - firstDay + 1);
      return {
        d,
        days: mine.length,
        km: mine.reduce((s, e) => s + e.km, 0),
        earnings: mine.reduce((s, e) => s + e.earnings, 0),
        missed: Math.max(0, expected - mine.length),
      };
    });
    const top = [...monthRows].filter((r) => r.days > 0).sort((a, b) => b.earnings - a.earnings).slice(0, 5);
    const missed = [...monthRows].filter((r) => r.missed > 0).sort((a, b) => b.missed - a.missed).slice(0, 5);

    // last 7 days: how many reported each day
    const week = Array.from({ length: 7 }, (_, i) => {
      const k = addDays(day, i - 6);
      const n = new Set(dailyEntries.filter((e) => e.date === k).map((e) => e.driverId)).size;
      return { k, n };
    });

    return {
      reporting,
      notInApp,
      reported,
      notReported,
      dayKm: dayEntries.reduce((s, e) => s + e.km, 0),
      dayEarnings: dayEntries.reduce((s, e) => s + e.earnings, 0),
      top,
      missed,
      week,
      monthTotals: monthRows.reduce((t, r) => ({ km: t.km + r.km, earnings: t.earnings + r.earnings }), { km: 0, earnings: 0 }),
    };
  }, [drivers, dailyEntries, day, month]);

  const expected = data.reporting.length;
  const pct = expected ? Math.round((data.reported.length / expected) * 100) : 0;
  const monthName = new Date(day + 'T00:00:00').toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  const tiles = [
    { label: 'Reported', value: `${data.reported.length} / ${expected}`, sub: `${pct}% of drivers`, icon: CheckCircle2, tone: 'text-emerald-600' },
    {
      label: 'Not reported',
      value: String(data.notReported.length),
      sub: data.notReported.length ? 'Follow up below' : 'Everyone reported',
      icon: AlertTriangle,
      tone: data.notReported.length ? 'text-amber-500' : 'text-emerald-600',
    },
    { label: 'Kilometres', value: km(data.dayKm), sub: `${km(data.monthTotals.km)} this month`, icon: Route, tone: 'text-[#168D45]' },
    { label: 'Earnings', value: inr(data.dayEarnings), sub: `${inr(data.monthTotals.earnings)} this month`, icon: IndianRupee, tone: 'text-[#168D45]' },
  ];

  const reportLink = (id: string) => `/admin/drivers/${id}/report`;
  const nameLink = (id: string, name: string) => (
    <Link to={reportLink(id)} className="block truncate text-sm font-semibold text-slate-900 hover:text-[#0D642F] hover:underline">
      {name}
    </Link>
  );

  return (
    <div className="space-y-6">
      {/* Title + day */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0D642F]">Daily monitoring</p>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900 font-heading">Hello, {session?.name?.split(' ')[0] || 'Admin'}</h1>
          <p className="mt-1 text-sm text-slate-500">The drivers' km, earnings and meter photos, day by day.</p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm">
          <button
            onClick={() => setDay(addDays(day, -1))}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
            aria-label="Previous day"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <input
            type="date"
            value={day}
            max={today}
            onChange={(e) => e.target.value && setDay(e.target.value)}
            className="h-9 min-w-0 flex-1 rounded-lg border border-slate-200 px-2 text-sm font-medium text-slate-800"
            aria-label="Day"
          />
          <button
            onClick={() => setDay(addDays(day, 1))}
            disabled={day >= today}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
            aria-label="Next day"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          {day !== today && (
            <button onClick={() => setDay(today)} className="h-9 shrink-0 rounded-lg bg-[#0D642F] px-3 text-xs font-semibold text-white hover:bg-[#0B5528] cursor-pointer">
              Today
            </button>
          )}
        </div>
      </div>

      <h2 className="-mb-2 text-base font-bold text-slate-900 font-heading">
        {day === today ? 'Today · ' : ''}
        {longDay(day)}
      </h2>

      {/* Figures */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {tiles.map(({ label, value, sub, icon: Icon, tone }) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</p>
              <Icon className={`h-4 w-4 shrink-0 ${tone}`} />
            </div>
            <p className="mt-2 truncate text-xl font-extrabold text-slate-900 font-heading sm:text-2xl">{value}</p>
            <p className="mt-0.5 truncate text-xs text-slate-500">{sub}</p>
          </div>
        ))}
      </div>

      {/* Reporting over the last 7 days */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-3 flex items-baseline justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900">Drivers who reported, last 7 days</h3>
          <p className="text-xs text-slate-500">out of {expected} · tap a day</p>
        </div>
        <div className="grid grid-cols-7 gap-1.5 sm:gap-3">
          {data.week.map(({ k, n }) => {
            const share = expected ? n / expected : 0;
            return (
              <button
                key={k}
                onClick={() => setDay(k)}
                className={`flex flex-col items-center gap-1.5 rounded-lg p-1 cursor-pointer ${k === day ? 'bg-emerald-50 ring-1 ring-[#168D45]' : 'hover:bg-slate-50'}`}
                title={`${shortDay(k)}: ${n} of ${expected} reported`}
              >
                <div className="flex h-16 w-full max-w-10 items-end overflow-hidden rounded-md bg-slate-100">
                  <div
                    className={`w-full rounded-md ${share >= 1 ? 'bg-[#168D45]' : share >= 0.5 ? 'bg-[#168D45]/70' : 'bg-[#F5A614]'}`}
                    style={{ height: `${Math.max(n ? 8 : 0, share * 100)}%` }}
                  />
                </div>
                <span className="text-[11px] font-bold tabular-nums text-slate-900">{n}</span>
                <span className="text-[10px] text-slate-500">{new Date(k + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short' })}</span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        {/* Entries of the day */}
        <section className="rounded-xl border border-slate-200 bg-white shadow-sm xl:col-span-3">
          <header className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 sm:px-5">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Reported ({data.reported.length})
            </h3>
            <span className="text-xs text-slate-500">Tap a photo to open it</span>
          </header>
          {data.reported.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-slate-500">No entries for this day yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.reported.map(({ e, d }) => (
                <li key={e.driverId} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                  <MeterPhoto path={e.photoPath} caption={`${d!.fullName} · ${shortDay(e.date)} · ${km(e.km)} · ${inr(e.earnings)}`} />
                  <div className="min-w-0 flex-1">
                    {nameLink(d!.id, d!.fullName)}
                    <p className="truncate text-xs text-slate-500">
                      {d!.autoRegistrationNumber || d!.phone}
                      {e.savedAt && ` · saved ${timeOf(e.savedAt)}`}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold tabular-nums text-slate-900">{inr(e.earnings)}</p>
                    <p className="text-xs tabular-nums text-slate-500">{km(e.km)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Not reported */}
        <section className="rounded-xl border border-slate-200 bg-white shadow-sm xl:col-span-2">
          <header className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 sm:px-5">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <AlertTriangle className="h-4 w-4 text-amber-500" /> Not reported ({data.notReported.length})
            </h3>
          </header>
          {data.notReported.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-slate-500">{expected ? 'Every driver reported.' : 'No drivers use the driver app yet.'}</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.notReported.map(({ d, last, gap }) => (
                <li key={d.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                  <div className="min-w-0 flex-1">
                    {nameLink(d.id, d.fullName)}
                    <p className={`truncate text-xs ${gap === null || gap > 2 ? 'text-rose-600' : 'text-slate-500'}`}>
                      {last ? `Last entry ${shortDay(last)}${gap && gap > 1 ? ` · ${gap} days ago` : ''}` : 'No entries yet'}
                    </p>
                  </div>
                  <a
                    href={`tel:${d.phone}`}
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-[#0D642F] hover:bg-emerald-50"
                    aria-label={`Call ${d.fullName}`}
                  >
                    <Phone className="h-3.5 w-3.5" /> Call
                  </a>
                </li>
              ))}
            </ul>
          )}
          {data.notInApp > 0 && (
            <p className="flex items-start gap-1.5 border-t border-slate-100 px-4 py-3 text-[11px] text-slate-500 sm:px-5">
              <Smartphone className="mt-0.5 h-3 w-3 shrink-0" />
              {data.notInApp} registered driver{data.notInApp === 1 ? ' has' : 's have'} not signed up in the driver app yet and{' '}
              {data.notInApp === 1 ? 'is' : 'are'} not counted.
            </p>
          )}
        </section>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Top earners */}
        <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <header className="border-b border-slate-100 px-4 py-3 sm:px-5">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Trophy className="h-4 w-4 text-[#F5A614]" /> Top earners · {monthName}
            </h3>
          </header>
          {data.top.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-slate-500">No entries this month yet.</p>
          ) : (
            <ol className="divide-y divide-slate-100">
              {data.top.map((r, i) => (
                <li key={r.d.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      i === 0 ? 'bg-[#F5A614] text-slate-950' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    {nameLink(r.d.id, r.d.fullName)}
                    <p className="text-xs text-slate-500">
                      {r.days} day{r.days === 1 ? '' : 's'} · {km(r.km)}
                    </p>
                  </div>
                  <p className="text-sm font-bold tabular-nums text-slate-900">{inr(r.earnings)}</p>
                </li>
              ))}
            </ol>
          )}
        </section>

        {/* Most missed days */}
        <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <header className="border-b border-slate-100 px-4 py-3 sm:px-5">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <CalendarX2 className="h-4 w-4 text-rose-500" /> Most days not reported · {monthName}
            </h3>
          </header>
          {data.missed.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-slate-500">No missed days this month.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.missed.map((r) => (
                <li key={r.d.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                  <div className="min-w-0 flex-1">
                    {nameLink(r.d.id, r.d.fullName)}
                    <p className="text-xs text-slate-500">
                      Reported {r.days} day{r.days === 1 ? '' : 's'}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700 ring-1 ring-rose-200">
                    {r.missed} missed
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <Link
        to="/admin/drivers"
        className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 text-sm font-semibold text-slate-900 shadow-sm hover:border-[#168D45] hover:text-[#0D642F]"
      >
        All drivers, with each one's daily, monthly and yearly report
        <ArrowRight className="h-4 w-4 shrink-0" />
      </Link>
    </div>
  );
};
