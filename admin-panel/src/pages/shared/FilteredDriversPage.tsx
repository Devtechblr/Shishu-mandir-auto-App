import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Search,
  Download,
  Eye,
  Users,
  UserCheck,
  UserX,
  ChevronLeft,
  ChevronRight,
  Clock,
  Phone,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Driver, DriverDocument, UserRole } from '../../types';
import { Breadcrumb } from '../../components/Breadcrumb';
import { StatCard } from '../../components/StatCard';
import { StatusBadge } from '../../components/StatusBadge';
import { exportDriversToExcel } from '../../utils/excelExport';
import { DocumentPreviewModal } from '../../components/DocumentPreviewModal';

interface FilteredDriversPageProps {
  role: UserRole;
  mode: 'active' | 'absent';
}

export const FilteredDriversPage: React.FC<FilteredDriversPageProps> = ({
  role,
  mode,
}) => {
  const { drivers, toggleDriverStatus } = useApp();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [verificationFilter, setVerificationFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState<'name' | 'rides' | 'recent'>('name');
  const [page, setPage] = useState(1);
  const pageSize = 6;

  const [selectedDriver, setSelectedDriver] = useState<Driver | null>(null);
  const [previewDoc, setPreviewDoc] = useState<{
    doc: DriverDocument;
    driverName: string;
  } | null>(null);

  const isActiveMode = mode === 'active';
  const basePath = role === 'super-admin' ? '/super-admin' : '/admin';

  const modeDrivers = useMemo(() => {
    return drivers.filter((d) =>
      isActiveMode ? d.status === 'Active' : d.status === 'Absent'
    );
  }, [drivers, isActiveMode]);

  const filteredDrivers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = modeDrivers.filter((d) => {
      const matchesSearch =
        !q ||
        d.fullName.toLowerCase().includes(q) ||
        d.id.toLowerCase().includes(q) ||
        d.phone.toLowerCase().includes(q);
      const matchesVer =
        verificationFilter === 'ALL' || d.verificationStatus === verificationFilter;
      return matchesSearch && matchesVer;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'rides') return b.totalRides - a.totalRides;
      if (sortBy === 'recent') return b.lastActiveAt.localeCompare(a.lastActiveAt);
      return a.fullName.localeCompare(b.fullName);
    });
  }, [modeDrivers, search, verificationFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredDrivers.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginatedDrivers = filteredDrivers.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const verifiedCount = modeDrivers.filter(
    (d) => d.verificationStatus === 'Verified'
  ).length;

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Breadcrumb
          items={[
            { label: 'Dashboard', to: `${basePath}/dashboard` },
            { label: 'Driver Management', to: `${basePath}/drivers` },
            { label: isActiveMode ? 'Active Drivers' : 'Absent Drivers' },
          ]}
        />

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <button
              onClick={() => navigate(-1)}
              className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
              aria-label="Go back"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 font-heading">
                {isActiveMode ? 'Active Women Auto Drivers' : 'Absent Women Auto Drivers'}
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                {isActiveMode
                  ? 'Drivers currently available for passenger pickup and drop services.'
                  : 'Drivers currently marked absent, on leave, or offline.'}
              </p>
            </div>
          </div>

          <button
            onClick={() =>
              exportDriversToExcel(
                filteredDrivers,
                `shishu-mandir-${mode}-drivers.xlsx`
              )
            }
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span>Export to Excel</span>
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        <StatCard
          title={isActiveMode ? 'Active Drivers' : 'Absent Drivers'}
          value={modeDrivers.length}
          subtitle={isActiveMode ? 'Available on duty' : 'On leave / offline'}
          icon={isActiveMode ? UserCheck : UserX}
          accent={isActiveMode ? 'green' : 'amber'}
        />
        <StatCard
          title="Total Registered"
          value={drivers.length}
          subtitle="All drivers in directory"
          icon={Users}
          accent="navy"
          to={`${basePath}/drivers`}
        />
        <StatCard
          title="Verified Profiles"
          value={verifiedCount}
          subtitle="Documents verified"
          icon={UserCheck}
          accent="sky"
        />
      </div>

      {/* Search, Filter & Sort */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, ID, or phone..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-4 py-2 text-sm focus:border-[#168D45] focus:bg-white focus:outline-none"
            />
          </div>


          <select
            value={verificationFilter}
            onChange={(e) => {
              setVerificationFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm text-slate-700 focus:border-[#168D45] focus:bg-white focus:outline-none"
          >
            <option value="ALL">All Verification Statuses</option>
            <option value="Verified">Verified</option>
            <option value="Pending">Pending</option>
            <option value="Rejected">Rejected</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'name' | 'rides' | 'recent')}
            className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm text-slate-700 focus:border-[#168D45] focus:bg-white focus:outline-none"
          >
            <option value="name">Sort: Name (A–Z)</option>
            <option value="recent">Sort: Last Active</option>
            <option value="rides">Sort: Most Rides</option>
          </select>
        </div>
      </div>

      {/* Table (Desktop) & Cards (Mobile) */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm overflow-hidden">
        {/* Mobile Card List */}
        <div className="divide-y divide-slate-100 md:hidden">
          {paginatedDrivers.length === 0 ? (
            <div className="px-4 py-12 text-center text-sm text-slate-500">
              No {isActiveMode ? 'active' : 'absent'} drivers match your filters.
            </div>
          ) : (
            paginatedDrivers.map((driver) => (
              <div key={driver.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={driver.photoUrl}
                      alt={driver.fullName}
                      className="h-11 w-11 rounded-full object-cover ring-2 ring-slate-100 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {driver.fullName}
                      </p>
                      <p className="font-mono text-xs text-slate-500">{driver.id}</p>
                    </div>
                  </div>
                  <StatusBadge status={driver.status} />
                </div>

                <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600 space-y-1.5">
                  <p className="truncate">
                    <span className="text-slate-500">Auto:</span>{' '}
                    <strong className="text-slate-800">{driver.autoRegistrationNumber || '—'}</strong>
                  </p>
                  <p>
                    <span className="text-slate-500">Phone:</span> {driver.phone}
                  </p>
                  {isActiveMode ? (
                    <p className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-emerald-600" />
                      <span>Last Active: {driver.lastActiveAt}</span>
                    </p>
                  ) : (
                    <>
                      <p>
                        <span className="text-slate-500">Absence Date:</span>{' '}
                        <strong className="text-slate-800">
                          {driver.absenceDate || driver.lastUpdated}
                        </strong>
                      </p>
                      <p>
                        <span className="text-slate-500">Reason:</span>{' '}
                        {driver.absenceReason || 'Marked absent by the admin'}
                      </p>
                      <p className="text-slate-500">Last Active: {driver.lastActiveAt}</p>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setSelectedDriver(driver)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>View</span>
                  </button>
                  <button
                    onClick={() => toggleDriverStatus(driver.id)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#168D45] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0D642F] cursor-pointer"
                  >
                    <span>{isActiveMode ? 'Mark Absent' : 'Mark Active'}</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3.5">Driver</th>
                <th className="px-4 py-3.5">Auto Number</th>
                <th className="px-4 py-3.5">Contact Info</th>
                <th className="px-4 py-3.5">Status</th>
                {isActiveMode ? (
                  <th className="px-4 py-3.5">Last Active</th>
                ) : (
                  <>
                    <th className="px-4 py-3.5">Absence Date</th>
                    <th className="px-4 py-3.5">Reason for Absence</th>
                    <th className="px-4 py-3.5">Last Active Date</th>
                  </>
                )}
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {paginatedDrivers.length === 0 ? (
                <tr>
                  <td
                    colSpan={isActiveMode ? 6 : 8}
                    className="px-4 py-12 text-center text-slate-500"
                  >
                    No {isActiveMode ? 'active' : 'absent'} drivers match your filters.
                  </td>
                </tr>
              ) : (
                paginatedDrivers.map((driver) => (
                  <tr key={driver.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <img
                          src={driver.photoUrl}
                          alt={driver.fullName}
                          className="h-9 w-9 rounded-full object-cover ring-2 ring-slate-100"
                        />
                        <div>
                          <p className="font-semibold text-slate-900">{driver.fullName}</p>
                          <p className="font-mono text-xs text-slate-500">{driver.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">{driver.autoRegistrationNumber || '—'}</td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      <p className="font-medium text-slate-800">{driver.phone}</p>
                      <p className="text-slate-500">{driver.email}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={driver.status} />
                    </td>
                    {isActiveMode ? (
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {driver.lastActiveAt}
                      </td>
                    ) : (
                      <>
                        <td className="px-4 py-3.5 text-xs font-medium text-slate-800">
                          {driver.absenceDate || driver.lastUpdated}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-600 max-w-xs">
                          {driver.absenceReason || 'Marked absent by the admin'}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-600">
                          {driver.lastActiveAt}
                        </td>
                      </>
                    )}
                    <td className="px-4 py-3.5 text-right whitespace-nowrap space-x-1.5">
                      <button
                        onClick={() => setSelectedDriver(driver)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>View</span>
                      </button>
                      <button
                        onClick={() => toggleDriverStatus(driver.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#168D45] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0D642F] cursor-pointer"
                      >
                        <span>{isActiveMode ? 'Mark Absent' : 'Mark Active'}</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/50 px-4 py-3 text-xs text-slate-600">
          <p>
            Showing{' '}
            <span className="font-semibold text-slate-900">
              {filteredDrivers.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}
            </span>{' '}
            to{' '}
            <span className="font-semibold text-slate-900">
              {Math.min(currentPage * pageSize, filteredDrivers.length)}
            </span>{' '}
            of <span className="font-semibold text-slate-900">{filteredDrivers.length}</span>{' '}
            drivers
          </p>
          <div className="flex items-center gap-1.5">
            <button
              disabled={currentPage === 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => (
              <button
                key={pNum}
                onClick={() => setPage(pNum)}
                className={`h-7 w-7 rounded-lg font-semibold cursor-pointer ${
                  pNum === currentPage
                    ? 'bg-[#0D642F] text-white'
                    : 'border border-slate-200 bg-white text-slate-700'
                }`}
              >
                {pNum}
              </button>
            ))}
            <button
              disabled={currentPage === totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 disabled:opacity-40 cursor-pointer"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Driver Details Modal */}
      {selectedDriver && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div className="flex items-center gap-3">
                <img
                  src={selectedDriver.photoUrl}
                  alt={selectedDriver.fullName}
                  className="h-11 w-11 rounded-full object-cover"
                />
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {selectedDriver.fullName}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {selectedDriver.id} • {selectedDriver.autoRegistrationNumber || 'No auto'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedDriver(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 space-y-3 text-xs">
              <div className="flex items-center gap-2 text-slate-700">
                <Phone className="h-4 w-4 text-slate-400" />
                <span>{selectedDriver.phone}</span>
              </div>
              <p className="text-slate-600">
                <strong>Auto Reg:</strong> {selectedDriver.autoRegistrationNumber} •{' '}
                <strong>Total Rides:</strong> {selectedDriver.totalRides}
              </p>
              <p className="text-slate-600">
                <strong>Last Active:</strong> {selectedDriver.lastActiveAt}
              </p>
              {!isActiveMode && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-amber-900">
                  <strong>Absence Reason:</strong>{' '}
                  {selectedDriver.absenceReason || 'Marked absent by the admin'}
                </div>
              )}
              <div className="pt-2 flex flex-wrap gap-2">
                {Object.values(selectedDriver.documents).map((doc) => (
                  <button
                    key={doc.name}
                    onClick={() =>
                      setPreviewDoc({ doc, driverName: selectedDriver.fullName })
                    }
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    Preview {doc.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <DocumentPreviewModal
        doc={previewDoc?.doc || null}
        driverName={previewDoc?.driverName || ''}
        onClose={() => setPreviewDoc(null)}
      />
    </div>
  );
};
