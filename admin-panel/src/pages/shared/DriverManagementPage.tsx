import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Download,
  Eye,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Driver, DriverDocument, UserRole } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';
import { Breadcrumb } from '../../components/Breadcrumb';
import { exportDriversToExcel } from '../../utils/excelExport';
import { DocumentPreviewModal } from '../../components/DocumentPreviewModal';
import { DriverDetailsModal } from '../../components/DriverDetailsModal';

interface DriverManagementPageProps {
  role: UserRole;
}

export const DriverManagementPage: React.FC<DriverManagementPageProps> = ({ role }) => {
  const { drivers, toggleDriverStatus } = useApp();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [verificationFilter, setVerificationFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState<'id' | 'name' | 'joined'>('id');
  const [page, setPage] = useState(1);
  const pageSize = 6;

  const [selectedDriver, setSelectedDriver] = useState<Driver | null>(null);
  const [previewDoc, setPreviewDoc] = useState<{
    doc: DriverDocument;
    driverName: string;
  } | null>(null);

  const filteredDrivers = useMemo(() => {
    const list = drivers.filter((d) => {
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        d.fullName.toLowerCase().includes(q) ||
        d.id.toLowerCase().includes(q) ||
        d.phone.toLowerCase().includes(q);

      const matchesStatus = statusFilter === 'ALL' || d.status === statusFilter;
      const matchesVerification =
        verificationFilter === 'ALL' || d.verificationStatus === verificationFilter;

      return matchesSearch && matchesStatus && matchesVerification;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'name') return a.fullName.localeCompare(b.fullName);
      if (sortBy === 'joined') return b.joinedDate.localeCompare(a.joinedDate);
      return a.id.localeCompare(b.id);
    });
  }, [drivers, search, statusFilter, verificationFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredDrivers.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginatedDrivers = filteredDrivers.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const isAdmin = role === 'admin';
  // daily / monthly / yearly report page (Admin and Super Admin)
  const hasReport = role === 'admin' || role === 'super-admin';
  const basePath = isAdmin ? '/admin' : role === 'registration-admin' ? '/registration' : '/super-admin';

  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[
          { label: 'Dashboard', to: `${basePath}/dashboard` },
          { label: 'Driver Management' },
        ]}
      />

      {/* Header */}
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
              Driver Management
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              View, search, filter, and manage registered women auto drivers.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() =>
              exportDriversToExcel(
                filteredDrivers,
                'shishu-mandir-drivers-directory.xlsx'
              )
            }
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span>Download Excel</span>
          </button>

        </div>
      </div>

      {/* Filters Bar */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by name, ID, or phone..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-4 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>


          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:bg-white focus:outline-none"
          >
            <option value="ALL">All Driver Statuses</option>
            <option value="Active">Active</option>
            <option value="Absent">Absent</option>
          </select>

          <select
            value={verificationFilter}
            onChange={(e) => {
              setVerificationFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:bg-white focus:outline-none"
          >
            <option value="ALL">All Verification Statuses</option>
            <option value="Verified">Verified</option>
            <option value="Pending">Pending</option>
            <option value="Rejected">Rejected</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'id' | 'name' | 'joined')}
            className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:bg-white focus:outline-none"
          >
            <option value="id">Sort: Driver ID</option>
            <option value="name">Sort: Name (A–Z)</option>
            <option value="joined">Sort: Newest Registered</option>
          </select>
        </div>
      </div>

      {/* Table (Desktop) & Cards (Mobile) */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm overflow-hidden">
        {/* Mobile Card List */}
        <div className="divide-y divide-slate-100 md:hidden">
          {paginatedDrivers.length === 0 ? (
            <div className="px-4 py-12 text-center text-sm text-slate-500">
              No drivers match your search or filter criteria.
            </div>
          ) : (
            paginatedDrivers.map((driver) => (
              <div key={driver.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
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
                  <button
                    onClick={() => toggleDriverStatus(driver.id)}
                    className="cursor-pointer shrink-0"
                  >
                    <StatusBadge status={driver.status} />
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-1.5 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Phone:</span>
                    <span className="font-medium text-slate-900">{driver.phone}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Auto:</span>
                    <span className="font-medium text-slate-900 text-right truncate">
                      {driver.autoRegistrationNumber || '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-slate-500">Verification:</span>
                    <StatusBadge status={driver.verificationStatus} />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setSelectedDriver(driver)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>View Details</span>
                  </button>
                  {hasReport && (
                    <button
                      onClick={() => navigate(`${basePath}/drivers/${driver.id}/report`)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#168D45]/30 bg-emerald-50 px-3 py-2 text-xs font-semibold text-[#0D642F] hover:bg-emerald-100 cursor-pointer"
                    >
                      <BarChart3 className="h-3.5 w-3.5" />
                      <span>Report</span>
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3.5">Driver ID</th>
                <th className="px-4 py-3.5">Driver Photo</th>
                <th className="px-4 py-3.5">Driver Name</th>
                <th className="px-4 py-3.5">Phone Number</th>
                <th className="px-4 py-3.5">Email</th>
                <th className="px-4 py-3.5">Auto Number</th>
                <th className="px-4 py-3.5">Driver Status</th>
                <th className="px-4 py-3.5">Verification Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {paginatedDrivers.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-slate-500">
                    No drivers match your search or filter criteria.
                  </td>
                </tr>
              ) : (
                paginatedDrivers.map((driver) => (
                  <tr
                    key={driver.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="px-4 py-3.5 font-mono text-xs font-semibold text-slate-700 whitespace-nowrap">
                      {driver.id}
                    </td>
                    <td className="px-4 py-3.5">
                      <img
                        src={driver.photoUrl}
                        alt={driver.fullName}
                        className="h-9 w-9 rounded-full object-cover ring-2 ring-slate-100"
                      />
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-slate-900 whitespace-nowrap">
                      {driver.fullName}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">
                      {driver.phone}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">
                      {driver.email}
                    </td>
                    <td className="px-4 py-3.5 text-slate-700 whitespace-nowrap">
                      {driver.autoRegistrationNumber || '—'}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <button
                        onClick={() => toggleDriverStatus(driver.id)}
                        title="Click to toggle Active/Absent"
                        className="cursor-pointer"
                      >
                        <StatusBadge status={driver.status} />
                      </button>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <StatusBadge status={driver.verificationStatus} />
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => setSelectedDriver(driver)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                          title="View Details"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>View</span>
                        </button>
                        {hasReport && (
                          <button
                            onClick={() => navigate(`${basePath}/drivers/${driver.id}/report`)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#168D45]/30 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-[#0D642F] hover:bg-emerald-100 transition-colors cursor-pointer"
                            title="Daily, monthly and yearly report"
                          >
                            <BarChart3 className="h-3.5 w-3.5" />
                            <span>Report</span>
                          </button>
                        )}
                      </div>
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
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pNum) => (
              <button
                key={pNum}
                onClick={() => setPage(pNum)}
                className={`h-7 w-7 rounded-lg font-semibold transition-colors cursor-pointer ${
                  pNum === currentPage
                    ? 'bg-indigo-950 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {pNum}
              </button>
            ))}
            <button
              disabled={currentPage === totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* View: everything about the driver */}
      {selectedDriver && (
        <DriverDetailsModal
          driver={selectedDriver}
          onClose={() => setSelectedDriver(null)}
          applicationsBase={role === 'registration-admin' ? '/registration' : role === 'super-admin' ? '/super-admin' : undefined}
          reportLink={hasReport ? `${basePath}/drivers/${selectedDriver.id}/report` : undefined}
          onPreviewDoc={(doc) => setPreviewDoc({ doc, driverName: selectedDriver.fullName })}
        />
      )}

      <DocumentPreviewModal
        doc={previewDoc?.doc || null}
        driverName={previewDoc?.driverName || ''}
        onClose={() => setPreviewDoc(null)}
      />
    </div>
  );
};
