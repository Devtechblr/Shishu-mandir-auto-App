// Super Admin dashboard: drivers, active drivers, total km, total earnings - all live from the driver app
import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Users, UserCheck, Route, IndianRupee, ArrowRight, Trophy, CalendarDays } from 'lucide-react';
import { useApp } from '../../context/AppContext';

const inr = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');
const num = (n: number) => Math.round(n).toLocaleString('en-IN');
const monthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
const monthName = (key: string) =>
  new Date(key + '-01T00:00:00').toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });

// ---------- headline tile ----------
const Kpi: React.FC<{
  label: string;
  value: string;
  sub: string;
  icon: React.ElementType;
  to: string;
}> = ({ label, value, sub, icon: Icon, to }) => (
  <Link
    to={to}
    className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
  >
    <span className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0D642F] to-[#F5A614]" />
    <div className="flex items-start justify-between gap-3">
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-[#0D642F]">
        <Icon className="h-4 w-4" />
      </span>
    </div>
    <p className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 font-heading">{value}</p>
    <p className="mt-1 text-xs text-slate-500">{sub}</p>
    <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#0D642F] opacity-0 transition group-hover:opacity-100">
      View details <ArrowRight className="h-3 w-3" />
    </span>
  </Link>
);

// ---------- one-series monthly bar chart with hover tooltips ----------
const MonthBars: React.FC<{
  title: string;
  rows: { key: string; value: number }[];
  format: (n: number) => string;
  unit: string;
}> = ({ title, rows, format, unit }) => {
  const max = Math.max(1, ...rows.map((r) => r.value));
  const total = rows.reduce((s, r) => s + r.value, 0);
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-bold text-slate-900">{title}</h3>
        <p className="text-xs text-slate-500">
          Last 6 months: <span className="font-semibold text-slate-800">{format(total)} {unit}</span>
        </p>
      </div>
      <div className="relative mt-8 flex h-44 items-end gap-3 border-b border-slate-200" role="img" aria-label={`${title}, last 6 months`}>
        {total === 0 && (
          <p className="absolute inset-0 flex items-center justify-center text-sm text-slate-400">
            No daily entries in these months yet
          </p>
        )}
        {rows.map((r) => (
          <div key={r.key} className="group relative flex h-full flex-1 items-end justify-center">
            <div
              className="w-full max-w-12 rounded-t bg-[#168D45] transition-colors group-hover:bg-[#0D642F]"
              style={{ height: `${r.value ? Math.max(2, (r.value / max) * 100) : 0}%` }}
            />
            <div className="pointer-events-none absolute bottom-full z-10 mb-1 hidden whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs text-white shadow-lg group-hover:block">
              <p className="font-semibold">{monthName(r.key)}</p>
              <p>
                {format(r.value)} {unit}
              </p>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-3">
        {rows.map((r) => (
          <p key={r.key} className="flex-1 text-center text-[11px] text-slate-500">
            {monthName(r.key)}
          </p>
        ))}
      </div>
      <table className="sr-only">
        <caption>{title}</caption>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key}>
              <th>{monthName(r.key)}</th>
              <td>
                {format(r.value)} {unit}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export const SuperAdminDashboardPage: React.FC = () => {
  const { drivers, dailyEntries, session } = useApp();

  const stats = useMemo(() => {
    const now = new Date();
    const thisMonth = monthKey(now);
    const weekAgo = new Date(now.getTime() - 7 * 864e5).toISOString().slice(0, 10);

    const totalKm = dailyEntries.reduce((s, e) => s + e.km, 0);
    const totalEarnings = dailyEntries.reduce((s, e) => s + e.earnings, 0);
    const monthEntries = dailyEntries.filter((e) => e.date.startsWith(thisMonth));
    const drivingThisWeek = new Set(dailyEntries.filter((e) => e.date >= weekAgo).map((e) => e.driverId)).size;

    const months: string[] = [];
    for (let i = 5; i >= 0; i--) months.push(monthKey(new Date(now.getFullYear(), now.getMonth() - i, 1)));
    const byMonth = (field: 'km' | 'earnings') =>
      months.map((key) => ({
        key,
        value: dailyEntries.filter((e) => e.date.startsWith(key)).reduce((s, e) => s + e[field], 0),
      }));

    const perDriver = new Map<string, { km: number; earnings: number; days: number }>();
    for (const e of monthEntries) {
      const t = perDriver.get(e.driverId) || { km: 0, earnings: 0, days: 0 };
      perDriver.set(e.driverId, { km: t.km + e.km, earnings: t.earnings + e.earnings, days: t.days + 1 });
    }
    const top = [...perDriver.entries()]
      .map(([id, t]) => ({ ...t, driver: drivers.find((d) => d.id === id) }))
      .filter((t) => t.driver)
      .sort((a, b) => b.earnings - a.earnings)
      .slice(0, 5);

    return {
      totalKm,
      totalEarnings,
      monthKm: monthEntries.reduce((s, e) => s + e.km, 0),
      monthEarnings: monthEntries.reduce((s, e) => s + e.earnings, 0),
      drivingThisWeek,
      kmByMonth: byMonth('km'),
      earningsByMonth: byMonth('earnings'),
      top,
      thisMonth,
    };
  }, [drivers, dailyEntries]);

  const totalDrivers = drivers.length;
  const activeDrivers = drivers.filter((d) => d.status === 'Active').length;
  const inApp = drivers.filter((d) => d.appRegistered).length;
  const todayLabel = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="space-y-6">
      {/* Official header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#083D1C] via-[#0D642F] to-[#0B5528] p-6 sm:p-8 text-white shadow-lg">
        <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#F5A614]/15 blur-2xl" />
        <div className="relative flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white p-1.5 shadow-md ring-2 ring-[#F5A614]/70">
            <img src="/shishu-mandir-logo.jpg" alt="Shishu Mandir" className="h-full w-full object-contain" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#F5A614]">
              Shishu Mandir · Women Auto Programme
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold font-heading">Super Admin Dashboard</h1>
            <p className="mt-1 text-sm text-emerald-100/85">
              Welcome, {session?.name}. Figures are live from the driver app.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 self-start rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-medium text-emerald-50">
            <CalendarDays className="h-4 w-4 text-[#F5A614]" />
            {todayLabel}
          </div>
        </div>
      </div>

      {/* The four figures */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Kpi
          label="Total drivers"
          value={num(totalDrivers)}
          sub={`${inApp} using the driver app`}
          icon={Users}
          to="/super-admin/drivers"
        />
        <Kpi
          label="Active drivers"
          value={num(activeDrivers)}
          sub={`${stats.drivingThisWeek} drove in the last 7 days`}
          icon={UserCheck}
          to="/super-admin/drivers/active"
        />
        <Kpi
          label="Total kilometres"
          value={`${num(stats.totalKm)} km`}
          sub={`${num(stats.monthKm)} km this month`}
          icon={Route}
          to="/super-admin/reports"
        />
        <Kpi
          label="Total earnings"
          value={inr(stats.totalEarnings)}
          sub={`${inr(stats.monthEarnings)} this month`}
          icon={IndianRupee}
          to="/super-admin/reports"
        />
      </div>

      {/* Two charts, one measure each */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <MonthBars title="Kilometres driven per month" rows={stats.kmByMonth} format={num} unit="km" />
        <MonthBars title="Earnings per month" rows={stats.earningsByMonth} format={inr} unit="" />
      </div>

      {/* Top drivers this month */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Trophy className="h-4 w-4 text-[#F5A614]" /> Top drivers · {monthName(stats.thisMonth)}
            </h3>
            <Link to="/super-admin/drivers" className="text-xs font-semibold text-[#0D642F] hover:underline">
              All drivers
            </Link>
          </div>
          {stats.top.length === 0 ? (
            <p className="p-5 text-sm text-slate-500">No daily entries this month yet.</p>
          ) : (
            <ol className="divide-y divide-slate-100">
              {stats.top.map((t, i) => (
                <li key={t.driver!.id} className="flex items-center gap-3 px-5 py-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">{t.driver!.fullName}</p>
                    <p className="text-xs text-slate-500">
                      {t.days} days · {num(t.km)} km
                    </p>
                  </div>
                  <p className="text-sm font-bold tabular-nums text-slate-900">{inr(t.earnings)}</p>
                </li>
              ))}
            </ol>
          )}
        </div>
    </div>
  );
};
