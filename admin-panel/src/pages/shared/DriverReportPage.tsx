// One driver's report: day by day (with meter photos), month by month, and year by year.
import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Phone,
  Car,
  Smartphone,
  Download,
  Route,
  IndianRupee,
  CalendarCheck,
  TrendingUp,
  IdCard,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { MeterPhoto } from '../../components/MeterPhoto';
import { DriverDetailsModal } from '../../components/DriverDetailsModal';
import { StatusBadge } from '../../components/StatusBadge';

type Period = 'daily' | 'monthly' | 'yearly';

const pad = (n: number) => String(n).padStart(2, '0');
const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const inr = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');
const km = (n: number) => `${(Math.round(n * 10) / 10).toLocaleString('en-IN')} km`;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const monthLabel = (ym: string) => {
  const [y, m] = ym.split('-').map(Number);
  return `${new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month: 'long' })} ${y}`;
};
const shiftMonth = (ym: string, by: number) => {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1 + by, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};
const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');

const Bars: React.FC<{ rows: { label: string; tip: string; value: number }[] }> = ({ rows }) => {
  const max = Math.max(1, ...rows.map((r) => r.value));
  const every = rows.length > 16 ? 5 : 1;
  return (
    <div>
      <div className="relative flex h-32 items-end gap-[3px] border-b border-slate-200 sm:gap-1.5" role="img" aria-label="Earnings chart">
        {rows.every((r) => !r.value) && (
          <p className="absolute inset-0 flex items-center justify-center text-sm text-slate-400">No entries in this period</p>
        )}
        {rows.map((r) => (
          <div key={r.label} className="group relative flex h-full flex-1 items-end justify-center">
            <div
              className="w-full max-w-10 rounded-t-[3px] bg-[#168D45] group-hover:bg-[#0D642F]"
              style={{ height: r.value ? `${Math.max(2, (r.value / max) * 100)}%` : 0 }}
            />
            <div className="pointer-events-none absolute bottom-full z-10 mb-1 hidden whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-[11px] text-white shadow group-hover:block">
              <span className="font-semibold">{r.tip}</span> · {inr(r.value)}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-[3px] sm:gap-1.5">
        {rows.map((r, i) => (
          <span key={r.label} className="flex-1 text-center text-[10px] text-slate-500">
            {i % every === 0 || i === rows.length - 1 ? r.label : ''}
          </span>
        ))}
      </div>
    </div>
  );
};

export const DriverReportPage: React.FC<{ basePath: string }> = ({ basePath }) => {
  const { id } = useParams();
  const { drivers, dailyEntries, showToast } = useApp();
  const driver = drivers.find((d) => d.id === id);
  const now = new Date();
  const today = isoDay(now);
  const [period, setPeriod] = useState<Period>('daily');
  const [ym, setYm] = useState(today.slice(0, 7));
  const [year, setYear] = useState(String(now.getFullYear()));
  const [showDetails, setShowDetails] = useState(false);

  const mine = useMemo(() => dailyEntries.filter((e) => e.driverId === id).sort((a, b) => b.date.localeCompare(a.date)), [dailyEntries, id]);
  const firstYear = mine.length ? Number(mine[mine.length - 1].date.slice(0, 4)) : now.getFullYear();
  const joined = driver?.joinedDate || '';

  const view = useMemo(() => {
    const sum = (list: typeof mine) => ({
      days: list.length,
      km: list.reduce((s, e) => s + e.km, 0),
      earnings: list.reduce((s, e) => s + e.earnings, 0),
    });
    if (period === 'daily') {
      const [y, m] = ym.split('-').map(Number);
      const last = ym === today.slice(0, 7) ? now.getDate() : new Date(y, m, 0).getDate();
      const inMonth = mine.filter((e) => e.date.startsWith(ym));
      const rows = Array.from({ length: last }, (_, i) => {
        const date = `${ym}-${pad(last - i)}`;
        return { date, entry: inMonth.find((e) => e.date === date), beforeJoin: Boolean(joined && date < joined) };
      });
      const chart = Array.from({ length: new Date(y, m, 0).getDate() }, (_, i) => {
        const date = `${ym}-${pad(i + 1)}`;
        return { label: String(i + 1), tip: `${i + 1} ${MONTHS[m - 1]}`, value: inMonth.find((e) => e.date === date)?.earnings || 0 };
      });
      const expected = rows.filter((r) => !r.beforeJoin).length;
      return { title: monthLabel(ym), totals: sum(inMonth), expected, rows, chart };
    }
    if (period === 'monthly') {
      const inYear = mine.filter((e) => e.date.startsWith(year));
      const months = MONTHS.map((mn, i) => {
        const key = `${year}-${pad(i + 1)}`;
        return { key, name: mn, ...sum(inYear.filter((e) => e.date.startsWith(key))) };
      }).filter((r) => r.key <= today.slice(0, 7));
      return {
        title: `Year ${year}`,
        totals: sum(inYear),
        months: [...months].reverse(),
        chart: MONTHS.map((mn, i) => ({
          label: mn,
          tip: `${mn} ${year}`,
          value: inYear.filter((e) => e.date.startsWith(`${year}-${pad(i + 1)}`)).reduce((s, e) => s + e.earnings, 0),
        })),
      };
    }
    const years = Array.from({ length: now.getFullYear() - firstYear + 1 }, (_, i) => String(now.getFullYear() - i)).map((y) => ({
      key: y,
      ...sum(mine.filter((e) => e.date.startsWith(y))),
    }));
    return {
      title: 'All years',
      totals: sum(mine),
      years,
      chart: [...years].reverse().map((r) => ({ label: r.key, tip: r.key, value: r.earnings })),
    };
  }, [period, ym, year, mine, today, joined, firstYear]);

  if (!driver) {
    return (
      <div className="mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Loading the driver… If nothing appears, this driver may not exist.{' '}
        <Link to={`${basePath}/drivers`} className="font-semibold text-[#0D642F] underline">
          Back to drivers
        </Link>
      </div>
    );
  }

  const t = view.totals;
  const avg = t.days ? t.earnings / t.days : 0;
  const tiles = [
    {
      label: 'Days reported',
      value: period === 'daily' ? `${t.days} / ${'expected' in view ? view.expected : 0}` : String(t.days),
      icon: CalendarCheck,
    },
    { label: 'Kilometres', value: km(t.km), icon: Route },
    { label: 'Earnings', value: inr(t.earnings), icon: IndianRupee },
    { label: 'Average per day', value: inr(avg), icon: TrendingUp },
  ];

  const download = async () => {
    // the Excel library downloads only when it is needed
    const XLSX = await import('xlsx');
    const wb = XLSX.utils.book_new();
    let rows: Record<string, string | number>[] = [];
    if ('rows' in view && view.rows)
      rows = view.rows.map((r) => ({
        Date: r.date,
        Reported: r.entry ? 'Yes' : r.beforeJoin ? 'Before joining' : 'No',
        Kilometres: r.entry ? r.entry.km : 0,
        'Earnings (₹)': r.entry ? r.entry.earnings : 0,
      }));
    else if ('months' in view && view.months)
      rows = view.months.map((r) => ({ Month: `${r.name} ${year}`, 'Days reported': r.days, Kilometres: Math.round(r.km * 10) / 10, 'Earnings (₹)': Math.round(r.earnings) }));
    else if ('years' in view && view.years)
      rows = view.years.map((r) => ({ Year: r.key, 'Days reported': r.days, Kilometres: Math.round(r.km * 10) / 10, 'Earnings (₹)': Math.round(r.earnings) }));
    const head = [
      ['Driver', driver.fullName],
      ['Mobile', driver.phone],
      ['Auto', driver.autoRegistrationNumber || ''],
      ['Period', view.title],
      ['Days reported', t.days],
      ['Kilometres', Math.round(t.km * 10) / 10],
      ['Earnings (₹)', Math.round(t.earnings)],
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(head), 'Summary');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Details');
    const key = period === 'daily' ? ym : period === 'monthly' ? year : 'all-years';
    XLSX.writeFile(wb, `${driver.fullName.replace(/\s+/g, '-').toLowerCase()}-${period}-${key}.xlsx`);
    showToast({ type: 'success', title: 'Report downloaded', message: `${driver.fullName}: ${view.title}` });
  };

  const control = 'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer';

  return (
    <div className="space-y-6">
      <Link to={`${basePath}/drivers`} className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D642F] hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" /> All drivers
      </Link>

      {/* Driver */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#0D642F] text-lg font-bold text-white font-heading">
            {initials(driver.fullName)}
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-xl font-extrabold text-slate-900 font-heading">{driver.fullName}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
              {driver.registrationNumber && <span className="rounded bg-[#F5A614] px-1.5 py-0.5 font-bold text-slate-950">{driver.registrationNumber}</span>}
              <StatusBadge status={driver.status} />
              <span className="inline-flex items-center gap-1">
                <Car className="h-3.5 w-3.5 text-slate-400" /> {driver.autoRegistrationNumber || '—'}
              </span>
              <span className={`inline-flex items-center gap-1 ${driver.appRegistered ? '' : 'text-amber-700'}`}>
                <Smartphone className="h-3.5 w-3.5" /> {driver.appRegistered ? 'In driver app' : 'Not in driver app yet'}
              </span>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <a
            href={`tel:${driver.phone}`}
            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-4 text-sm font-semibold text-[#0D642F] hover:bg-emerald-50 sm:flex-none"
          >
            <Phone className="h-4 w-4" /> {driver.phone}
          </a>
          <button
            onClick={() => setShowDetails(true)}
            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:flex-none cursor-pointer"
          >
            <IdCard className="h-4 w-4" /> Full details
          </button>
        </div>
      </div>

      {/* Period */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm md:flex-row md:items-center md:justify-between">
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 md:w-80" role="tablist">
          {(['daily', 'monthly', 'yearly'] as Period[]).map((p) => (
            <button
              key={p}
              role="tab"
              aria-selected={period === p}
              onClick={() => setPeriod(p)}
              className={`h-9 rounded-md text-sm font-semibold capitalize cursor-pointer ${period === p ? 'bg-white text-[#0D642F] shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
              {p}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          {period === 'daily' && (
            <>
              <button onClick={() => setYm(shiftMonth(ym, -1))} className={control} aria-label="Previous month">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <input
                type="month"
                value={ym}
                max={today.slice(0, 7)}
                onChange={(e) => e.target.value && setYm(e.target.value)}
                className="h-9 min-w-0 flex-1 rounded-lg border border-slate-200 px-3 text-sm font-medium md:w-44 md:flex-none"
                aria-label="Month"
              />
              <button onClick={() => setYm(shiftMonth(ym, 1))} disabled={ym >= today.slice(0, 7)} className={control} aria-label="Next month">
                <ChevronRight className="h-4 w-4" />
              </button>
            </>
          )}
          {period === 'monthly' && (
            <select
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="h-9 flex-1 rounded-lg border border-slate-200 px-3 text-sm font-medium md:w-40 md:flex-none"
              aria-label="Year"
            >
              {Array.from({ length: Math.max(1, now.getFullYear() - Math.min(firstYear, now.getFullYear() - 2) + 1) }, (_, i) =>
                String(now.getFullYear() - i)
              ).map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
          )}
          <button
            onClick={download}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#0D642F] px-3 text-sm font-semibold text-white hover:bg-[#0B5528] cursor-pointer"
          >
            <Download className="h-4 w-4" /> Excel
          </button>
        </div>
      </div>

      <h2 className="-mb-2 text-base font-bold text-slate-900 font-heading">{view.title}</h2>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</p>
              <Icon className="h-4 w-4 shrink-0 text-[#168D45]" />
            </div>
            <p className="mt-2 truncate text-xl font-extrabold text-slate-900 font-heading sm:text-2xl">{value}</p>
          </div>
        ))}
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <h3 className="mb-4 text-sm font-bold text-slate-900">Earnings by {period === 'daily' ? 'day' : period === 'monthly' ? 'month' : 'year'}</h3>
        <Bars rows={view.chart} />
      </section>

      {/* Daily: every day of the month */}
      {'rows' in view && view.rows && (
        <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <header className="border-b border-slate-100 px-4 py-3 sm:px-5">
            <h3 className="text-sm font-bold text-slate-900">Day by day</h3>
          </header>
          <ul className="divide-y divide-slate-100">
            {view.rows.map(({ date, entry, beforeJoin }) => {
              const label = new Date(date + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
              return (
                <li key={date} className={`flex items-center gap-3 px-4 py-2.5 sm:px-5 ${entry ? '' : 'bg-slate-50/50'}`}>
                  {entry ? (
                    <MeterPhoto path={entry.photoPath} caption={`${driver.fullName} · ${label} · ${km(entry.km)} · ${inr(entry.earnings)}`} />
                  ) : (
                    <span className="h-11 w-11 shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900">{label}</p>
                    {entry ? (
                      <p className="text-xs text-emerald-700">Reported</p>
                    ) : beforeJoin ? (
                      <p className="text-xs text-slate-400">Before joining</p>
                    ) : date === today ? (
                      <p className="text-xs text-amber-700">Not reported yet today</p>
                    ) : (
                      <p className="text-xs font-medium text-rose-600">Not reported</p>
                    )}
                  </div>
                  {entry && (
                    <div className="text-right">
                      <p className="text-sm font-bold tabular-nums text-slate-900">{inr(entry.earnings)}</p>
                      <p className="text-xs tabular-nums text-slate-500">{km(entry.km)}</p>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Monthly / yearly table */}
      {(('months' in view && view.months) || ('years' in view && view.years)) && (
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-2.5 sm:px-5">{period === 'monthly' ? 'Month' : 'Year'}</th>
                <th className="px-2 py-2.5 text-right">Days</th>
                <th className="px-2 py-2.5 text-right">Km</th>
                <th className="px-4 py-2.5 text-right sm:px-5">Earnings</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {('months' in view && view.months
                ? view.months.map((r) => ({ ...r, name: `${r.name} ${year}` }))
                : ('years' in view && view.years ? view.years : []).map((r) => ({ ...r, name: r.key }))
              ).map((r) => (
                <tr key={r.key} className={r.days ? '' : 'text-slate-400'}>
                  <td className="px-4 py-3 font-semibold sm:px-5">
                    {period === 'monthly' ? (
                      <button
                        onClick={() => {
                          setYm(r.key);
                          setPeriod('daily');
                        }}
                        className={`hover:underline cursor-pointer ${r.days ? 'text-slate-900' : ''}`}
                      >
                        {r.name}
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          setYear(r.key);
                          setPeriod('monthly');
                        }}
                        className={`hover:underline cursor-pointer ${r.days ? 'text-slate-900' : ''}`}
                      >
                        {r.name}
                      </button>
                    )}
                  </td>
                  <td className="px-2 py-3 text-right tabular-nums">{r.days}</td>
                  <td className="px-2 py-3 text-right tabular-nums">{Math.round(r.km).toLocaleString('en-IN')}</td>
                  <td className={`px-4 py-3 text-right font-semibold tabular-nums sm:px-5 ${r.days ? 'text-slate-900' : ''}`}>{inr(r.earnings)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t-2 border-slate-200 bg-slate-50 font-bold text-slate-900">
              <tr>
                <td className="px-4 py-3 sm:px-5">Total</td>
                <td className="px-2 py-3 text-right tabular-nums">{t.days}</td>
                <td className="px-2 py-3 text-right tabular-nums">{Math.round(t.km).toLocaleString('en-IN')}</td>
                <td className="px-4 py-3 text-right tabular-nums sm:px-5">{inr(t.earnings)}</td>
              </tr>
            </tfoot>
          </table>
          <p className="border-t border-slate-100 px-4 py-2 text-[11px] text-slate-500 sm:px-5">
            Tap a {period === 'monthly' ? 'month to see its days' : 'year to see its months'}.
          </p>
        </section>
      )}

      {showDetails && <DriverDetailsModal driver={driver} onClose={() => setShowDetails(false)} />}
    </div>
  );
};
