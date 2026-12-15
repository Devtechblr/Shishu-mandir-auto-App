// Reports: daily, monthly and yearly figures from the drivers' daily entries, plus driver-list downloads
import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Route,
  IndianRupee,
  Users,
  CalendarCheck,
  TrendingUp,
  Search,
  FileSpreadsheet,
  UserCheck,
  UserX,
  UserPlus,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { exportDriversToExcel } from '../../utils/excelExport';

type Period = 'daily' | 'monthly' | 'yearly';

const pad = (n: number) => String(n).padStart(2, '0');
const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const inr = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');
const num = (n: number) => (Math.round(n * 10) / 10).toLocaleString('en-IN');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// key of the period that contains `d`: YYYY-MM-DD, YYYY-MM or YYYY
const keyFor = (p: Period, d: Date) =>
  p === 'daily' ? isoDay(d) : p === 'monthly' ? `${d.getFullYear()}-${pad(d.getMonth() + 1)}` : String(d.getFullYear());

const shift = (p: Period, key: string, by: number) => {
  if (p === 'daily') {
    const d = new Date(key + 'T00:00:00');
    d.setDate(d.getDate() + by);
    return isoDay(d);
  }
  if (p === 'monthly') {
    const [y, m] = key.split('-').map(Number);
    const d = new Date(y, m - 1 + by, 1);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  }
  return String(Number(key) + by);
};

const label = (p: Period, key: string) => {
  if (p === 'daily')
    return new Date(key + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  if (p === 'monthly') {
    const [y, m] = key.split('-').map(Number);
    return `${new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month: 'long' })} ${y}`;
  }
  return `Year ${key}`;
};

// ---------- one-measure bar chart with hover values ----------
const Bars: React.FC<{ rows: { label: string; value: number; tip: string }[]; format: (n: number) => string }> = ({ rows, format }) => {
  const max = Math.max(1, ...rows.map((r) => r.value));
  const empty = rows.every((r) => r.value === 0);
  const showEvery = rows.length > 16 ? 5 : 1;
  return (
    <div>
      <div className="relative flex h-40 items-end gap-[3px] border-b border-slate-200 sm:gap-1.5" role="img" aria-label="Earnings over the period">
        {empty && <p className="absolute inset-0 flex items-center justify-center text-sm text-slate-400">No entries in this period</p>}
        {rows.map((r) => (
          <div key={r.label} className="group relative flex h-full flex-1 items-end justify-center">
            <div
              className="w-full max-w-10 rounded-t-[3px] bg-[#168D45] transition-colors group-hover:bg-[#0D642F]"
              style={{ height: r.value ? `${Math.max(2, (r.value / max) * 100)}%` : 0 }}
            />
            <div className="pointer-events-none absolute bottom-full z-10 mb-1 hidden whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-[11px] text-white shadow group-hover:block">
              <span className="font-semibold">{r.tip}</span> · {format(r.value)}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-[3px] sm:gap-1.5">
        {rows.map((r, i) => (
          <span key={r.label} className="flex-1 text-center text-[10px] text-slate-500">
            {i % showEvery === 0 || i === rows.length - 1 ? r.label : ''}
          </span>
        ))}
      </div>
    </div>
  );
};

export const ReportsPage: React.FC = () => {
  const { drivers, dailyEntries, showToast } = useApp();
  const today = new Date();
  const [period, setPeriod] = useState<Period>('daily');
  const [key, setKey] = useState(keyFor('daily', today));
  const [q, setQ] = useState('');
  const [onlyWorked, setOnlyWorked] = useState(false);

  const changePeriod = (p: Period) => {
    setPeriod(p);
    setKey(keyFor(p, today));
  };
  const atLatest = key >= keyFor(period, today);

  const report = useMemo(() => {
    const inPeriod = dailyEntries.filter((e) => e.date.startsWith(key));
    const totalKm = inPeriod.reduce((s, e) => s + e.km, 0);
    const totalEarnings = inPeriod.reduce((s, e) => s + e.earnings, 0);
    const workedIds = new Set(inPeriod.map((e) => e.driverId));

    const rows = drivers
      .map((d) => {
        const mine = inPeriod.filter((e) => e.driverId === d.id);
        return {
          id: d.id,
          name: d.fullName,
          phone: d.phone,
          auto: d.autoRegistrationNumber || '—',
          days: mine.length,
          km: mine.reduce((s, e) => s + e.km, 0),
          earnings: mine.reduce((s, e) => s + e.earnings, 0),
        };
      })
      .sort((a, b) => b.earnings - a.earnings || a.name.localeCompare(b.name));

    let trend: { label: string; value: number; tip: string }[] = [];
    if (period === 'monthly') {
      const [y, m] = key.split('-').map(Number);
      const days = new Date(y, m, 0).getDate();
      trend = Array.from({ length: days }, (_, i) => {
        const day = `${key}-${pad(i + 1)}`;
        return {
          label: String(i + 1),
          tip: `${i + 1} ${MONTHS[m - 1]}`,
          value: inPeriod.filter((e) => e.date === day).reduce((s, e) => s + e.earnings, 0),
        };
      });
    } else if (period === 'yearly') {
      trend = MONTHS.map((mn, i) => ({
        label: mn,
        tip: `${mn} ${key}`,
        value: inPeriod.filter((e) => e.date.startsWith(`${key}-${pad(i + 1)}`)).reduce((s, e) => s + e.earnings, 0),
      }));
    }

    return {
      totalKm,
      totalEarnings,
      worked: workedIds.size,
      entries: inPeriod.length,
      avgPerDay: inPeriod.length ? totalEarnings / inPeriod.length : 0,
      rows,
      trend,
    };
  }, [dailyEntries, drivers, key, period]);

  const visibleRows = report.rows.filter((r) => {
    if (onlyWorked && r.days === 0) return false;
    const t = q.trim().toLowerCase();
    return !t || r.name.toLowerCase().includes(t) || r.phone.includes(t) || r.auto.toLowerCase().includes(t);
  });

  const download = async () => {
    // the Excel library downloads only when it is needed
    const XLSX = await import('xlsx');
    const wb = XLSX.utils.book_new();
    const summary = [
      ['Shishu Mandir – Women Auto Driver Report'],
      ['Period', label(period, key)],
      ['Generated', new Date().toLocaleString('en-IN')],
      [],
      ['Total kilometres', Math.round(report.totalKm * 10) / 10],
      ['Total earnings (₹)', Math.round(report.totalEarnings)],
      ['Drivers who drove', report.worked],
      ['Total drivers', drivers.length],
      ['Daily entries', report.entries],
      ['Average earnings per entry (₹)', Math.round(report.avgPerDay)],
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(summary), 'Summary');
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(
        report.rows.map((r) => ({
          Driver: r.name,
          Phone: r.phone,
          Auto: r.auto,
          [period === 'daily' ? 'Entry' : 'Days worked']: period === 'daily' ? (r.days ? 'Yes' : 'No') : r.days,
          Kilometres: Math.round(r.km * 10) / 10,
          'Earnings (₹)': Math.round(r.earnings),
        }))
      ),
      'By driver'
    );
    if (report.trend.length) {
      XLSX.utils.book_append_sheet(
        wb,
        XLSX.utils.json_to_sheet(report.trend.map((t) => ({ [period === 'monthly' ? 'Day' : 'Month']: t.tip, 'Earnings (₹)': Math.round(t.value) }))),
        period === 'monthly' ? 'By day' : 'By month'
      );
    }
    XLSX.writeFile(wb, `shishu-mandir-${period}-report-${key}.xlsx`);
    showToast({ type: 'success', title: 'Report downloaded', message: `${label(period, key)} saved as Excel.` });
  };

  const tiles = [
    { label: 'Total kilometres', value: `${num(report.totalKm)} km`, icon: Route },
    { label: 'Total earnings', value: inr(report.totalEarnings), icon: IndianRupee },
    { label: 'Drivers who drove', value: `${report.worked} / ${drivers.length}`, icon: Users },
    { label: period === 'daily' ? 'Entries that day' : 'Daily entries', value: String(report.entries), icon: CalendarCheck },
    { label: 'Average per entry', value: inr(report.avgPerDay), icon: TrendingUp },
  ];

  const lists = [
    { title: 'All drivers', icon: Users, list: drivers, file: 'all-drivers' },
    { title: 'Active drivers', icon: UserCheck, list: drivers.filter((d) => d.status === 'Active'), file: 'active-drivers' },
    { title: 'Absent drivers', icon: UserX, list: drivers.filter((d) => d.status !== 'Active'), file: 'absent-drivers' },
    {
      title: 'Newest registrations',
      icon: UserPlus,
      list: [...drivers].sort((a, b) => (b.joinedDate || '').localeCompare(a.joinedDate || '')),
      file: 'registrations',
    },
  ];

  const pickerClass = 'h-9 min-w-0 flex-1 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-800 md:w-48 md:flex-none';

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0D642F]">Reports</p>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900 font-heading">Kilometres &amp; earnings</h1>
          <p className="mt-1 text-sm text-slate-500">From the daily entries drivers save in the app.</p>
        </div>
        <button
          onClick={download}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#0D642F] px-4 text-sm font-semibold text-white shadow-sm hover:bg-[#0B5528] cursor-pointer"
        >
          <Download className="h-4 w-4" /> Download Excel
        </button>
      </div>

      {/* Period controls */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm md:flex-row md:items-center md:justify-between">
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 md:w-80" role="tablist">
          {(['daily', 'monthly', 'yearly'] as Period[]).map((p) => (
            <button
              key={p}
              role="tab"
              aria-selected={period === p}
              onClick={() => changePeriod(p)}
              className={`h-9 rounded-md text-sm font-semibold capitalize transition cursor-pointer ${
                period === p ? 'bg-white text-[#0D642F] shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setKey(shift(period, key, -1))}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
            aria-label="Previous"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          {period === 'daily' ? (
            <input
              type="date"
              value={key}
              max={keyFor('daily', today)}
              onChange={(e) => e.target.value && setKey(e.target.value)}
              className={pickerClass}
              aria-label="Day"
            />
          ) : period === 'monthly' ? (
            <input
              type="month"
              value={key}
              max={keyFor('monthly', today)}
              onChange={(e) => e.target.value && setKey(e.target.value)}
              className={pickerClass}
              aria-label="Month"
            />
          ) : (
            <select value={key} onChange={(e) => setKey(e.target.value)} className={pickerClass} aria-label="Year">
              {Array.from({ length: 6 }, (_, i) => String(today.getFullYear() - i)).map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          )}
          <button
            onClick={() => setKey(shift(period, key, 1))}
            disabled={atLatest}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            aria-label="Next"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <h2 className="text-lg font-bold text-slate-900 font-heading">{label(period, key)}</h2>

      {/* Figures */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {tiles.map(({ label: l, value, icon: Icon }, i) => (
          <div
            key={l}
            className={`rounded-xl border border-slate-200 bg-white p-4 shadow-sm ${i === tiles.length - 1 ? 'col-span-2 md:col-span-1' : ''}`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{l}</p>
              <Icon className="h-4 w-4 shrink-0 text-[#168D45]" />
            </div>
            <p className="mt-2 truncate text-xl font-extrabold text-slate-900 font-heading sm:text-2xl">{value}</p>
          </div>
        ))}
      </div>

      {/* Trend */}
      {report.trend.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-baseline justify-between gap-3">
            <h3 className="text-sm font-bold text-slate-900">Earnings by {period === 'monthly' ? 'day' : 'month'}</h3>
            <p className="hidden text-xs text-slate-500 sm:block">Hover a bar for the amount</p>
          </div>
          <Bars rows={report.trend} format={inr} />
        </section>
      )}

      {/* By driver */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-sm font-bold text-slate-900">By driver</h3>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600">
              <input
                type="checkbox"
                checked={onlyWorked}
                onChange={(e) => setOnlyWorked(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 accent-[#0D642F]"
              />
              {period === 'daily' ? 'Only drivers with an entry' : 'Only drivers who worked'}
            </label>
            <label className="relative sm:w-60">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search name, phone or auto"
                className="h-9 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-sm focus:border-[#168D45] focus:outline-none focus:ring-2 focus:ring-[#168D45]/15"
              />
            </label>
          </div>
        </div>

        {visibleRows.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">No drivers to show.</p>
        ) : (
          <>
            {/* phone: cards */}
            <ul className="divide-y divide-slate-100 md:hidden">
              {visibleRows.map((r) => (
                <li key={r.id} className={`px-5 py-3 ${r.days ? '' : 'opacity-60'}`}>
                  <div className="flex items-center justify-between gap-3">
                    <p className="truncate text-sm font-semibold text-slate-900">{r.name}</p>
                    <p className="text-sm font-bold tabular-nums text-slate-900">{inr(r.earnings)}</p>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {r.auto} · {num(r.km)} km · {period === 'daily' ? (r.days ? 'Entry saved' : 'No entry') : `${r.days} day${r.days === 1 ? '' : 's'}`}
                  </p>
                </li>
              ))}
              <li className="flex items-center justify-between bg-slate-50 px-5 py-3 text-sm font-bold text-slate-900">
                <span>Total</span>
                <span className="tabular-nums">
                  {num(report.totalKm)} km · {inr(report.totalEarnings)}
                </span>
              </li>
            </ul>
            {/* larger screens: table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-2.5">Driver</th>
                    <th className="px-3 py-2.5">Auto</th>
                    <th className="px-3 py-2.5 text-right">{period === 'daily' ? 'Entry' : 'Days worked'}</th>
                    <th className="px-3 py-2.5 text-right">Kilometres</th>
                    <th className="px-5 py-2.5 text-right">Earnings</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleRows.map((r) => (
                    <tr key={r.id} className={`hover:bg-slate-50/70 ${r.days ? '' : 'text-slate-400'}`}>
                      <td className="px-5 py-3">
                        <p className={`font-semibold ${r.days ? 'text-slate-900' : ''}`}>{r.name}</p>
                        <p className="text-xs text-slate-500">{r.phone}</p>
                      </td>
                      <td className="px-3 py-3">{r.auto}</td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        {period === 'daily' ? (
                          r.days ? (
                            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">Saved</span>
                          ) : (
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-500">None</span>
                          )
                        ) : (
                          r.days
                        )}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">{num(r.km)}</td>
                      <td className={`px-5 py-3 text-right font-semibold tabular-nums ${r.days ? 'text-slate-900' : ''}`}>{inr(r.earnings)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t-2 border-slate-200 bg-slate-50 text-sm font-bold text-slate-900">
                  <tr>
                    <td className="px-5 py-3" colSpan={2}>
                      Total
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums">{report.entries}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{num(report.totalKm)}</td>
                    <td className="px-5 py-3 text-right tabular-nums">{inr(report.totalEarnings)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </>
        )}
      </section>

      {/* Driver lists */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="text-sm font-bold text-slate-900">Driver lists</h3>
          <p className="mt-0.5 text-xs text-slate-500">Download driver details as Excel.</p>
        </div>
        <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 xl:grid-cols-4">
          {lists.map(({ title, icon: Icon, list, file }) => (
            <button
              key={title}
              onClick={() => {
                exportDriversToExcel(list, `shishu-mandir-${file}.xlsx`);
                showToast({ type: 'success', title: 'Excel downloaded', message: `${title} saved.` });
              }}
              className="group flex items-center gap-3 rounded-lg border border-slate-200 p-3 text-left transition hover:border-[#168D45] hover:bg-emerald-50/40 cursor-pointer"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-[#0D642F]">
                <Icon className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-slate-900">{title}</span>
                <span className="block text-xs text-slate-500">{list.length} drivers</span>
              </span>
              <FileSpreadsheet className="h-4 w-4 text-slate-400 group-hover:text-[#0D642F]" />
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
