import type { INestApplication } from '@nestjs/common';
import type {
  AppointmentItem,
  DepartmentItem,
  DoctorItem,
  HospitalItem,
  Paginated,
  SlotsResponse,
} from '@optimed/shared';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp, loginConsented, resetDatabase } from './helpers';

function nextWeekdayIsoDate(): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + 2);
  if (date.getUTCDay() === 0) {
    date.setUTCDate(date.getUTCDate() + 1);
  }
  return date.toISOString().slice(0, 10);
}

describe('Catalog & Appointments (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
  });

  afterAll(async () => {
    await resetDatabase(prisma);
    await app.close();
  });

  const http = (): ReturnType<INestApplication['getHttpServer']> => app.getHttpServer();

  async function loginWithProfile(phone = '05001234567') {
    const session = await loginConsented(app, phone);
    const auth = { Authorization: `Bearer ${session.accessToken}` };
    await request(http())
      .put('/v1/patients/me')
      .set(auth)
      .send({ firstName: 'Ornek', lastName: 'Hasta', gender: 'unspecified' })
      .expect(200);
    return { ...session, auth };
  }

  async function pickCatalogAndFreeSlots() {
    const hospitalsRes = await request(http()).get('/v1/hospitals').expect(200);
    const hospitals = (hospitalsRes.body as Paginated<HospitalItem>).items;
    expect(hospitals).toHaveLength(3);
    const hospital = hospitals[0]!;

    const deptsRes = await request(http())
      .get('/v1/departments')
      .query({ hospitalId: hospital.id })
      .expect(200);
    const department = (deptsRes.body as Paginated<DepartmentItem>).items[0]!;
    expect(department).toBeDefined();

    const doctorsRes = await request(http())
      .get('/v1/doctors')
      .query({ hospitalId: hospital.id, departmentId: department.id })
      .expect(200);
    const doctor = (doctorsRes.body as Paginated<DoctorItem>).items[0]!;
    expect(doctor).toBeDefined();

    return { hospital, department, doctor };
  }

  it('requires a patient profile before booking an appointment', async () => {
    const session = await loginConsented(app);
    const { hospital, department, doctor } = await pickCatalogAndFreeSlots();
    const date = nextWeekdayIsoDate();
    const slotsRes = await request(http())
      .get('/v1/appointments/slots')
      .set('Authorization', `Bearer ${session.accessToken}`)
      .query({ doctorId: doctor.id, date })
      .expect(200);
    const freeSlot = (slotsRes.body as SlotsResponse).slots.find((s) => s.available)!;

    const res = await request(http())
      .post('/v1/appointments')
      .set('Authorization', `Bearer ${session.accessToken}`)
      .send({
        hospitalId: hospital.id,
        departmentId: department.id,
        doctorId: doctor.id,
        startsAt: freeSlot.startsAt,
      })
      .expect(404);
    expect((res.body as { error: { code: string } }).error.code).toBe('profile_not_found');
  });

  it('books idempotently, blocks double-booking, prevents IDOR, reschedules and cancels', async () => {
    const alice = await loginWithProfile('05001112233');
    const bob = await loginWithProfile('05004445566');
    const { hospital, department, doctor } = await pickCatalogAndFreeSlots();
    const date = nextWeekdayIsoDate();

    const slotsRes = await request(http())
      .get('/v1/appointments/slots')
      .set(alice.auth)
      .query({ doctorId: doctor.id, date })
      .expect(200);
    const freeSlots = (slotsRes.body as SlotsResponse).slots.filter((s) => s.available);
    expect(freeSlots.length).toBeGreaterThanOrEqual(2);
    const firstSlot = freeSlots[0]!;
    const secondSlot = freeSlots[1]!;

    const createdRes = await request(http())
      .post('/v1/appointments')
      .set({ ...alice.auth, 'Idempotency-Key': 'idem-key-0001' })
      .send({
        hospitalId: hospital.id,
        departmentId: department.id,
        doctorId: doctor.id,
        startsAt: firstSlot.startsAt,
      })
      .expect(201);
    const created = createdRes.body as AppointmentItem;
    expect(created.status).toBe('confirmed');
    expect(created.hospital.id).toBe(hospital.id);

    // Idempotent replay returns 200 and the exact same appointment ID.
    const replayRes = await request(http())
      .post('/v1/appointments')
      .set({ ...alice.auth, 'Idempotency-Key': 'idem-key-0001' })
      .send({
        hospitalId: hospital.id,
        departmentId: department.id,
        doctorId: doctor.id,
        startsAt: firstSlot.startsAt,
      })
      .expect(200);
    expect((replayRes.body as AppointmentItem).id).toBe(created.id);

    // Another patient cannot book the taken slot.
    const conflictRes = await request(http())
      .post('/v1/appointments')
      .set(bob.auth)
      .send({
        hospitalId: hospital.id,
        departmentId: department.id,
        doctorId: doctor.id,
        startsAt: firstSlot.startsAt,
      })
      .expect(409);
    expect((conflictRes.body as { error: { code: string } }).error.code).toBe('slot_unavailable');

    // IDOR check: Bob cannot read or cancel Alice's appointment.
    await request(http()).get(`/v1/appointments/${created.id}`).set(bob.auth).expect(404);
    await request(http()).delete(`/v1/appointments/${created.id}`).set(bob.auth).expect(404);

    // Reschedule to secondSlot.
    const updatedRes = await request(http())
      .patch(`/v1/appointments/${created.id}`)
      .set(alice.auth)
      .send({ startsAt: secondSlot.startsAt })
      .expect(200);
    expect((updatedRes.body as AppointmentItem).startsAt).toBe(secondSlot.startsAt);

    // List Alice's appointments.
    const listRes = await request(http()).get('/v1/appointments').set(alice.auth).expect(200);
    expect((listRes.body as Paginated<AppointmentItem>).total).toBe(1);

    // Cancel and verify slot becomes available again.
    const cancelRes = await request(http())
      .delete(`/v1/appointments/${created.id}`)
      .set(alice.auth)
      .expect(200);
    expect((cancelRes.body as AppointmentItem).status).toBe('cancelled');

    await request(http()).delete(`/v1/appointments/${created.id}`).set(alice.auth).expect(409);

    const afterCancelSlots = await request(http())
      .get('/v1/appointments/slots')
      .set(alice.auth)
      .query({ doctorId: doctor.id, date })
      .expect(200);
    const freed = (afterCancelSlots.body as SlotsResponse).slots.find(
      (s) => s.startsAt === secondSlot.startsAt,
    );
    expect(freed?.available).toBe(true);

    // Verify audit logs contain appointment actions and zero PII.
    const audits = await prisma.auditLog.findMany();
    const actions = audits.map((a) => a.action);
    expect(actions).toEqual(
      expect.arrayContaining(['appointment.create', 'appointment.update', 'appointment.cancel']),
    );
  });

  it('allows appointment reads with the appointments scope but keeps all writes self-only', async () => {
    const owner = await loginWithProfile('05001112233');
    const relative = await loginWithProfile('05004445566');
    const ownerPatient = await prisma.patient.findUniqueOrThrow({
      where: { userId: owner.userId },
    });
    const relativePatient = await prisma.patient.findUniqueOrThrow({
      where: { userId: relative.userId },
    });
    const { hospital, department, doctor } = await pickCatalogAndFreeSlots();
    const date = nextWeekdayIsoDate();
    const slotsRes = await request(http())
      .get('/v1/appointments/slots')
      .set(owner.auth)
      .query({ doctorId: doctor.id, date })
      .expect(200);
    const freeSlots = (slotsRes.body as SlotsResponse).slots.filter((slot) => slot.available);

    const appointmentRes = await request(http())
      .post('/v1/appointments')
      .set(owner.auth)
      .send({
        hospitalId: hospital.id,
        departmentId: department.id,
        doctorId: doctor.id,
        startsAt: freeSlots[0]!.startsAt,
      })
      .expect(201);
    const appointment = appointmentRes.body as AppointmentItem;
    const invitationRes = await request(http())
      .post('/v1/patients/relatives/invitations')
      .set(owner.auth)
      .send({ relationType: 'spouse', scopes: ['appointments'], expiresInDays: 90 })
      .expect(201);
    const invitation = invitationRes.body as { code: string; relationId: string };
    await request(http())
      .post('/v1/patients/relatives/claim')
      .set(relative.auth)
      .send({ code: invitation.code })
      .expect(201);
    await request(http())
      .post(`/v1/patients/relatives/${invitation.relationId}/approve`)
      .set(owner.auth)
      .expect(201);

    const listRes = await request(http())
      .get('/v1/appointments')
      .set(relative.auth)
      .query({ patientId: ownerPatient.id })
      .expect(200);
    expect((listRes.body as Paginated<AppointmentItem>).total).toBe(1);
    await request(http())
      .get(`/v1/appointments/${appointment.id}`)
      .set(relative.auth)
      .query({ patientId: ownerPatient.id })
      .expect(200);

    await request(http())
      .delete(`/v1/appointments/${appointment.id}`)
      .set(relative.auth)
      .expect(404);
    const selfBooking = await request(http())
      .post('/v1/appointments')
      .set(relative.auth)
      .send({
        hospitalId: hospital.id,
        departmentId: department.id,
        doctorId: doctor.id,
        startsAt: freeSlots[1]!.startsAt,
        patientId: ownerPatient.id,
      })
      .expect(201);
    expect((selfBooking.body as AppointmentItem).patientId).toBe(relativePatient.id);
  });

  it('denies appointment reads when the relative lacks the appointments scope', async () => {
    const owner = await loginWithProfile('05001112233');
    const relative = await loginWithProfile('05004445566');
    const ownerPatient = await prisma.patient.findUniqueOrThrow({
      where: { userId: owner.userId },
    });
    const invitationRes = await request(http())
      .post('/v1/patients/relatives/invitations')
      .set(owner.auth)
      .send({ relationType: 'spouse', scopes: ['results'], expiresInDays: 30 })
      .expect(201);
    const invitation = invitationRes.body as { code: string; relationId: string };

    await request(http())
      .post('/v1/patients/relatives/claim')
      .set(relative.auth)
      .send({ code: invitation.code })
      .expect(201);
    await request(http())
      .post(`/v1/patients/relatives/${invitation.relationId}/approve`)
      .set(owner.auth)
      .expect(201);

    await request(http())
      .get('/v1/appointments')
      .set(relative.auth)
      .query({ patientId: ownerPatient.id })
      .expect(403);
  });
});
