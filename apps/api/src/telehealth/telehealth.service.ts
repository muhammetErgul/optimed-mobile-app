import {
  Inject,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ERROR_CODES,
  telehealthMessagesResponseSchema,
  telehealthSessionSchema,
  type AiLocale,
  type CreateTelehealthSessionInput,
  type SendTelehealthMessageInput,
  type TelehealthMessage,
  type TelehealthMessagesResponse,
  type TelehealthSession,
} from '@optimed/shared';
import { randomUUID } from 'node:crypto';
import { detectEmergency, emergencyGuidance } from '../ai/emergency-detector';
import { sanitizeUntrustedText } from '../ai/input-sanitizer';
import type { Env } from '../config/env';
import { PrismaService } from '../prisma/prisma.service';
import { TELEHEALTH_PROVIDER, type TelehealthProvider } from './telehealth.provider';

const JOIN_WINDOW_BEFORE_MS = 30 * 60 * 1000;

const TELEHEALTH_DISCLAIMERS: Record<AiLocale, string> = {
  tr: 'Uzaktan görüşme acil durumlar için uygun değildir. Acil belirtilerde lütfen 112’yi arayın.',
  en: 'Video visits are not suitable for emergencies. Please call 112 for urgent symptoms.',
  bg: 'Онлайн прегледът не е подходящ за спешни състояния. Обадете се на 112.',
  ro: 'Consultația online nu este pentru urgențe. Sunați la 112.',
  ar: 'الاستشارة عن بُعد غير مناسبة للحالات الطارئة. اتصل بالرقم 112.',
};

@Injectable()
export class TelehealthService {
  // Ephemeral in-memory store until `telehealth_sessions` / `telehealth_messages` Prisma tables
  // and MoH retention policies are finalized (see docs/roadmap-gaps.md).
  private readonly sessions = new Map<string, TelehealthSession>();
  private readonly messages = new Map<string, TelehealthMessage[]>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService<Env, true>,
    @Inject(TELEHEALTH_PROVIDER) private readonly provider: TelehealthProvider,
  ) {}

  async createOrJoinSession(
    userId: string,
    input: CreateTelehealthSessionInput,
  ): Promise<{ patientId: string; session: TelehealthSession }> {
    this.ensureEnabled();
    const { patientId, appointment } = await this.findOwnedActiveAppointment(
      userId,
      input.appointmentId,
    );

    const existing = this.sessions.get(appointment.id);
    if (existing && Date.parse(existing.expiresAt) > Date.now()) {
      return { patientId, session: existing };
    }

    const room = await this.provider.createRoomSession({
      appointmentId: appointment.id,
      patientId,
      startsAt: appointment.startsAt,
    });
    const locale: AiLocale = input.locale ?? 'tr';
    const canJoinNow =
      room.isMock || appointment.startsAt.getTime() - Date.now() <= JOIN_WINDOW_BEFORE_MS;

    const session = telehealthSessionSchema.parse({
      sessionId: room.sessionId,
      appointmentId: appointment.id,
      status: canJoinNow ? 'waiting_room' : 'scheduled',
      roomUrl: room.roomUrl,
      joinToken: room.joinToken,
      provider: this.provider.name,
      expiresAt: room.expiresAt,
      canJoinNow,
      disclaimer: TELEHEALTH_DISCLAIMERS[locale],
      isMock: room.isMock,
    });
    this.sessions.set(appointment.id, session);
    return { patientId, session };
  }

  async getSession(
    userId: string,
    appointmentId: string,
  ): Promise<{ patientId: string; session: TelehealthSession }> {
    this.ensureEnabled();
    const { patientId } = await this.findOwnedActiveAppointment(userId, appointmentId);
    const session = this.sessions.get(appointmentId);
    if (!session) {
      return this.createOrJoinSession(userId, { appointmentId, locale: 'tr' });
    }
    return { patientId, session };
  }

  async listMessages(
    userId: string,
    appointmentId: string,
  ): Promise<{ patientId: string; response: TelehealthMessagesResponse }> {
    this.ensureEnabled();
    const { patientId } = await this.findOwnedActiveAppointment(userId, appointmentId);
    return {
      patientId,
      response: telehealthMessagesResponseSchema.parse({
        appointmentId,
        items: this.messages.get(appointmentId) ?? [],
      }),
    };
  }

  async sendMessage(
    userId: string,
    appointmentId: string,
    input: SendTelehealthMessageInput,
  ): Promise<{ patientId: string; item: TelehealthMessage }> {
    this.ensureEnabled();
    const { patientId } = await this.findOwnedActiveAppointment(userId, appointmentId);
    const cleanText = sanitizeUntrustedText(input.message);
    const emergencyFlag = detectEmergency(cleanText, 'tr') || detectEmergency(cleanText, 'en');

    const thread = this.messages.get(appointmentId) ?? [];
    const item: TelehealthMessage = {
      id: randomUUID(),
      senderRole: 'patient',
      message: cleanText,
      emergencyFlag,
      createdAt: new Date().toISOString(),
    };
    thread.push(item);

    if (emergencyFlag) {
      thread.push({
        id: randomUUID(),
        senderRole: 'system',
        message: emergencyGuidance('tr'),
        emergencyFlag: true,
        createdAt: new Date().toISOString(),
      });
    }

    this.messages.set(appointmentId, thread);
    return { patientId, item };
  }

  private ensureEnabled(): void {
    if (!this.config.get('TELEHEALTH_ENABLED', { infer: true })) {
      throw new ServiceUnavailableException({
        code: ERROR_CODES.TELEHEALTH_UNAVAILABLE,
        message: 'e-Muayene hizmeti şu anda kapalıdır.',
      });
    }
  }

  private async findOwnedActiveAppointment(userId: string, appointmentId: string) {
    const patient = await this.prisma.patient.findFirst({
      where: { userId, deletedAt: null },
      select: { id: true },
    });
    if (!patient) {
      throw new NotFoundException({
        code: ERROR_CODES.APPOINTMENT_NOT_FOUND,
        message: 'Randevu bulunamadı.',
      });
    }
    const appointment = await this.prisma.appointment.findFirst({
      where: {
        id: appointmentId,
        patientId: patient.id,
        deletedAt: null,
        status: { in: ['pending', 'confirmed'] },
      },
      select: { id: true, startsAt: true, status: true },
    });
    if (!appointment) {
      throw new NotFoundException({
        code: ERROR_CODES.APPOINTMENT_NOT_FOUND,
        message: 'Aktif randevu bulunamadı.',
      });
    }
    return { patientId: patient.id, appointment };
  }
}
