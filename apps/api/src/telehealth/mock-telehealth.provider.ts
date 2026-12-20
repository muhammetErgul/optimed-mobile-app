import { Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';
import type { TelehealthProvider, TelehealthRoomResult } from './telehealth.provider';

const ROOM_TTL_MS = 60 * 60 * 1000;

@Injectable()
export class MockTelehealthProvider implements TelehealthProvider {
  readonly name = 'mock';

  createRoomSession(params: {
    appointmentId: string;
    patientId: string;
    startsAt: Date;
  }): Promise<TelehealthRoomResult> {
    const hash = createHash('sha256')
      .update(`mock-telehealth:${params.appointmentId}:${params.patientId}`)
      .digest('hex');
    const sessionId = `th-${hash.slice(0, 16)}`;
    const joinToken = `mock_tok_${hash.slice(16, 40)}`;
    return Promise.resolve({
      sessionId,
      roomUrl: `https://telehealth-mock.optimed.example.invalid/room/${sessionId}?token=${joinToken}`,
      joinToken,
      expiresAt: new Date(Date.now() + ROOM_TTL_MS).toISOString(),
      isMock: true,
    });
  }
}
