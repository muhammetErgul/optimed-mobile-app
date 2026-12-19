import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env';
import { PrismaService } from '../prisma/prisma.service';
import { getGuardianExpiry } from './patient-relations.service';
import { PatientRelationsService } from './patient-relations.service';

const OWNER_USER_ID = '00000000-0000-4000-8000-000000000001';
const PATIENT_ID = '00000000-0000-4000-8000-000000000002';
const RELATION_ID = '00000000-0000-4000-8000-000000000003';

function createService() {
  const prisma = {
    patient: {
      findFirst: jest.fn(),
      create: jest.fn(),
    },
    patientRelation: {
      create: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    $transaction: jest.fn(),
  } as unknown as PrismaService;
  const config = {
    get: jest.fn(() => 'x'.repeat(32)),
  } as unknown as ConfigService<Env, true>;
  return { service: new PatientRelationsService(prisma, config), prisma };
}

describe('getGuardianExpiry', () => {
  it('returns the UTC start of the 18th birthday while the patient is a minor', () => {
    const expiry = getGuardianExpiry(
      new Date('2010-06-15T00:00:00.000Z'),
      new Date('2026-06-14T23:59:59.999Z'),
    );

    expect(expiry?.toISOString()).toBe('2028-06-15T00:00:00.000Z');
  });

  it('returns null on or after the 18th birthday boundary', () => {
    const birthDate = new Date('2008-06-15T00:00:00.000Z');

    expect(getGuardianExpiry(birthDate, new Date('2026-06-15T00:00:00.000Z'))).toBeNull();
    expect(getGuardianExpiry(birthDate, new Date('2026-06-16T00:00:00.000Z'))).toBeNull();
  });
});

describe('PatientRelationsService', () => {
  afterEach(() => jest.useRealTimers());

  it('creates an invitation with a keyed hash and bounded expiry', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
    const { service, prisma } = createService();
    jest.mocked(prisma.patient.findFirst).mockResolvedValue({ id: PATIENT_ID } as never);
    jest.mocked(prisma.patientRelation.create).mockResolvedValue({
      id: RELATION_ID,
    } as never);

    const result = await service.createInvitation(OWNER_USER_ID, {
      relationType: 'spouse',
      scopes: ['appointments', 'results'],
      expiresInDays: 90,
    });

    const createCall = jest.mocked(prisma.patientRelation.create).mock.calls[0]?.[0];
    expect(result).toMatchObject({
      relationId: RELATION_ID,
      code: expect.any(String),
      codeExpiresAt: '2026-01-02T00:00:00.000Z',
      accessExpiresAt: '2026-04-01T00:00:00.000Z',
    });
    expect(createCall?.data.inviteCodeHash).not.toBe(result.code);
    expect(createCall?.data).toMatchObject({
      patientId: PATIENT_ID,
      relationType: 'spouse',
      scopes: ['appointments', 'results'],
      status: 'pending',
    });
  });

  it('claims a valid invitation exactly once without activating access', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-01-01T12:00:00.000Z'));
    const { service, prisma } = createService();
    jest.mocked(prisma.patientRelation.findFirst).mockResolvedValue({
      id: RELATION_ID,
      patientId: PATIENT_ID,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      status: 'pending',
      relativeUserId: null,
      patient: { userId: '00000000-0000-4000-8000-000000000005', deletedAt: null },
    } as never);
    jest.mocked(prisma.patientRelation.updateMany).mockResolvedValue({ count: 1 } as never);

    await expect(service.claimInvitation(OWNER_USER_ID, 'a'.repeat(43))).resolves.toEqual({
      relationId: RELATION_ID,
      patientId: PATIENT_ID,
      status: 'pending',
    });

    expect(prisma.patientRelation.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ id: RELATION_ID, relativeUserId: null }),
        data: expect.objectContaining({ relativeUserId: OWNER_USER_ID, inviteCodeHash: null }),
      }),
    );
    expect(prisma.patientRelation.update).not.toHaveBeenCalled();
  });

  it('rejects a claim when another user already consumed the invitation', async () => {
    const { service, prisma } = createService();
    jest.mocked(prisma.patientRelation.findFirst).mockResolvedValue({
      id: RELATION_ID,
      createdAt: new Date(),
      status: 'pending',
      relativeUserId: null,
      patient: { userId: '00000000-0000-4000-8000-000000000005', deletedAt: null },
    } as never);
    jest.mocked(prisma.patientRelation.updateMany).mockResolvedValue({ count: 0 } as never);

    await expect(service.claimInvitation(OWNER_USER_ID, 'a'.repeat(43))).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('activates only a claimed pending relation owned by the patient', async () => {
    const { service, prisma } = createService();
    jest.mocked(prisma.patient.findFirst).mockResolvedValue({ id: PATIENT_ID } as never);
    jest.mocked(prisma.patientRelation.findFirst).mockResolvedValue({
      id: RELATION_ID,
      relativeUserId: '00000000-0000-4000-8000-000000000004',
      status: 'pending',
    } as never);
    jest.mocked(prisma.patientRelation.updateMany).mockResolvedValue({ count: 1 } as never);

    await service.approveRelation(OWNER_USER_ID, RELATION_ID);

    expect(prisma.patientRelation.updateMany).toHaveBeenCalledWith({
      where: expect.objectContaining({
        id: RELATION_ID,
        patientId: PATIENT_ID,
        status: 'pending',
        relativeUserId: { not: null },
      }),
      data: { status: 'active', consentedAt: expect.any(Date) },
    });
  });

  it('creates a guardian relation only while the dependent is under 18', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
    const { service, prisma } = createService();
    const transaction = {
      patient: {
        create: jest.fn().mockResolvedValue({
          id: PATIENT_ID,
          firstName: 'Ada',
          lastName: 'Örnek',
          birthDate: new Date('2015-03-10T00:00:00.000Z'),
          gender: 'female',
          email: null,
        }),
      },
      patientRelation: {
        create: jest.fn().mockResolvedValue({ id: RELATION_ID }),
      },
    };
    jest.mocked(prisma.$transaction).mockImplementation((async (callback: (tx: unknown) => unknown) =>
      callback(transaction)) as never);

    const result = await service.createDependent(OWNER_USER_ID, {
      firstName: 'Ada',
      lastName: 'Örnek',
      birthDate: '2015-03-10',
      gender: 'female',
      scopes: ['appointments', 'results', 'prescriptions'],
    });

    expect(result.id).toBe(PATIENT_ID);
    expect(transaction.patientRelation.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          patientId: PATIENT_ID,
          relativeUserId: OWNER_USER_ID,
          relationType: 'guardian',
          isGuardian: true,
          status: 'active',
          expiresAt: new Date('2033-03-10T00:00:00.000Z'),
        }),
      }),
    );
  });

  it('rejects dependent creation for adults', async () => {
    const { service, prisma } = createService();

    await expect(
      service.createDependent(OWNER_USER_ID, {
        firstName: 'Ada',
        lastName: 'Örnek',
        birthDate: '2000-03-10',
        gender: 'female',
        scopes: ['appointments'],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});
