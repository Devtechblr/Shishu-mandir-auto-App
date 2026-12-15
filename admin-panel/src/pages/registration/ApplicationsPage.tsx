// All driver applications, filtered by step / status
import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FilePlus2, Search } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { STEPS } from '../../lib/applicationSteps';
import { StatusPill } from './applicationUi';

export const ApplicationsPage: React.FC<{ basePath: string; canCreate: boolean }> = ({ basePath, canCreate }) => {
  const { applications } = useApp();
  const [params, setParams] = useSearchParams();
  const filter = params.get('filter') || 'open';
  const [search, setSearch] = useState('');

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applications.filter((a) => {
      if (filter === 'open' && a.status !== 'In Progress') return false;
      if (filter === 'completed' && a.status !== 'Completed') return false;
      if (filter === 'rejected' && a.status !== 'Rejected') return false;
      if (STEPS.some((s) => s.key === filter) && !(a.status === 'In Progress' && a.stage === filter)) return false;
      if (!q) return true;
      return [a.fullName, a.phone, a.id, a.registrationNumber, a.auto?.autoNumber].some((v) => (v || '').toLowerCase().includes(q));
    });
  }, [applications, filter, search]);

  const chips = [
    { key: 'open', label: 'In progress' },
    ...STEPS.map((s) => ({ key: s.key, label: `${s.number}. ${s.title}` })),
    { key: 'completed', label: 'Completed' },
    { key: 'rejected', label: 'Rejected' },
    { key: 'all', label: 'All' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 font-heading">Driver Applications</h1>
          <p className="mt-1 text-sm text-slate-600">Every lady driver application and the step it has reached.</p>
        </div>
        {canCreate && (
          <Link
            to={`${basePath}/applications/new`}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#168D45] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0D642F]"
          >
            <FilePlus2 className="h-4 w-4" /> New Application
          </Link>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {chips.map((c) => (
          <button
            key={c.key}
            onClick={() => setParams(c.key === 'open' ? {} : { filter: c.key })}
            className={`rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer ${
              filter === c.key ? 'border-[#168D45] bg-[#168D45] text-white' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, phone, application or registration number"
          className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm"
        />
      </div>

      {list.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No applications here yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {list.map((a) => (
            <Link
              key={a.id}
              to={`${basePath}/applications/${a.id}`}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm hover:border-[#168D45]"
            >
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 truncate">{a.fullName}</p>
                <p className="text-xs text-slate-500">
                  {a.phone} · {a.id}
                  {a.registrationNumber ? ` · ${a.registrationNumber}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="text-[11px] text-slate-400">Updated {a.updatedAt}</span>
                <StatusPill app={a} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};
