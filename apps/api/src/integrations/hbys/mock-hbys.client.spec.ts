import { BizmedHbysClient } from './bizmed-hbys.client';
import { MockHbysClient } from './mock-hbys.client';

function nextMondayIsoDate(): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + ((8 - date.getUTCDay()) % 7 || 7));
  return date.toISOString().slice(0, 10);
}

describe('MockHbysClient', () => {
  it('lists 3 Optimed hospitals, departments, doctors and weekday slots', async () => {
    const client = new MockHbysClient();
    const hospitals = await client.listHospitals();
    expect(hospitals.map((h) => h.code)).toEqual(['cerkezkoy', 'corlu', 'kapakli']);

    const departments = await client.listDepartments('corlu');
    expect(departments.length).toBeGreaterThanOrEqual(10);

    const doctors = await client.listDoctors({
      hospitalCode: 'corlu',
      hbysDepartmentId: departments[0]!.hbysDepartmentId,
    });
    expect(doctors.length).toBeGreaterThanOrEqual(2);

    const slots = await client.listAvailableSlots({
      hbysDoctorId: doctors[0]!.hbysDoctorId,
      date: nextMondayIsoDate(),
    });
    expect(slots.length).toBeGreaterThan(0);
    expect(slots.some((s) => s.available)).toBe(true);
  });

  it('supports idempotent booking, prevents double booking, and frees slot on cancel', async () => {
    const client = new MockHbysClient();
    const doctors = await client.listDoctors({ hospitalCode: 'cerkezkoy' });
    const doc = doctors[0]!;
    const date = nextMondayIsoDate();
    const freeSlot = (
      await client.listAvailableSlots({ hbysDoctorId: doc.hbysDoctorId, date })
    ).find((slot) => slot.available)!;

    const first = await client.createAppointment({
      hbysPatientId: 'hbys-pat-1',
      hospitalCode: 'cerkezkoy',
      hbysDepartmentId: doc.hbysDepartmentId,
      hbysDoctorId: doc.hbysDoctorId,
      startsAt: freeSlot.startsAt,
      idempotencyKey: 'idem-abc12345',
    });
    const replay = await client.createAppointment({
      hbysPatientId: 'hbys-pat-1',
      hospitalCode: 'cerkezkoy',
      hbysDepartmentId: doc.hbysDepartmentId,
      hbysDoctorId: doc.hbysDoctorId,
      startsAt: freeSlot.startsAt,
      idempotencyKey: 'idem-abc12345',
    });
    expect(replay.hbysAppointmentId).toBe(first.hbysAppointmentId);

    await expect(
      client.createAppointment({
        hbysPatientId: 'hbys-pat-2',
        hospitalCode: 'cerkezkoy',
        hbysDepartmentId: doc.hbysDepartmentId,
        hbysDoctorId: doc.hbysDoctorId,
        startsAt: freeSlot.startsAt,
      }),
    ).rejects.toThrow();

    await client.cancelAppointment(first.hbysAppointmentId);
    const afterCancel = (
      await client.listAvailableSlots({ hbysDoctorId: doc.hbysDoctorId, date })
    ).find((slot) => slot.startsAt === freeSlot.startsAt);
    expect(afterCancel?.available).toBe(true);
  });

  it('returns pending + ready laboratory results, valid PDF bytes, and prescriptions', async () => {
    const client = new MockHbysClient();
    const results = await client.listResults('hbys-pat-test');
    expect(results.length).toBeGreaterThanOrEqual(5);
    const pending = results.find((r) => r.publishedAt === null)!;
    expect(pending).toBeDefined();
    expect(pending.estimatedReadyAt).toBeTruthy();

    const lab = results.find((r) => r.type === 'laboratory' && r.publishedAt !== null)!;
    expect(lab.metrics.some((m) => m.code === 'GLU')).toBe(true);

    const doc = await client.getResultDocument('hbys-pat-test', lab.hbysResultId);
    expect(doc).not.toBeNull();
    expect(doc?.pdfBytes.subarray(0, 8).toString('ascii')).toBe('%PDF-1.4');

    const prescriptions = await client.listPrescriptions('hbys-pat-test');
    expect(prescriptions.length).toBeGreaterThanOrEqual(2);
    expect(prescriptions[0]?.medications[0]?.suggestedTimes.length).toBeGreaterThan(0);
  });

  it('returns signed PACS viewer link only for radiology results', async () => {
    const client = new MockHbysClient();
    const results = await client.listResults('hbys-pat-pacs');
    const radiology = results.find((r) => r.type === 'radiology')!;
    const lab = results.find((r) => r.type === 'laboratory')!;

    const link = await client.getPacsViewerUrl('hbys-pat-pacs', radiology.hbysResultId);
    expect(link).not.toBeNull();
    expect(link?.isMock).toBe(true);
    expect(link?.viewerUrl).toContain('pacs-mock.optimed.example.invalid');
    expect(link?.studyInstanceUid).toMatch(/^1\.2\.826\./);

    await expect(client.getPacsViewerUrl('hbys-pat-pacs', lab.hbysResultId)).resolves.toBeNull();
  });

  it('stores digital triage doctor notes deterministically and idempotently', async () => {
    const client = new MockHbysClient();
    const input = {
      hbysAppointmentId: 'hbys-appt-1',
      hbysPatientId: 'hbys-pat-1',
      source: 'digital_triage' as const,
      sessionId: '2b5a4e2c-8d6f-4d34-9b0a-6c1d7f1e9a10',
      summary: 'Ön görüşme özeti.',
      structuredPayload: {
        severity: 'moderate' as const,
        durationDays: 2,
        symptomCount: 1,
        emergencyFlag: false,
      },
      createdAt: '2026-12-19T12:00:00.000Z',
    };

    const first = await client.submitDoctorNote(input);
    const replay = await client.submitDoctorNote(input);

    expect(first.hbysNoteId).toMatch(/^HBYS-NOT-[0-9A-F]{14}$/);
    expect(replay).toEqual(first);
  });
});

describe('BizmedHbysClient', () => {
  it('throws 503 hbys_not_implemented until real credentials and spec exist', async () => {
    const client = new BizmedHbysClient();
    await expect(client.listHospitals()).rejects.toThrow();
    await expect(
      client.submitDoctorNote({
        hbysAppointmentId: 'hbys-appt-1',
        hbysPatientId: 'hbys-pat-1',
        source: 'digital_triage',
        sessionId: '2b5a4e2c-8d6f-4d34-9b0a-6c1d7f1e9a10',
        summary: 'Ön görüşme özeti.',
        structuredPayload: {
          severity: 'mild',
          durationDays: 1,
          symptomCount: 0,
          emergencyFlag: false,
        },
        createdAt: '2026-12-19T12:00:00.000Z',
      }),
    ).rejects.toThrow();
    await expect(client.getPacsViewerUrl('hbys-pat-1', 'res-1')).rejects.toThrow();
  });
});
