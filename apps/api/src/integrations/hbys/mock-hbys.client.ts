import { ConflictException, Injectable } from '@nestjs/common';
import { ERROR_CODES } from '@optimed/shared';
import { createHash, randomUUID } from 'node:crypto';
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
import { buildSimplePdfDocument } from './pdf-builder';

const SLOT_DURATION_MINUTES = 20;
const MS_PER_MINUTE = 60_000;
const MS_PER_DAY = 24 * 60 * 60 * 1000;
// Clinic hours in Turkey (UTC+3): 09:00-12:00 and 13:00-17:00 => UTC 06:00-09:00 and 10:00-14:00.
const CLINIC_WINDOWS_UTC_HOURS: readonly (readonly [number, number])[] = [
  [6, 9],
  [10, 14],
];
const SUNDAY_UTC_DAY = 0;

const MOCK_HOSPITALS: readonly HbysHospital[] = [
  { code: 'cerkezkoy', name: 'Optimed Çerkezköy', city: 'Tekirdağ', district: 'Çerkezköy' },
  { code: 'corlu', name: 'Optimed Çorlu', city: 'Tekirdağ', district: 'Çorlu' },
  { code: 'kapakli', name: 'Optimed Kapaklı', city: 'Tekirdağ', district: 'Kapaklı' },
];

const DEPARTMENT_TEMPLATES: readonly { slug: string; name: string }[] = [
  { slug: 'dahiliye', name: 'Dahiliye (İç Hastalıkları)' },
  { slug: 'kardiyoloji', name: 'Kardiyoloji' },
  { slug: 'ortopedi', name: 'Ortopedi ve Travmatoloji' },
  { slug: 'kadin-dogum', name: 'Kadın Hastalıkları ve Doğum' },
  { slug: 'cocuk-sagligi', name: 'Çocuk Sağlığı ve Hastalıkları' },
  { slug: 'goz', name: 'Göz Hastalıkları' },
  { slug: 'kbb', name: 'Kulak Burun Boğaz' },
  { slug: 'genel-cerrahi', name: 'Genel Cerrahi' },
  { slug: 'noroloji', name: 'Nöroloji' },
  { slug: 'dermatoloji', name: 'Dermatoloji' },
];

interface MockBooking {
  hbysAppointmentId: string;
  hbysDoctorId: string;
  startsAt: string;
  endsAt: string;
  idempotencyKey?: string;
}

/**
 * Deterministic in-memory HBYS adapter for local development and automated tests.
 * Uses strictly fictional doctor/result/medication sample data (never real individuals).
 */
@Injectable()
export class MockHbysClient implements HbysClient {
  private readonly bookings = new Map<string, MockBooking>();
  private readonly bookingsByIdempotency = new Map<string, MockBooking>();
  private readonly receiptsByPaymentId = new Map<string, string>();
  private readonly doctorNotesBySessionId = new Map<string, HbysDoctorNoteResult>();

  listHospitals(): Promise<HbysHospital[]> {
    return Promise.resolve([...MOCK_HOSPITALS]);
  }

  listDepartments(hospitalCode: string): Promise<HbysDepartment[]> {
    const exists = MOCK_HOSPITALS.some((hospital) => hospital.code === hospitalCode);
    if (!exists) return Promise.resolve([]);
    return Promise.resolve(
      DEPARTMENT_TEMPLATES.map((dept) => ({
        hbysDepartmentId: `hbys-dept-${hospitalCode}-${dept.slug}`,
        hospitalCode,
        slug: dept.slug,
        name: dept.name,
      })),
    );
  }

  async listDoctors(params: {
    hospitalCode: string;
    hbysDepartmentId?: string;
  }): Promise<HbysDoctor[]> {
    const departments = await this.listDepartments(params.hospitalCode);
    const filtered = params.hbysDepartmentId
      ? departments.filter((dept) => dept.hbysDepartmentId === params.hbysDepartmentId)
      : departments;

    const doctors: HbysDoctor[] = [];
    let counter = 1;
    for (const dept of filtered) {
      for (let variant = 1; variant <= 2; variant += 1) {
        doctors.push({
          hbysDoctorId: `hbys-doc-${params.hospitalCode}-${dept.slug}-${variant}`,
          hospitalCode: params.hospitalCode,
          hbysDepartmentId: dept.hbysDepartmentId,
          fullName: `Örnek Hekim ${params.hospitalCode.toUpperCase().slice(0, 3)}-${counter}`,
          title: variant === 1 ? 'Uzm. Dr.' : 'Op. Dr.',
          bio: `${dept.name} polikliniği (örnek geliştirme verisi).`,
        });
        counter += 1;
      }
    }
    return doctors;
  }

  listAvailableSlots(params: { hbysDoctorId: string; date: string }): Promise<HbysSlot[]> {
    const dayStart = new Date(`${params.date}T00:00:00.000Z`);
    if (Number.isNaN(dayStart.getTime()) || dayStart.getUTCDay() === SUNDAY_UTC_DAY) {
      return Promise.resolve([]);
    }

    const now = Date.now();
    const bookedStarts = new Set<string>();
    for (const booking of this.bookings.values()) {
      if (booking.hbysDoctorId === params.hbysDoctorId) {
        bookedStarts.add(booking.startsAt);
      }
    }

    const slots: HbysSlot[] = [];
    for (const [startHour, endHour] of CLINIC_WINDOWS_UTC_HOURS) {
      for (let hour = startHour; hour < endHour; hour += 1) {
        for (let minute = 0; minute < 60; minute += SLOT_DURATION_MINUTES) {
          const start = new Date(dayStart);
          start.setUTCHours(hour, minute, 0, 0);
          const end = new Date(start.getTime() + SLOT_DURATION_MINUTES * MS_PER_MINUTE);
          const startsAt = start.toISOString();
          const preOccupied = this.isDeterministicallyBusy(params.hbysDoctorId, startsAt);
          const available = start.getTime() > now && !preOccupied && !bookedStarts.has(startsAt);
          slots.push({ startsAt, endsAt: end.toISOString(), available });
        }
      }
    }
    return Promise.resolve(slots);
  }

  matchPatient(input: HbysPatientMatchInput): Promise<HbysPatientMatchResult> {
    const digest = createHash('sha256')
      .update(`mock-hbys-patient:${input.localPatientId}`)
      .digest('hex')
      .slice(0, 16);
    return Promise.resolve({ hbysPatientId: `hbys-pat-${digest}` });
  }

  async createAppointment(input: HbysCreateAppointmentInput): Promise<HbysCreatedAppointment> {
    if (input.idempotencyKey) {
      const replay = this.bookingsByIdempotency.get(input.idempotencyKey);
      if (replay) {
        return {
          hbysAppointmentId: replay.hbysAppointmentId,
          startsAt: replay.startsAt,
          endsAt: replay.endsAt,
          status: 'confirmed',
        };
      }
    }

    const date = input.startsAt.slice(0, 10);
    const slots = await this.listAvailableSlots({ hbysDoctorId: input.hbysDoctorId, date });
    const matchingSlot = slots.find((slot) => slot.startsAt === input.startsAt);
    if (!matchingSlot || !matchingSlot.available) {
      throw new ConflictException({
        code: ERROR_CODES.SLOT_UNAVAILABLE,
        message: 'Seçilen randevu saati dolu veya uygun değil. Lütfen başka bir saat seçin.',
      });
    }

    const booking: MockBooking = {
      hbysAppointmentId: `hbys-apt-${randomUUID()}`,
      hbysDoctorId: input.hbysDoctorId,
      startsAt: matchingSlot.startsAt,
      endsAt: matchingSlot.endsAt,
      idempotencyKey: input.idempotencyKey,
    };
    this.bookings.set(booking.hbysAppointmentId, booking);
    if (input.idempotencyKey) {
      this.bookingsByIdempotency.set(input.idempotencyKey, booking);
    }

    return {
      hbysAppointmentId: booking.hbysAppointmentId,
      startsAt: booking.startsAt,
      endsAt: booking.endsAt,
      status: 'confirmed',
    };
  }

  cancelAppointment(hbysAppointmentId: string): Promise<void> {
    const existing = this.bookings.get(hbysAppointmentId);
    if (existing) {
      this.bookings.delete(hbysAppointmentId);
      if (existing.idempotencyKey) {
        this.bookingsByIdempotency.delete(existing.idempotencyKey);
      }
    }
    return Promise.resolve();
  }

  listResults(hbysPatientId: string): Promise<HbysResult[]> {
    const offset = (createHash('sha256').update(hbysPatientId).digest()[0] ?? 0) % 5;
    const daysAgo = (days: number): string => {
      const dt = new Date(Date.now() - days * MS_PER_DAY);
      dt.setUTCHours(7, 30, 0, 0);
      return dt.toISOString();
    };

    const series: { days: number; glu: number; hgb: number; ldl: number; suffix: string }[] = [
      { days: 7, glu: 106 + offset, hgb: 13.8, ldl: 128 + offset, suffix: '1' },
      { days: 60, glu: 97 + offset, hgb: 13.4, ldl: 136 + offset, suffix: '2' },
      { days: 150, glu: 91 + offset, hgb: 13.1, ldl: 142 + offset, suffix: '3' },
    ];

    const labResults: HbysResult[] = series.map((entry) => {
      const performedAt = daysAgo(entry.days);
      return {
        hbysResultId: `hbys-res-${hbysPatientId}-bio-${entry.suffix}`,
        hospitalCode: 'cerkezkoy',
        type: 'laboratory',
        title: 'Biyokimya ve Hemogram Paneli',
        performedAt,
        publishedAt: performedAt,
        reportText: null,
        hasDocument: true,
        metrics: [
          {
            code: 'GLU',
            name: 'Glukoz (Açlık)',
            value: entry.glu,
            unit: 'mg/dL',
            refMin: 70,
            refMax: 100,
            flag: entry.glu > 100 ? 'high' : 'normal',
          },
          {
            code: 'HGB',
            name: 'Hemoglobin (HGB)',
            value: entry.hgb,
            unit: 'g/dL',
            refMin: 12.0,
            refMax: 16.5,
            flag: 'normal',
          },
          {
            code: 'LDL',
            name: 'Kolesterol (LDL)',
            value: entry.ldl,
            unit: 'mg/dL',
            refMin: 0,
            refMax: 130,
            flag: entry.ldl > 130 ? 'high' : 'normal',
          },
        ],
      };
    });

    const pendingSampleTaken = new Date(Date.now() - 45 * MS_PER_MINUTE);
    const pendingEstimatedReady = new Date(pendingSampleTaken.getTime() + 4 * 60 * MS_PER_MINUTE);
    const pendingHormonePanel: HbysResult = {
      hbysResultId: `hbys-res-${hbysPatientId}-hormone-pending`,
      hospitalCode: 'cerkezkoy',
      type: 'laboratory',
      title: 'Tiroid ve Vitamin Paneli (TSH, B12, Ferritin)',
      performedAt: pendingSampleTaken.toISOString(),
      publishedAt: null,
      estimatedReadyAt: pendingEstimatedReady.toISOString(),
      reportText: null,
      hasDocument: false,
      metrics: [],
    };

    const radiologyDate = daysAgo(25);
    const radiology: HbysResult = {
      hbysResultId: `hbys-res-${hbysPatientId}-rad-1`,
      hospitalCode: 'corlu',
      type: 'radiology',
      title: 'Akciğer PA Grafisi Raporu',
      performedAt: radiologyDate,
      publishedAt: radiologyDate,
      reportText:
        'Örnek radyoloji raporu: Kalp-toraks oranı doğal sınırlardadır. Akciğer parankim alanlarında aktif infiltrasyon izlenmemiştir.',
      hasDocument: true,
      metrics: [],
    };

    return Promise.resolve([pendingHormonePanel, ...labResults, radiology]);
  }

  async getResultDocument(
    hbysPatientId: string,
    hbysResultId: string,
  ): Promise<HbysResultDocument | null> {
    const results = await this.listResults(hbysPatientId);
    const found = results.find((item) => item.hbysResultId === hbysResultId);
    if (!found || !found.hasDocument) return null;

    const lines: string[] = [
      `Tetkik Turu : ${found.type.toUpperCase()}`,
      `Tarih       : ${found.performedAt.slice(0, 10)}`,
      `Hastane     : ${found.hospitalCode.toUpperCase()}`,
      '',
    ];

    if (found.metrics.length > 0) {
      lines.push('Parametre                 Deger        Referans Araligi    Durum');
      lines.push('------------------------------------------------------------------------');
      for (const m of found.metrics) {
        const ref =
          m.refMin !== null && m.refMax !== null ? `${m.refMin} - ${m.refMax} ${m.unit}` : '-';
        lines.push(
          `${m.name.padEnd(25)} ${(String(m.value) + ' ' + m.unit).padEnd(12)} ${ref.padEnd(19)} ${m.flag.toUpperCase()}`,
        );
      }
    }
    if (found.reportText) {
      lines.push('Rapor Ozeti:');
      lines.push(found.reportText);
    }

    return {
      filename: `optimed-sonuc-${found.performedAt.slice(0, 10)}.pdf`,
      pdfBytes: buildSimplePdfDocument(found.title, lines),
    };
  }

  listPrescriptions(hbysPatientId: string): Promise<HbysPrescription[]> {
    const recent = new Date(Date.now() - 5 * MS_PER_DAY);
    recent.setUTCHours(9, 0, 0, 0);
    const older = new Date(Date.now() - 45 * MS_PER_DAY);
    older.setUTCHours(11, 0, 0, 0);

    return Promise.resolve([
      {
        hbysPrescriptionId: `hbys-rx-${hbysPatientId}-1`,
        hospitalCode: 'cerkezkoy',
        hbysDoctorId: 'hbys-doc-cerkezkoy-dahiliye-1',
        doctorName: 'Uzm. Dr. Örnek Hekim CER-1',
        departmentName: 'Dahiliye (İç Hastalıkları)',
        issuedAt: recent.toISOString(),
        notes: 'Örnek reçete kaydıdır. Hekiminizin önerdiği süre boyunca düzenli kullanınız.',
        medications: [
          {
            code: 'ORNEK-MED-101',
            name: 'Örnek-Vit D3 1000 IU Kapsül',
            dosage: '1 Kapsül',
            frequency: 'Günde 1 kez',
            durationDays: 30,
            instructions: 'Sabah kahvaltıdan sonra tok karnına',
            suggestedTimes: ['09:00'],
          },
          {
            code: 'ORNEK-MED-102',
            name: 'Örnek-Mag Plus 300 mg Tablet',
            dosage: '1 Tablet',
            frequency: 'Günde 2 kez',
            durationDays: 14,
            instructions: 'Sabah ve akşam yemeklerden sonra bir bardak su ile',
            suggestedTimes: ['08:30', '20:30'],
          },
        ],
      },
      {
        hbysPrescriptionId: `hbys-rx-${hbysPatientId}-2`,
        hospitalCode: 'corlu',
        hbysDoctorId: 'hbys-doc-corlu-kbb-1',
        doctorName: 'Uzm. Dr. Örnek Hekim COR-13',
        departmentName: 'Kulak Burun Boğaz',
        issuedAt: older.toISOString(),
        notes: 'Örnek geçmiş reçete kaydıdır.',
        medications: [
          {
            code: 'ORNEK-MED-201',
            name: 'Örnek-Nazal Deniz Suyu Spreyi',
            dosage: '2 Puf',
            frequency: 'Günde 3 kez',
            durationDays: 7,
            instructions: 'Sabah, öğle ve akşam kullanım',
            suggestedTimes: ['08:00', '14:00', '21:00'],
          },
        ],
      },
    ]);
  }

  postPayment(input: HbysPostPaymentInput): Promise<HbysPostPaymentResult> {
    const existing = this.receiptsByPaymentId.get(input.paymentId);
    if (existing) {
      return Promise.resolve({ hbysReceiptId: existing });
    }
    const digest = createHash('sha256')
      .update(`mock-hbys-receipt:${input.paymentId}:${input.providerReference}`)
      .digest('hex')
      .slice(0, 14)
      .toUpperCase();
    const hbysReceiptId = `HBYS-TAH-${digest}`;
    this.receiptsByPaymentId.set(input.paymentId, hbysReceiptId);
    return Promise.resolve({ hbysReceiptId });
  }

  submitDoctorNote(input: HbysDoctorNoteInput): Promise<HbysDoctorNoteResult> {
    const existing = this.doctorNotesBySessionId.get(input.sessionId);
    if (existing) {
      return Promise.resolve(existing);
    }
    const digest = createHash('sha256')
      .update(`mock-hbys-note:${input.sessionId}:${input.hbysAppointmentId}`)
      .digest('hex')
      .slice(0, 14)
      .toUpperCase();
    const result: HbysDoctorNoteResult = {
      hbysNoteId: `HBYS-NOT-${digest}`,
      acceptedAt: input.createdAt,
    };
    this.doctorNotesBySessionId.set(input.sessionId, result);
    return Promise.resolve(result);
  }

  async getPacsViewerUrl(
    hbysPatientId: string,
    hbysResultId: string,
  ): Promise<HbysPacsViewerLink | null> {
    const results = await this.listResults(hbysPatientId);
    const match = results.find(
      (item) => item.hbysResultId === hbysResultId && item.type === 'radiology',
    );
    if (!match) return null;

    const uidSuffix = createHash('sha256')
      .update(`pacs:${hbysPatientId}:${hbysResultId}`)
      .digest('hex')
      .slice(0, 12);
    const token = createHash('sha256')
      .update(`pacs-token:${hbysPatientId}:${hbysResultId}`)
      .digest('hex')
      .slice(0, 24);
    const studyInstanceUid = `1.2.826.0.1.3680043.8.498.${BigInt(`0x${uidSuffix}`).toString()}`;
    const expiresAt = new Date(Date.now() + 15 * MS_PER_MINUTE).toISOString();

    return {
      viewerUrl: `https://pacs-mock.optimed.example.invalid/viewer?study=${encodeURIComponent(studyInstanceUid)}&token=${token}`,
      expiresAt,
      studyInstanceUid,
      modality: 'XR',
      isMock: true,
    };
  }

  /** Marks ~1 in 6 slots busy deterministically so the UI displays both free and busy slots. */
  private isDeterministicallyBusy(hbysDoctorId: string, startsAt: string): boolean {
    const byte = createHash('sha256').update(`${hbysDoctorId}:${startsAt}`).digest()[0] ?? 0;
    return byte % 6 === 0;
  }
}
