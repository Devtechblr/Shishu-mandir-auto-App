// Everything about one registered driver: the driver record, the application the
// Registration Admin filled in (personal details, steps 1–6), licence, auto and work so far.
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  X,
  Phone,
  Mail,
  Car,
  IdCard,
  UserRound,
  ClipboardCheck,
  FileText,
  Smartphone,
  Pencil,
  ExternalLink,
  Eye,
  EyeOff,
  Route,
  IndianRupee,
  CalendarCheck,
  BarChart3,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Driver, DriverDocument } from '../types';
import { StatusBadge } from './StatusBadge';
import { StepTimeline } from '../pages/registration/applicationUi';
import { ApplicationFormView } from './ApplicationFormView';

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');

const ageFrom = (dob?: string) => {
  if (!dob) return '';
  const d = new Date(dob + 'T00:00:00');
  if (isNaN(d.getTime())) return '';
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  if (now.getMonth() < d.getMonth() || (now.getMonth() === d.getMonth() && now.getDate() < d.getDate())) age--;
  return age > 0 && age < 120 ? `${age} years` : '';
};

const niceDate = (v?: string) => {
  if (!v) return '';
  const d = new Date(v.length === 10 ? v + 'T00:00:00' : v);
  return isNaN(d.getTime()) ? v : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

const Field: React.FC<{ label: string; value?: React.ReactNode; wide?: boolean; mono?: boolean }> = ({ label, value, wide, mono }) => (
  <div className={wide ? 'sm:col-span-2' : ''}>
    <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</dt>
    <dd className={`mt-0.5 break-words text-sm text-slate-900 ${mono ? 'font-mono' : 'font-medium'}`}>
      {value === undefined || value === null || value === '' ? <span className="font-normal text-slate-400">Not given</span> : value}
    </dd>
  </div>
);

const Section: React.FC<{ title: string; icon: React.ElementType; children: React.ReactNode; note?: string }> = ({ title, icon: Icon, children, note }) => (
  <section className="rounded-xl border border-slate-200 bg-white">
    <header className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
      <h4 className="flex items-center gap-2 text-sm font-bold text-slate-900">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-[#0D642F]">
          <Icon className="h-4 w-4" />
        </span>
        {title}
      </h4>
      {note && <span className="text-[11px] text-slate-500">{note}</span>}
    </header>
    <div className="p-4">{children}</div>
  </section>
);

interface Props {
  driver: Driver;
  onClose: () => void;
  /** where the application screens live for this role (registration / super admin) */
  applicationsBase?: string;
  onEdit?: () => void;
  /** the driver's daily / monthly / yearly report page */
  reportLink?: string;
  onPreviewDoc?: (doc: DriverDocument) => void;
}

export const DriverDetailsModal: React.FC<Props> = ({ driver, onClose, applicationsBase, onEdit, reportLink, onPreviewDoc }) => {
  const { applications, dailyEntries } = useApp();
  const [showAadhaar, setShowAadhaar] = useState(false);

  const app =
    applications.find((a) => a.id === driver.applicationId) ||
    applications.find((a) => a.phone === driver.phone && a.status === 'Completed');

  const entries = dailyEntries.filter((e) => e.driverId === driver.id);
  const workKm = entries.reduce((s, e) => s + e.km, 0);
  const workEarnings = entries.reduce((s, e) => s + e.earnings, 0);
  const lastEntry = entries.reduce((m, e) => (e.date > m ? e.date : m), '');

  const docs = Object.values(driver.documents || {}).filter((d) => d && d.fileName);

  // close with Escape, keep the page behind from scrolling
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const aadhaar = app?.aadhaarNumber?.replace(/\s/g, '') || '';
  const aadhaarText = aadhaar
    ? showAadhaar
      ? aadhaar.replace(/(\d{4})(?=\d)/g, '$1 ')
      : `XXXX XXXX ${aadhaar.slice(-4)}`
    : '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Details of ${driver.fullName}`}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="flex max-h-[94vh] w-full flex-col overflow-hidden rounded-t-2xl bg-slate-50 shadow-2xl sm:max-w-3xl sm:rounded-2xl">
        {/* Header */}
        <div className="relative shrink-0 bg-gradient-to-br from-[#0D642F] to-[#083D1C] px-5 pb-5 pt-4 text-white">
          <button
            onClick={onClose}
            className="absolute right-3 top-3 rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white cursor-pointer"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-4 pr-8">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-xl font-bold ring-2 ring-white/25 font-heading">
              {initials(driver.fullName)}
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-lg font-bold font-heading sm:text-xl">{driver.fullName}</h3>
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                {driver.registrationNumber && (
                  <span className="rounded-md bg-[#F5A614] px-2 py-0.5 font-bold text-slate-950">{driver.registrationNumber}</span>
                )}
                <StatusBadge status={driver.status} />
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold ${
                    driver.appRegistered ? 'bg-white/15 text-white' : 'bg-amber-400/20 text-amber-100'
                  }`}
                >
                  <Smartphone className="h-3 w-3" />
                  {driver.appRegistered ? 'Using driver app' : 'Not in driver app yet'}
                </span>
              </div>
            </div>
          </div>

          {/* quick facts */}
          <div className="mt-4 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
            {[
              { icon: Phone, label: 'Mobile', value: driver.phone, href: `tel:${driver.phone}` },
              { icon: Car, label: 'Auto', value: driver.autoRegistrationNumber || app?.auto?.autoNumber },
              { icon: IdCard, label: 'DL number', value: driver.licenceNumber || app?.dlNumber },
              { icon: ClipboardCheck, label: 'Reg. number', value: driver.registrationNumber || app?.registrationNumber },
            ].map(({ icon: Icon, label, value, href }) => (
              <div key={label} className="min-w-0 rounded-lg bg-white/10 px-3 py-2">
                <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-white/60">
                  <Icon className="h-3 w-3" /> {label}
                </p>
                {href && value ? (
                  <a href={href} className="mt-0.5 block truncate font-semibold text-white hover:underline">
                    {value}
                  </a>
                ) : (
                  <p className="mt-0.5 truncate font-semibold text-white">{value || '—'}</p>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          <Section title="Personal details" icon={UserRound} note={app ? 'From the application form' : undefined}>
            <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
              <Field label="Full name" value={driver.fullName} />
              <Field
                label="Date of birth"
                value={
                  driver.dateOfBirth || app?.dateOfBirth ? (
                    <>
                      {niceDate(driver.dateOfBirth || app?.dateOfBirth)}
                      {ageFrom(driver.dateOfBirth || app?.dateOfBirth) && (
                        <span className="ml-1.5 text-xs font-normal text-slate-500">({ageFrom(driver.dateOfBirth || app?.dateOfBirth)})</span>
                      )}
                    </>
                  ) : (
                    ''
                  )
                }
              />
              <Field label="Gender" value={driver.gender || app?.gender} />
              {!app?.form && <Field label="Father / husband / guardian" value={app?.guardianName} />}
              <Field label="Education" value={app?.education} />
              <Field
                label="Aadhaar number"
                mono
                value={
                  aadhaarText ? (
                    <span className="inline-flex items-center gap-2">
                      {aadhaarText}
                      <button
                        type="button"
                        onClick={() => setShowAadhaar(!showAadhaar)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-1.5 py-0.5 font-sans text-[11px] font-semibold text-[#0D642F] hover:bg-emerald-50 cursor-pointer"
                      >
                        {showAadhaar ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                        {showAadhaar ? 'Hide' : 'Show'}
                      </button>
                    </span>
                  ) : (
                    ''
                  )
                }
              />
              <Field
                label="Mobile"
                value={
                  <a href={`tel:${driver.phone}`} className="inline-flex items-center gap-1.5 text-[#0D642F] hover:underline">
                    <Phone className="h-3.5 w-3.5" /> {driver.phone}
                  </a>
                }
              />
              {(driver.email || app?.email) && (<Field
                label="E-mail"
                value={
                  driver.email || app?.email ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-slate-400" /> {driver.email || app?.email}
                    </span>
                  ) : (
                    ''
                  )
                }
              />)}
              {!app?.form && <Field label="Address" wide value={driver.address || app?.address} />}
            </dl>
          </Section>

          {app && <ApplicationFormView app={app} />}

          <Section title="Licence & auto" icon={Car}>
            <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
              <Field label="Driving licence (DL) number" mono value={driver.licenceNumber || app?.dlNumber} />
              <Field label="Licence valid until" value={niceDate(driver.licenceExpiry)} />
              <Field label="Auto number" mono value={driver.autoRegistrationNumber || app?.auto?.autoNumber} />
              <Field label="Auto location" value={driver.autoLocation || app?.auto?.location} />
              <Field label="Insurance number" mono value={driver.insuranceNumber || app?.auto?.insuranceNumber} />
              <Field label="FC number" mono value={driver.fcNumber || app?.auto?.fcNumber} />
            </dl>
          </Section>

          <Section title="Registration" icon={ClipboardCheck}>
            <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
              <Field label="Registration number" mono value={driver.registrationNumber || app?.registrationNumber} />
              <Field label="Registered on" value={niceDate(driver.joinedDate)} />
              <Field label="Application number" mono value={app?.id || driver.applicationId} />
              <Field
                label="Application filled by"
                value={app ? `${app.createdBy}${app.createdAt ? ` · ${niceDate(app.createdAt)}` : ''}` : ''}
              />
              <Field
                label="Driver app"
                wide
                value={
                  driver.appRegistered
                    ? 'She has an account in the driver app.'
                    : `Not registered yet. She signs up in the driver app with ${driver.phone}.`
                }
              />
            </dl>
          </Section>

          {app ? (
            <Section title="Steps 1 to 6" icon={ClipboardCheck} note="Result, notes and who recorded each step">
              <StepTimeline app={app} />
            </Section>
          ) : (
            <p className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-3 text-xs text-slate-500">
              This driver was not registered through the application steps, so there is no step history.
            </p>
          )}


          <Section title="Work so far" icon={Route} note="From her daily entries">
            <div className="grid grid-cols-3 gap-3">
              {[
                { icon: CalendarCheck, label: 'Days entered', value: String(entries.length) },
                { icon: Route, label: 'Kilometres', value: `${Math.round(workKm).toLocaleString('en-IN')} km` },
                { icon: IndianRupee, label: 'Earnings', value: '₹' + Math.round(workEarnings).toLocaleString('en-IN') },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="rounded-lg bg-slate-50 p-3">
                  <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    <Icon className="h-3 w-3" /> {label}
                  </p>
                  <p className="mt-1 truncate text-base font-bold text-slate-900 font-heading">{value}</p>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-slate-500">{lastEntry ? `Last entry: ${niceDate(lastEntry)}` : 'No entries yet.'}</p>
          </Section>

          <Section title="Documents" icon={FileText}>
            {docs.length === 0 ? (
              <p className="text-sm text-slate-500">No documents uploaded.</p>
            ) : (
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {docs.map((d) => (
                  <li key={d.name} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 p-3">
                    <span className="flex min-w-0 items-center gap-2">
                      <FileText className="h-4 w-4 shrink-0 text-[#0D642F]" />
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-semibold text-slate-900">{d.name}</span>
                        <span className="block truncate text-[11px] text-slate-500">{d.fileName}</span>
                      </span>
                    </span>
                    {onPreviewDoc && (
                      <button onClick={() => onPreviewDoc(d)} className="text-xs font-semibold text-[#0D642F] hover:underline cursor-pointer">
                        Preview
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>

        {/* Footer */}
        <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-slate-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <button
            onClick={onClose}
            className="h-10 rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Close
          </button>
          <div className="flex flex-col gap-2 sm:flex-row">
            {app && applicationsBase && (
              <Link
                to={`${applicationsBase}/applications/${app.id}`}
                onClick={onClose}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <ExternalLink className="h-4 w-4" /> Open application
              </Link>
            )}
            {reportLink && (
              <Link
                to={reportLink}
                onClick={onClose}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#0D642F] px-4 text-sm font-semibold text-white hover:bg-[#0B5528]"
              >
                <BarChart3 className="h-4 w-4" /> Daily, monthly &amp; yearly report
              </Link>
            )}
            {onEdit && (
              <button
                onClick={onEdit}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#0D642F] px-4 text-sm font-semibold text-white hover:bg-[#0B5528] cursor-pointer"
              >
                <Pencil className="h-4 w-4" /> Edit driver details
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
