import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ERROR_CODES } from '@optimed/shared';
import type {
  HbysClient,
  HbysCreateAppointmentInput,
  HbysCreatedAppointment,
  HbysDepartment,
  HbysDoctor,
  HbysDoctorNoteInput,
  HbysDoctorNoteResult,
  HbysHospital,
  HbysPacsViewerLink,
  HbysPatientMatchInput,
  HbysPatientMatchResult,
  HbysPostPaymentInput,
  HbysPostPaymentResult,
  HbysPrescription,
  HbysResult,
  HbysResultDocument,
  HbysSlot,
} from './hbys.client';

/**
 * Placeholder skeleton for BizMed HBYS integration.
 * Do NOT guess BizMed endpoints, payloads, or authentication headers; implement only once
 * the open questions in `docs/integration-questions.md` are answered by the BizMed team.
 */
@Injectable()
export class BizmedHbysClient implements HbysClient {
  listHospitals(): Promise<HbysHospital[]> {
    // TODO(bizmed): Map hospital/branch master list endpoint once BizMed API spec is provided.
    return this.notImplemented();
  }

  listDepartments(_hospitalCode: string): Promise<HbysDepartment[]> {
    // TODO(bizmed): Map outpatient clinic/department listing per branch.
    return this.notImplemented();
  }

  listDoctors(_params: { hospitalCode: string; hbysDepartmentId?: string }): Promise<HbysDoctor[]> {
    // TODO(bizmed): Map active physician roster and title/specialty fields.
    return this.notImplemented();
  }

  listAvailableSlots(_params: { hbysDoctorId: string; date: string }): Promise<HbysSlot[]> {
    // TODO(bizmed): Map physician work schedule & free slot query (timezone & slot duration rules).
    return this.notImplemented();
  }

  matchPatient(_input: HbysPatientMatchInput): Promise<HbysPatientMatchResult> {
    // TODO(bizmed): Confirm patient matching rule (TC Kimlik No + birthDate vs phone) & new-patient registration.
    return this.notImplemented();
  }

  createAppointment(_input: HbysCreateAppointmentInput): Promise<HbysCreatedAppointment> {
    // TODO(bizmed): Implement reservation/lock + idempotency semantics against BizMed.
    return this.notImplemented();
  }

  cancelAppointment(_hbysAppointmentId: string): Promise<void> {
    // TODO(bizmed): Implement cancellation endpoint and cancellation cutoff window handling.
    return this.notImplemented();
  }

  listResults(_hbysPatientId: string): Promise<HbysResult[]> {
    // TODO(bizmed): Map laboratory & radiology results endpoint (confirm reference range & abnormal flag format).
    return this.notImplemented();
  }

  getResultDocument(
    _hbysPatientId: string,
    _hbysResultId: string,
  ): Promise<HbysResultDocument | null> {
    // TODO(bizmed): Map official signed PDF report download endpoint from BizMed / LIS.
    return this.notImplemented();
  }

  getPacsViewerUrl(
    _hbysPatientId: string,
    _hbysResultId: string,
  ): Promise<HbysPacsViewerLink | null> {
    // TODO(bizmed): Map one-time signed PACS web viewer URL endpoint (tetkik.optimed.com.tr / DICOMweb).
    return this.notImplemented();
  }

  listPrescriptions(_hbysPatientId: string): Promise<HbysPrescription[]> {
    // TODO(bizmed): Map e-Recete / prescription history endpoint & medication dosage schedule fields.
    return this.notImplemented();
  }

  postPayment(_input: HbysPostPaymentInput): Promise<HbysPostPaymentResult> {
    // TODO(bizmed): Map cashier collection / e-Arsiv invoice notification endpoint once BizMed spec arrives.
    return this.notImplemented();
  }

  submitDoctorNote(_input: HbysDoctorNoteInput): Promise<HbysDoctorNoteResult> {
    // TODO(bizmed): Map pre-visit digital triage doctor note attachment endpoint once BizMed spec arrives.
    return this.notImplemented();
  }

  private notImplemented(): Promise<never> {
    return Promise.reject(
      new ServiceUnavailableException({
        code: ERROR_CODES.HBYS_NOT_IMPLEMENTED,
        message: 'BizMed HBYS bağlantısı henüz yapılandırılmadı.',
      }),
    );
  }
}
