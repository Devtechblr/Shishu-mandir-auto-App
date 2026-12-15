// The steps a new lady driver goes through, handled by the Registration Admin.
// Change the wording here and every screen follows.
import type { ApplicationStage, ApplicationStepKey } from '../types';

export interface StepDef {
  key: ApplicationStepKey;
  number: number;
  title: string;
  description: string;
  passLabel: string; // result when she moves on
  failLabel: string; // result when she stops here (a reason is required)
  /** DL test: the DL number is needed when she passes */
  needsDlNumber?: boolean;
  /** House visit: the date of the visit is needed */
  needsVisitDate?: boolean;
  /** Auto allotment: a form instead of pass / fail */
  isAllotment?: boolean;
}

export const STEPS: StepDef[] = [
  {
    key: 'application',
    number: 1,
    title: 'Application review',
    description: 'Check the application form details.',
    passLabel: 'Approved',
    failLabel: 'Rejected',
  },
  {
    key: 'house-visit',
    number: 2,
    title: 'House visit',
    description: "Visit the applicant's home.",
    needsVisitDate: true,
    passLabel: 'Approved',
    failLabel: 'Rejected',
  },
  {
    key: 'll-test',
    number: 3,
    title: 'LL test',
    description: "Learner's licence test.",
    passLabel: 'Selected',
    failLabel: 'Rejected',
  },
  {
    key: 'training',
    number: 4,
    title: 'Training',
    description: 'Auto driving training.',
    passLabel: 'Completed',
    failLabel: 'Not completed',
  },
  {
    key: 'dl-test',
    number: 5,
    title: 'DL test',
    description: 'Driving licence test.',
    passLabel: 'Pass',
    failLabel: 'Fail',
    needsDlNumber: true,
  },
  {
    key: 'auto-allotment',
    number: 6,
    title: 'Auto allotted',
    description: 'Enter the auto number, location, insurance number and FC number.',
    passLabel: 'Allotted',
    failLabel: 'Not allotted',
    isAllotment: true,
  },
];

export const stepByKey = (key: ApplicationStage) => STEPS.find((s) => s.key === key);

export const nextStage = (key: ApplicationStepKey): ApplicationStage => {
  const i = STEPS.findIndex((s) => s.key === key);
  return i >= 0 && i < STEPS.length - 1 ? STEPS[i + 1].key : 'completed';
};

export const stageLabel = (stage: ApplicationStage) =>
  stage === 'completed' ? 'Completed' : `Step ${stepByKey(stage)?.number}: ${stepByKey(stage)?.title}`;

// Registration number made when the auto is allotted, e.g. SM-2026-0001
export const formatRegistrationNumber = (year: number, seq: number) =>
  `SM-${year}-${String(seq).padStart(4, '0')}`;
