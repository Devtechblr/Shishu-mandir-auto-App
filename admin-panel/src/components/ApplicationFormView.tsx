// Everything from the paper application form, for reading (application page and driver details)
import React, { useState } from 'react';
import { Briefcase, ClipboardList, Eye, EyeOff, Home, Landmark, MapPin, StickyNote, UserRound, Users } from 'lucide-react';
import type { DriverApplication } from '../types';
import { addressText } from '../lib/applicationForm';

const niceDate = (v?: string) => {
  if (!v) return '';
  const d = new Date(v.length === 10 ? v + 'T00:00:00' : v);
  return isNaN(d.getTime()) ? v : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};
const rupees = (v?: string) => (v && v.trim() ? (/^\d+$/.test(v.trim()) ? '₹' + Number(v).toLocaleString('en-IN') : v) : '');

const Field: React.FC<{ label: string; value?: React.ReactNode; wide?: boolean; mono?: boolean }> = ({ label, value, wide, mono }) => (
  <div className={wide ? 'sm:col-span-2' : ''}>
    <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</dt>
    <dd className={`mt-0.5 break-words text-sm text-slate-900 ${mono ? 'font-mono' : 'font-medium'}`}>
      {value === undefined || value === null || value === '' ? <span className="font-normal text-slate-400">Not given</span> : value}
    </dd>
  </div>
);

const Section: React.FC<{ title: string; icon: React.ElementType; children: React.ReactNode }> = ({ title, icon: Icon, children }) => (
  <section className="rounded-xl border border-slate-200 bg-white">
    <header className="flex items-center gap-2 border-b border-slate-100 px-4 py-3">
      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-[#0D642F]">
        <Icon className="h-4 w-4" />
      </span>
      <h4 className="text-sm font-bold text-slate-900">{title}</h4>
    </header>
    <div className="p-4">{children}</div>
  </section>
);

const Grid: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">{children}</dl>
);

const Hidden: React.FC<{ value: string; last?: number }> = ({ value, last = 4 }) => {
  const [show, setShow] = useState(false);
  if (!value) return null;
  return (
    <span className="inline-flex items-center gap-2">
      {show ? value : `${'X'.repeat(Math.max(0, value.length - last))}${value.slice(-last)}`}
      <button
        type="button"
        onClick={() => setShow(!show)}
        className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-1.5 py-0.5 font-sans text-[11px] font-semibold text-[#0D642F] hover:bg-emerald-50 cursor-pointer"
      >
        {show ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
        {show ? 'Hide' : 'Show'}
      </button>
    </span>
  );
};

/**
 * withBasics: also show name, gender, date of birth, education, Aadhaar, mobile, e-mail
 * (the driver details window shows those itself, so it leaves this off)
 */
export const ApplicationFormView: React.FC<{ app: DriverApplication; withBasics?: boolean; twoColumns?: boolean }> = ({
  app,
  withBasics,
  twoColumns,
}) => {
  const f = app.form;
  const aadhaar = (app.aadhaarNumber || '').replace(/\s/g, '');

  return (
    <div className={twoColumns ? 'gap-4 lg:columns-2 [&>*]:mb-4 [&>*]:break-inside-avoid' : 'space-y-4'}>
      {(f || withBasics) && (
        <Section title="Application" icon={ClipboardList}>
          <Grid>
            <Field label="Can. ID" mono value={f?.candidateId} />
            <Field label="Application number" mono value={app.id} />
            <Field label="Date of application" value={niceDate(f?.applicationDate || app.createdAt)} />
            <Field
              label="Date of house visit"
              value={niceDate(app.steps?.['house-visit']?.date || f?.houseVisitDate) || 'At step 2'}
            />
          </Grid>
        </Section>
      )}

      <Section title="1. Personal details" icon={UserRound}>
        <Grid>
          {withBasics && (
            <>
              <Field label="Candidate's name" value={app.fullName} />
              <Field label="Gender" value={app.gender} />
              <Field label="Date of birth" value={niceDate(app.dateOfBirth)} />
              <Field label="Academic qualification" value={app.education} />
            </>
          )}
          {f ? (
            <>
              <Field label="Father's name" value={f.fatherName} />
              <Field label="Husband's name" value={f.husbandName} />
              <Field label="Husband status" value={f.husbandStatus} />
              <Field label="Mother tongue" value={f.motherTongue} />
              <Field label="Native (if migrant)" value={f.native} />
              <Field label="Religion" value={f.religion} />
              <Field label="Caste category" value={f.casteCategory} />
              {withBasics && <Field label="Aadhaar No." mono value={aadhaar ? <Hidden value={aadhaar} /> : ''} />}
              <Field label="PAN card No." mono value={f.panNumber ? <Hidden value={f.panNumber} /> : ''} />
              {(f.childName || f.childCourse) && (
                <>
                  <Field label="Child / trainee (school child or SMCC)" value={f.childName} />
                  <Field label="Course / Std. studying" value={f.childCourse} />
                </>
              )}
            </>
          ) : (
            <>
              <Field label="Father / husband / guardian" value={app.guardianName} />
              {withBasics && <Field label="Aadhaar No." mono value={aadhaar ? <Hidden value={aadhaar} /> : ''} />}
            </>
          )}
        </Grid>
      </Section>

      <Section title="2. Contact details" icon={MapPin}>
        <Grid>
          {withBasics && <Field label="Contact No 1" value={app.phone} />}
          {f && <Field label="Contact No 2" value={f.contactNo2} />}
          {app.email && <Field label="E-mail" value={app.email} />}
          {f ? (
            <>
              <Field label="Current address" wide value={addressText(f.address)} />
              <Field
                label="Permanent address"
                wide
                value={f.permanentSame ? 'Same as the current address' : addressText(f.permanentAddress)}
              />
            </>
          ) : (
            <Field label="Address" wide value={app.address} />
          )}
        </Grid>
      </Section>

      {f && (
        <>
          <Section title="3. Employment and living details" icon={Briefcase}>
            <Grid>
              <Field label="Employment" value={f.employment} />
              <Field label="Job role" value={f.jobRole} />
              <Field label="Monthly salary" value={rupees(f.monthlySalary)} />
              <Field label="Years of experience" value={f.yearsOfExperience} />
              <Field
                label="House roof"
                value={
                  f.roofType ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Home className="h-3.5 w-3.5 text-slate-400" /> {f.roofType}
                    </span>
                  ) : (
                    ''
                  )
                }
              />
              <Field
                label="Ownership of house"
                value={f.houseOwnership ? `${f.houseOwnership}${f.rentAmount ? ` · ${rupees(f.rentAmount)}` : ''}` : ''}
              />
            </Grid>
          </Section>

          <Section title="4. Family details" icon={Users}>
            {f.family?.length ? (
              <div className="-mx-4 -my-4 overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5">Name</th>
                      <th className="px-3 py-2.5">Gender</th>
                      <th className="px-3 py-2.5">Relationship</th>
                      <th className="px-3 py-2.5">Work</th>
                      <th className="px-3 py-2.5 text-right">Salary</th>
                      <th className="px-3 py-2.5">School / college</th>
                      <th className="px-4 py-2.5 text-right">School fees</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {f.family.map((m, i) => (
                      <tr key={i}>
                        <td className="px-4 py-2.5 font-medium text-slate-900">{m.name}</td>
                        <td className="px-3 py-2.5 text-slate-700">{m.gender || '—'}</td>
                        <td className="px-3 py-2.5 text-slate-700">{m.relation || '—'}</td>
                        <td className="px-3 py-2.5 text-slate-700">{m.work || '—'}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums text-slate-700">{rupees(m.salary) || '—'}</td>
                        <td className="px-3 py-2.5 text-slate-700">{m.school || '—'}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-slate-700">{rupees(m.schoolFees) || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm text-slate-400">No family members given.</p>
            )}
          </Section>

          <Section title="5. Bank details" icon={Landmark}>
            <Grid>
              <Field label="Bank" value={[f.bankName, f.bankBranch].filter(Boolean).join(' · ')} />
              <Field label="Account No." mono value={f.accountNumber ? <Hidden value={f.accountNumber} /> : ''} />
              <Field label="IFSC code" mono value={f.ifsc} />
              <Field label="CIBIL score" value={f.cibilScore} />
            </Grid>
          </Section>
        </>
      )}

      {(app.notes || f?.recommendations) && (
        <Section title="Remarks" icon={StickyNote}>
          <Grid>
            <Field label="Remarks" wide value={app.notes && <span className="whitespace-pre-wrap">{app.notes}</span>} />
            {f && <Field label="Recommendations" wide value={f.recommendations && <span className="whitespace-pre-wrap">{f.recommendations}</span>} />}
          </Grid>
        </Section>
      )}

      {!f && (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-3 text-xs text-slate-500">
          This application was made before the full paper form was added, so only the basic details are here.
        </p>
      )}
    </div>
  );
};
