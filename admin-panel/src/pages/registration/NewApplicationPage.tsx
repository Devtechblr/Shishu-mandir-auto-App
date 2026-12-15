// Step 1: the Registration Admin fills in the paper application form, section by section
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FilePlus2, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { inputClass, labelClass } from './applicationUi';
import type { ApplicationForm, FamilyMember, FormAddress } from '../../types';
import {
  EMPLOYMENT,
  GENDERS,
  HUSBAND_STATUS,
  OWNERSHIP,
  ROOF_TYPES,
  addressText,
  emptyForm,
  emptyMember,
} from '../../lib/applicationForm';

type Change = React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>;

const Card: React.FC<{ n?: number; title: string; note?: string; children: React.ReactNode }> = ({ n, title, note, children }) => (
  <section className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
    <header className="border-b border-slate-100 px-5 py-3.5">
      <h2 className="flex items-center gap-2.5 text-sm font-bold text-slate-900">
        {n !== undefined && (
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0D642F] text-xs font-bold text-white">{n}</span>
        )}
        {title}
      </h2>
      {note && <p className="mt-0.5 text-xs text-slate-500">{note}</p>}
    </header>
    <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">{children}</div>
  </section>
);

const Box: React.FC<{ label: string; wide?: boolean; children: React.ReactNode }> = ({ label, wide, children }) => (
  <div className={wide ? 'sm:col-span-2' : ''}>
    <label className={labelClass}>{label}</label>
    {children}
  </div>
);

// the paper form's tick boxes: one choice, tap again to clear
const Choice: React.FC<{ options: string[]; value: string; onChange: (v: string) => void; required?: boolean }> = ({
  options,
  value,
  onChange,
  required,
}) => (
  <div className="flex flex-wrap gap-2" role="radiogroup">
    {options.map((o) => {
      const on = value === o;
      return (
        <button
          key={o}
          type="button"
          role="radio"
          aria-checked={on}
          onClick={() => onChange(on && !required ? '' : o)}
          className={`rounded-lg border px-3.5 py-2 text-sm font-medium transition cursor-pointer ${
            on ? 'border-[#168D45] bg-emerald-50 text-[#0D642F] ring-1 ring-[#168D45]' : 'border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          {o}
        </button>
      );
    })}
  </div>
);

const AddressFields: React.FC<{ a: FormAddress; set: (k: keyof FormAddress, v: string) => void; required?: boolean }> = ({
  a,
  set,
  required,
}) => {
  const f = (k: keyof FormAddress, label: string, extra?: React.InputHTMLAttributes<HTMLInputElement>) => (
    <Box label={label}>
      <input className={inputClass} value={a[k]} onChange={(e) => set(k, e.target.value)} {...extra} />
    </Box>
  );
  return (
    <>
      {f('houseNo', 'House No.')}
      {f('street', 'Street name')}
      {f('area', 'Area')}
      {f('city', `City / Town / Village${required ? ' *' : ''}`, { required })}
      {f('landmark', 'Landmark')}
      {f('district', 'District')}
      {f('state', 'State')}
      {f('postalCode', 'Postal code', { inputMode: 'numeric', maxLength: 6, placeholder: '6 digits' })}
    </>
  );
};

export const NewApplicationPage: React.FC<{ basePath: string }> = ({ basePath }) => {
  const { createApplication } = useApp();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [f, setF] = useState({
    fullName: '',
    phone: '',
    dateOfBirth: '',
    gender: 'Female',
    aadhaarNumber: '',
    email: '',
    education: '',
    notes: '',
  });
  const [form, setForm] = useState<ApplicationForm>(emptyForm);

  const set = (k: keyof typeof f) => (e: Change) => setF((p) => ({ ...p, [k]: e.target.value }));
  const setF2 = (k: keyof ApplicationForm) => (e: Change) => setForm((p) => ({ ...p, [k]: e.target.value }));
  const pick = (k: keyof ApplicationForm) => (v: string) => setForm((p) => ({ ...p, [k]: v }));
  const setAddr = (which: 'address' | 'permanentAddress') => (k: keyof FormAddress, v: string) =>
    setForm((p) => ({ ...p, [which]: { ...p[which], [k]: v } }));
  const setMember = (i: number, k: keyof FamilyMember, v: string) =>
    setForm((p) => ({ ...p, family: p.family.map((m, j) => (j === i ? { ...m, [k]: v } : m)) }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const digits = (s: string) => s.replace(/\s/g, '');
    const aadhaar = digits(f.aadhaarNumber);
    const pan = form.panNumber.trim().toUpperCase();
    const ifsc = form.ifsc.trim().toUpperCase();
    if (aadhaar && !/^\d{12}$/.test(aadhaar)) return setError('Aadhaar number must be 12 digits.');
    if (pan && !/^[A-Z]{5}\d{4}[A-Z]$/.test(pan)) return setError('PAN card number looks wrong (like ABCDE1234F).');
    if (form.contactNo2 && !/^\d{10}$/.test(digits(form.contactNo2))) return setError('Contact No 2 must be 10 digits.');
    for (const a of [form.address, ...(form.permanentSame ? [] : [form.permanentAddress])])
      if (a.postalCode && !/^\d{6}$/.test(a.postalCode.trim())) return setError('Postal code must be 6 digits.');
    if (ifsc && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) return setError('IFSC code looks wrong (11 characters, like CNRB0001234).');

    const cleanForm: ApplicationForm = {
      ...form,
      panNumber: pan,
      ifsc,
      contactNo2: digits(form.contactNo2),
      accountNumber: digits(form.accountNumber),
      permanentAddress: form.permanentSame ? form.address : form.permanentAddress,
      family: form.family.filter((m) => m.name.trim()),
    };
    setBusy(true);
    try {
      const id = await createApplication({
        ...f,
        aadhaarNumber: aadhaar,
        guardianName: form.fatherName.trim() || form.husbandName.trim(),
        address: addressText(form.address),
        hubId: '',
        hubName: '',
        form: cleanForm,
      });
      navigate(`${basePath}/applications/${id}`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 font-heading">New Application</h1>
        <p className="mt-1 text-sm text-slate-600">
          Step 1: copy the paper application form (the house visit date is entered at step 2).
           Only the fields marked * are needed; fill in the rest if it is on the form.
        </p>
      </div>

      <form onSubmit={submit} className="space-y-5">
        <Card title="Application">
          <Box label="Can. ID (on the paper form)">
            <input className={inputClass} value={form.candidateId} onChange={setF2('candidateId')} />
          </Box>
          <Box label="Date of application">
            <input className={inputClass} type="date" value={form.applicationDate} onChange={setF2('applicationDate')} />
          </Box>
        </Card>

        <Card n={1} title="Personal details">
          <Box label="Candidate's name *" wide>
            <input className={inputClass} required value={f.fullName} onChange={set('fullName')} placeholder="As in Aadhaar" />
          </Box>
          <Box label="Gender">
            <Choice options={GENDERS} value={f.gender} onChange={(v) => setF((p) => ({ ...p, gender: v }))} required />
          </Box>
          <Box label="Date of birth">
            <input className={inputClass} type="date" value={f.dateOfBirth} onChange={set('dateOfBirth')} />
          </Box>
          <Box label="Academic qualification">
            <input className={inputClass} value={f.education} onChange={set('education')} placeholder="e.g. 10th pass" />
          </Box>
          <Box label="Father's name">
            <input className={inputClass} value={form.fatherName} onChange={setF2('fatherName')} />
          </Box>
          <Box label="Husband's name">
            <input className={inputClass} value={form.husbandName} onChange={setF2('husbandName')} />
          </Box>
          <Box label="Husband status" wide>
            <Choice options={HUSBAND_STATUS} value={form.husbandStatus} onChange={pick('husbandStatus')} />
          </Box>
          <Box label="Mother tongue">
            <input className={inputClass} value={form.motherTongue} onChange={setF2('motherTongue')} />
          </Box>
          <Box label="Native (if migrant)">
            <input className={inputClass} value={form.native} onChange={setF2('native')} />
          </Box>
          <Box label="Religion">
            <input className={inputClass} value={form.religion} onChange={setF2('religion')} />
          </Box>
          <Box label="Caste category">
            <input className={inputClass} value={form.casteCategory} onChange={setF2('casteCategory')} />
          </Box>
          <Box label="Aadhaar No.">
            <input className={inputClass} inputMode="numeric" value={f.aadhaarNumber} onChange={set('aadhaarNumber')} placeholder="12 digits" />
          </Box>
          <Box label="PAN card No.">
            <input
              className={`${inputClass} uppercase`}
              maxLength={10}
              value={form.panNumber}
              onChange={setF2('panNumber')}
              placeholder="ABCDE1234F"
            />
          </Box>
          <p className="sm:col-span-2 -mb-2 text-xs font-semibold text-slate-600">
            If the candidate is the mother of a school child / SMCC trainee
          </p>
          <Box label="Name of the child / trainee">
            <input className={inputClass} value={form.childName} onChange={setF2('childName')} />
          </Box>
          <Box label="Course / Std. studying">
            <input className={inputClass} value={form.childCourse} onChange={setF2('childCourse')} />
          </Box>
        </Card>

        <Card n={2} title="Contact details" note="Current address (where she lives now)">
          <AddressFields a={form.address} set={setAddr('address')} required />
          <Box label="Contact No 1 * (she logs in to the driver app with it)">
            <input className={inputClass} required inputMode="numeric" value={f.phone} onChange={set('phone')} placeholder="10-digit number" />
          </Box>
          <Box label="Contact No 2">
            <input className={inputClass} inputMode="numeric" value={form.contactNo2} onChange={setF2('contactNo2')} placeholder="10-digit number" />
          </Box>
          <label className="sm:col-span-2 flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 px-3.5 py-3 text-sm text-slate-700 hover:bg-slate-50">
            <input
              type="checkbox"
              className="h-4 w-4 accent-[#168D45]"
              checked={form.permanentSame}
              onChange={(e) => setForm((p) => ({ ...p, permanentSame: e.target.checked }))}
            />
            Permanent address is the same as the current address
          </label>
          {!form.permanentSame && (
            <>
              <p className="sm:col-span-2 -mb-2 text-xs font-semibold text-slate-600">Permanent address</p>
              <AddressFields a={form.permanentAddress} set={setAddr('permanentAddress')} />
            </>
          )}
        </Card>

        <Card n={3} title="Employment and living details">
          <Box label="Employment" wide>
            <Choice options={EMPLOYMENT} value={form.employment} onChange={pick('employment')} />
          </Box>
          <Box label="Job role">
            <input className={inputClass} value={form.jobRole} onChange={setF2('jobRole')} />
          </Box>
          <Box label="Monthly salary (₹)">
            <input className={inputClass} inputMode="numeric" value={form.monthlySalary} onChange={setF2('monthlySalary')} />
          </Box>
          <Box label="Years of experience">
            <input className={inputClass} inputMode="numeric" value={form.yearsOfExperience} onChange={setF2('yearsOfExperience')} />
          </Box>
          <Box label="Nature of house roof">
            <Choice options={ROOF_TYPES} value={form.roofType} onChange={pick('roofType')} />
          </Box>
          <Box label="Ownership of house">
            <Choice options={OWNERSHIP} value={form.houseOwnership} onChange={pick('houseOwnership')} />
          </Box>
          {(form.houseOwnership === 'Rent' || form.houseOwnership === 'Lease') && (
            <Box label={form.houseOwnership === 'Rent' ? 'Rent per month (₹)' : 'Lease amount (₹)'}>
              <input className={inputClass} inputMode="numeric" value={form.rentAmount} onChange={setF2('rentAmount')} />
            </Box>
          )}
        </Card>

        <section className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
            <h2 className="flex items-center gap-2.5 text-sm font-bold text-slate-900">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0D642F] text-xs font-bold text-white">4</span>
              Family details
            </h2>
            <button
              type="button"
              onClick={() => setForm((p) => ({ ...p, family: [...p.family, emptyMember()] }))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#168D45] px-3 py-1.5 text-xs font-semibold text-[#0D642F] hover:bg-emerald-50 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add member
            </button>
          </header>
          <div className="space-y-3 p-5">
            {form.family.length === 0 && <p className="text-sm text-slate-500">No family members added.</p>}
            {form.family.map((m, i) => (
              <div key={i} className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-600">Member {i + 1}</span>
                  <button
                    type="button"
                    aria-label={`Remove member ${i + 1}`}
                    onClick={() => setForm((p) => ({ ...p, family: p.family.filter((_, j) => j !== i) }))}
                    className="rounded-md p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {(
                    [
                      ['name', 'Name'],
                      ['gender', 'Gender'],
                      ['relation', 'Relationship to the applicant'],
                      ['work', 'Work details (if working)'],
                      ['salary', 'Salary (₹)'],
                      ['school', 'School / college name'],
                      ['schoolFees', 'School fees (₹)'],
                    ] as [keyof FamilyMember, string][]
                  ).map(([k, label]) => (
                    <div key={k}>
                      <label className={labelClass}>{label}</label>
                      {k === 'gender' ? (
                        <select className={inputClass} value={m.gender} onChange={(e) => setMember(i, 'gender', e.target.value)}>
                          <option value="">—</option>
                          <option>Female</option>
                          <option>Male</option>
                          <option>Transgender</option>
                        </select>
                      ) : (
                        <input
                          className={inputClass}
                          inputMode={k === 'salary' || k === 'schoolFees' ? 'numeric' : undefined}
                          value={m[k]}
                          onChange={(e) => setMember(i, k, e.target.value)}
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        <Card n={5} title="Bank details" note="Optional">
          <Box label="Bank name">
            <input className={inputClass} value={form.bankName} onChange={setF2('bankName')} />
          </Box>
          <Box label="Branch">
            <input className={inputClass} value={form.bankBranch} onChange={setF2('bankBranch')} />
          </Box>
          <Box label="Account No.">
            <input className={inputClass} inputMode="numeric" value={form.accountNumber} onChange={setF2('accountNumber')} />
          </Box>
          <Box label="IFSC code">
            <input
              className={`${inputClass} uppercase`}
              maxLength={11}
              value={form.ifsc}
              onChange={setF2('ifsc')}
              placeholder="CNRB0001234"
            />
          </Box>
          <Box label="CIBIL score">
            <input className={inputClass} inputMode="numeric" value={form.cibilScore} onChange={setF2('cibilScore')} />
          </Box>
        </Card>

        <Card title="Remarks">
          <Box label="Remarks" wide>
            <textarea className={inputClass} rows={3} value={f.notes} onChange={set('notes')} placeholder="From the house visit" />
          </Box>
          <Box label="Recommendations" wide>
            <textarea className={inputClass} rows={2} value={form.recommendations} onChange={setF2('recommendations')} />
          </Box>
        </Card>

        {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{error}</p>}

        <div className="sticky bottom-0 z-10 flex justify-end gap-2 border-t border-slate-200 bg-slate-50/95 py-3 backdrop-blur">
          <button type="button" onClick={() => navigate(-1)} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700">
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl bg-[#168D45] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0D642F] disabled:opacity-60 cursor-pointer"
          >
            <FilePlus2 className="h-4 w-4" />
            {busy ? 'Saving...' : 'Create Application'}
          </button>
        </div>
      </form>
    </div>
  );
};
