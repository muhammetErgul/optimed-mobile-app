import type { LabMetric, MedicationItem, ResultTypeName } from '@optimed/shared';

export const HBYS_CLIENT = Symbol('HBYS_CLIENT');

export interface HbysHospital {
  code: string;
  name: string;
  city: string;
  district: string;
}

export interface HbysDepartment {
  hbysDepartmentId: string;
  hospitalCode: string;
  slug: string;
  name: string;
}

export interface HbysDoctor {
  hbysDoctorId: string;
  hospitalCode: string;
  hbysDepartmentId: string;
  fullName: string;
  title: string;
  bio: string | null;
}

export interface HbysSlot {
  startsAt: string;
  endsAt: string;
  available: boolean;
}

export interface HbysPatientMatchInput {
  /** Local user/patient identifier; implementations must never log phone/name/birthDate. */
  localPatientId: string;
  phone: string;
  firstName: string;
  lastName: string;
  birthDate: string | null;
}

export interface HbysPatientMatchResult {
  hbysPatientId: string;
}

export interface HbysCreateAppointmentInput {
  hbysPatientId: string;
  hospitalCode: string;
  hbysDepartmentId: string;
  hbysDoctorId: string;
  startsAt: string;
  idempotencyKey?: string;
}

export interface HbysCreatedAppointment {
  hbysAppointmentId: string;
  startsAt: string;
  endsAt: string;
  status: 'pending' | 'confirmed';
}

export interface HbysResult {
  hbysResultId: string;
  hospitalCode: string;
  type: ResultTypeName;
  title: string;
  performedAt: string;
  publishedAt: string | null;
  estimatedReadyAt?: string | null;
  reportText: string | null;
  hasDocument: boolean;
  metrics: LabMetric[];
}

export interface HbysResultDocument {
  filename: string;
  pdfBytes: Buffer;
}

export interface HbysPrescription {
  hbysPrescriptionId: string;
  hospitalCode: string;
  hbysDoctorId: string;
  doctorName: string;
  departmentName: string;
  issuedAt: string;
  notes: string | null;
  medications: MedicationItem[];
}

export interface HbysPostPaymentInput {
  hbysPatientId: string;
  orderId: string;
  paymentId: string;
  provider: string;
  providerReference: string;
  amount: number;
  currency: 'TRY';
  paidAt: string;
}

export interface HbysPostPaymentResult {
  hbysReceiptId: string;
}

export interface HbysDoctorNoteInput {
  hbysAppointmentId: string;
  hbysPatientId: string;
  source: 'digital_triage';
  sessionId: string;
  summary: string;
  structuredPayload: {
    severity: 'mild' | 'moderate' | 'severe';
    durationDays: number | null;
    symptomCount: number;
    emergencyFlag: boolean;
  };
  createdAt: string;
}

export interface HbysDoctorNoteResult {
  hbysNoteId: string;
  acceptedAt: string;
}

export interface HbysPacsViewerLink {
  viewerUrl: string;
  expiresAt: string;
  studyInstanceUid: string;
  modality: string;
  isMock: boolean;
}

export interface HbysClient {
  listHospitals(): Promise<HbysHospital[]>;
  listDepartments(hospitalCode: string): Promise<HbysDepartment[]>;
  listDoctors(params: { hospitalCode: string; hbysDepartmentId?: string }): Promise<HbysDoctor[]>;
  listAvailableSlots(params: { hbysDoctorId: string; date: string }): Promise<HbysSlot[]>;
  matchPatient(input: HbysPatientMatchInput): Promise<HbysPatientMatchResult>;
  createAppointment(input: HbysCreateAppointmentInput): Promise<HbysCreatedAppointment>;
  cancelAppointment(hbysAppointmentId: string): Promise<void>;
  listResults(hbysPatientId: string): Promise<HbysResult[]>;
  getResultDocument(
    hbysPatientId: string,
    hbysResultId: string,
  ): Promise<HbysResultDocument | null>;
  getPacsViewerUrl(
    hbysPatientId: string,
    hbysResultId: string,
  ): Promise<HbysPacsViewerLink | null>;
  listPrescriptions(hbysPatientId: string): Promise<HbysPrescription[]>;
  postPayment(input: HbysPostPaymentInput): Promise<HbysPostPaymentResult>;
  submitDoctorNote(input: HbysDoctorNoteInput): Promise<HbysDoctorNoteResult>;
}
