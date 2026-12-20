import { NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env';
import type { PrismaService } from '../prisma/prisma.service';
import { LivekitTelehealthProvider } from './livekit-telehealth.provider';
import { MockTelehealthProvider } from './mock-telehealth.provider';
import { TelehealthService } from './telehealth.service';

const USER_ID = '2b5a4e2c-8d6f-4d34-9b0a-6c1d7f1e9a10';
const PATIENT_ID = '3b5a4e2c-8d6f-4d34-9b0a-6c1d7f1e9a10';
const APPT_ID = '4b5a4e2c-8d6f-4d34-9b0a-6c1d7f1e9a10';

function makeService(enabled = true) {
  const prisma = {
    patient: { findFirst: jest.fn().mockResolvedValue({ id: PATIENT_ID }) },
    appointment: {
      findFirst: jest.fn().mockResolvedValue({
        id: APPT_ID,
        startsAt: new Date(Date.now() + 600_000),
        status: 'confirmed',
      }),
    },
  };
  const config = { get: jest.fn().mockReturnValue(enabled) } as unknown as ConfigService<Env, true>;
  const service = new TelehealthService(
    prisma as unknown as PrismaService,
    config,
    new MockTelehealthProvider(),
  );
  return { service, prisma };
}

describe('TelehealthService', () => {
  it('creates deterministic mock sessions and appends 112 system alerts for emergency messages', async () => {
    const { service } = makeService(true);
    const created = await service.createOrJoinSession(USER_ID, {
      appointmentId: APPT_ID,
      locale: 'tr',
    });

    expect(created.session.isMock).toBe(true);
    expect(created.session.roomUrl).toContain('telehealth-mock.optimed.example.invalid');

    const sent = await service.sendMessage(USER_ID, APPT_ID, { message: 'Göğsümde ağrı var' });
    expect(sent.item.emergencyFlag).toBe(true);

    const list = await service.listMessages(USER_ID, APPT_ID);
    expect(list.response.items).toHaveLength(2);
    expect(list.response.items[1]?.senderRole).toBe('system');
    expect(list.response.items[1]?.message).toContain('112');
  });

  it('throws 404 when appointment does not belong to the signed-in patient (IDOR)', async () => {
    const { service, prisma } = makeService(true);
    prisma.appointment.findFirst.mockResolvedValueOnce(null);

    await expect(service.createOrJoinSession(USER_ID, { appointmentId: APPT_ID })).rejects.toThrow(
      NotFoundException,
    );
  });

  it('throws 503 when telehealth is disabled or LiveKit adapter is unconfigured', async () => {
    const { service } = makeService(false);
    await expect(service.createOrJoinSession(USER_ID, { appointmentId: APPT_ID })).rejects.toThrow(
      ServiceUnavailableException,
    );

    const livekit = new LivekitTelehealthProvider();
    await expect(
      livekit.createRoomSession({ appointmentId: APPT_ID, patientId: PATIENT_ID, startsAt: new Date() }),
    ).rejects.toThrow(ServiceUnavailableException);
  });
});
