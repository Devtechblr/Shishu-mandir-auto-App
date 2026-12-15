// The paper application form: choices, an empty form, and address text
import type { ApplicationForm, FamilyMember, FormAddress } from '../types';

export const GENDERS = ['Female', 'Transgender'];
export const HUSBAND_STATUS = ['Unmarried', 'With the family', 'Abandoned', 'Died'];
export const EMPLOYMENT = ['Unemployed', 'Part time', 'Full time'];
export const ROOF_TYPES = ['Hut', 'Sheet', 'RCC'];
export const OWNERSHIP = ['Own', 'Rent', 'Lease'];

export const emptyAddress = (): FormAddress => ({
  houseNo: '',
  street: '',
  area: '',
  city: '',
  landmark: '',
  district: '',
  state: 'Karnataka',
  postalCode: '',
});

export const emptyMember = (): FamilyMember => ({
  name: '',
  gender: '',
  relation: '',
  work: '',
  salary: '',
  school: '',
  schoolFees: '',
});

export const emptyForm = (): ApplicationForm => ({
  candidateId: '',
  applicationDate: new Date().toLocaleDateString('en-CA'),
  houseVisitDate: '',
  fatherName: '',
  husbandName: '',
  husbandStatus: '',
  motherTongue: '',
  native: '',
  religion: '',
  panNumber: '',
  casteCategory: '',
  childName: '',
  childCourse: '',
  address: emptyAddress(),
  permanentSame: true,
  permanentAddress: emptyAddress(),
  contactNo2: '',
  employment: '',
  jobRole: '',
  monthlySalary: '',
  yearsOfExperience: '',
  roofType: '',
  houseOwnership: '',
  rentAmount: '',
  family: [emptyMember()],
  bankName: 'Canara Bank',
  bankBranch: '',
  accountNumber: '',
  ifsc: '',
  cibilScore: '',
  recommendations: '',
});

/** One line, e.g. "12, 3rd Cross, Hennur, near the temple, Bengaluru, Bengaluru Urban, Karnataka 560049" */
export const addressText = (a?: Partial<FormAddress>) => {
  if (!a) return '';
  const parts = [a.houseNo, a.street, a.area, a.landmark ? `near ${a.landmark}` : '', a.city, a.district]
    .map((p) => (p || '').trim())
    .filter(Boolean);
  const tail = [a.state, a.postalCode].map((p) => (p || '').trim()).filter(Boolean).join(' ');
  return [...parts, tail].filter(Boolean).join(', ');
};
