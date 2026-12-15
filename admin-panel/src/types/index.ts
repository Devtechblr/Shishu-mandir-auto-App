export type UserRole = 'admin' | 'super-admin' | 'registration-admin';

export type DriverStatus = 'Active' | 'Absent';
export type VerificationStatus = 'Verified' | 'Pending' | 'Rejected';
export type ApprovalStatus = 'Draft' | 'Pending Approval' | 'Approved' | 'Rejected';
export type RequestType = 'New Registration' | 'Profile Update';
export type DocumentVerificationStatus = 'Verified' | 'Pending' | 'Needs Review';

export interface DriverDocument {
  name: string;
  fileName: string;
  fileSize?: string;
  fileType?: string;
  fileDataUrl?: string;
  uploadedAt: string;
  verificationStatus: DocumentVerificationStatus;
  previewType: 'aadhaar' | 'licence' | 'rc' | 'photo';
}

export interface Driver {
  id: string;
  /** the driver app account (empty if not registered in the app) */
  appUid?: string;
  /** when the driver last opened the notifications in the app (ms, 0 = never) */
  notifSeenAt?: number;
  fullName: string;
  dateOfBirth: string;
  gender: string;
  phone: string;
  email: string;
  address: string;
  photoUrl: string;
  licenceNumber: string;
  licenceExpiry: string;
  autoRegistrationNumber: string;
  assignedHubId: string;
  assignedHubName: string;
  yearsOfExperience: number;
  status: DriverStatus;
  verificationStatus: VerificationStatus;
  joinedDate: string;
  lastUpdated: string;
  totalRides: number;
  distanceKm: number;
  earningsInr: number;
  lastActiveAt: string;
  absenceDate?: string;
  absenceReason?: string;
  rating: number;
  /** true when the driver has an account in the driver app */
  appRegistered?: boolean;
  /** set when the driver came through the application steps */
  registrationNumber?: string;
  applicationId?: string;
  insuranceNumber?: string;
  fcNumber?: string;
  autoLocation?: string;
  documents: {
    aadhaar: DriverDocument;
    licence: DriverDocument;
    rc: DriverDocument;
    photo: DriverDocument;
  };
}

export interface ApprovalRequest {
  requestId: string;
  driverId: string;
  driverName: string;
  requestType: RequestType;
  submittedBy: string;
  submittedById: string;
  submittedDate: string;
  status: ApprovalStatus;
  rejectionReason?: string;
  reviewedBy?: string;
  reviewedDate?: string;
  previousData?: Partial<Driver>;
  proposedData: Partial<Driver>;
}

export interface Hub {
  id: string;
  name: string;
  location: string;
  city: string;
  capacity: number;
  coordinatorName: string;
  contactPhone: string;
  status: 'Active' | 'Maintenance' | 'Inactive';
  establishedDate: string;
}

export interface AdminAccount {
  role?: UserRole;
  id: string;
  name: string;
  email: string;
  phone: string;
  assignedHub: string;
  status: 'Active' | 'Inactive';
  joinedDate: string;
  lastActive: string;
  avatarUrl: string;
}

export interface ActivityLog {
  id: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  target: string;
  timestamp: string;
  type: 'registration' | 'update' | 'approval' | 'rejection' | 'hub' | 'admin';
}

export interface AuthSession {
  role: UserRole;
  userId: string;
  name: string;
  email: string;
  assignedHub?: string;
  avatarUrl: string;
  phone?: string;
  joinedDate?: string;
  lastActive?: string;
}

export type EmailChangeStatus = 'Pending Verification' | 'Verified' | 'Rejected';

export interface EmailChangeRequest {
  requestId: string;
  targetType: 'Organization' | 'Admin';
  targetId: string;
  accountName: string;
  previousEmail: string;
  newEmail: string;
  reason?: string;
  changedBy: string;
  requestDate: string;
  status: EmailChangeStatus;
}

// ---------- New driver applications (Registration Admin) ----------
export type ApplicationStepKey =
  | 'application'
  | 'house-visit'
  | 'll-test'
  | 'training'
  | 'dl-test'
  | 'auto-allotment';
export type ApplicationStage = ApplicationStepKey | 'completed';
export type ApplicationStatus = 'In Progress' | 'Rejected' | 'Completed';

export interface ApplicationStepRecord {
  outcome: 'pass' | 'fail';
  result: string; // e.g. Approved, Rejected, Selected, Pass, Fail
  reason?: string;
  notes?: string;
  /** house visit: the day of the visit (YYYY-MM-DD) */
  date?: string;
  by: string;
  byId: string;
  at: string;
}

/** The paper application form, section by section (all optional) */
export interface FamilyMember {
  name: string;
  gender: string;
  relation: string;
  work: string;
  salary: string;
  school: string;
  schoolFees: string;
}
export interface FormAddress {
  houseNo: string;
  street: string;
  area: string;
  city: string;
  landmark: string;
  district: string;
  state: string;
  postalCode: string;
}
export interface ApplicationForm {
  candidateId: string;
  applicationDate: string;
  houseVisitDate: string;
  fatherName: string;
  husbandName: string;
  husbandStatus: string;
  motherTongue: string;
  native: string;
  religion: string;
  panNumber: string;
  casteCategory: string;
  childName: string;
  childCourse: string;
  address: FormAddress;
  permanentSame: boolean;
  permanentAddress: FormAddress;
  contactNo2: string;
  employment: string;
  jobRole: string;
  monthlySalary: string;
  yearsOfExperience: string;
  roofType: string;
  houseOwnership: string;
  rentAmount: string;
  family: FamilyMember[];
  bankName: string;
  bankBranch: string;
  accountNumber: string;
  ifsc: string;
  cibilScore: string;
  recommendations: string;
}

export interface AutoAllotment {
  autoNumber: string;
  location: string;
  insuranceNumber: string;
  fcNumber: string;
}

export interface DriverApplication {
  id: string;
  fullName: string;
  phone: string;
  dateOfBirth: string;
  gender: string;
  address: string;
  aadhaarNumber: string;
  email: string;
  guardianName: string;
  education: string;
  hubId: string;
  hubName: string;
  notes: string;
  /** everything else from the paper form (applications made before it have none) */
  form?: ApplicationForm;
  stage: ApplicationStage;
  status: ApplicationStatus;
  steps: Partial<Record<ApplicationStepKey, ApplicationStepRecord>>;
  dlNumber?: string;
  auto?: AutoAllotment;
  registrationNumber?: string;
  createdBy: string;
  createdById: string;
  createdAt: string;
  updatedAt: string;
}

export interface Announcement {
  id: string;
  /** YYYY-MM-DD: drivers see it from this day */
  date: string;
  title: string;
  message: string;
  sentBy: string;
  /** ISO time it was sent (empty for old ones added in the Firebase console) */
  sentAt: string;
  /** general, meeting, holiday, training, documents, urgent */
  kind: string;
  sentById?: string;
}

/** A message to one driver (shown only in that driver's app) */
export interface DriverMessage {
  id: string;
  toUid: string;
  toPhone: string;
  toName: string;
  kind: string;
  title: string;
  message: string;
  sentBy: string;
  sentById: string;
  /** ISO time */
  sentAt: string;
}
