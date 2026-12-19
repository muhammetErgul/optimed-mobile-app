import { ForbiddenException, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import type {
  AppointmentAssistantPreferences,
  AppointmentAssistantRequest,
  AppointmentAssistantResponse,
  AppointmentAssistantSlot,
} from '@optimed/shared';
import { appointmentAssistantResponseSchema } from '@optimed/shared';
import { AppointmentsService } from '../appointments/appointments.service';
import { CatalogService } from '../catalog/catalog.service';
import { PrismaService } from '../prisma/prisma.service';
import { detectEmergency, emergencyGuidance } from './emergency-detector';
import { AI_PROVIDER, type AiProvider } from './ai.provider';
import { sanitizeUntrustedText } from './input-sanitizer';
import { guardAiOutput } from './output-guard';
import { redactPii } from './pii-redactor';
import {
  APPOINTMENT_ASSISTANT_PROMPT_VERSION,
  APPOINTMENT_ASSISTANT_SYSTEM_PROMPT,
} from './prompts/appointment-assistant';

const CATALOG_PAGE_SIZE = 100;

@Injectable()
export class AppointmentAssistantService {
  private readonly logger = new Logger(AppointmentAssistantService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly catalog: CatalogService,
    private readonly appointments: AppointmentsService,
    @Inject(AI_PROVIDER) private readonly provider: AiProvider,
  ) {}

  async reply(
    userId: string,
    request: AppointmentAssistantRequest,
  ): Promise<{ response: AppointmentAssistantResponse; patientId: string | null }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        phone: true,
        patient: { select: { id: true, firstName: true, lastName: true } },
      },
    });
    if (!user) {
      throw new NotFoundException('Kullanıcı bulunamadı.');
    }

    const hasConsent = await this.prisma.consent.findFirst({
      where: { userId, type: 'explicit_consent', granted: true, revokedAt: null },
      select: { id: true },
    });
    if (!hasConsent) {
      throw new ForbiddenException(
        'Yapay zekâ asistanını kullanmak için sağlık verisi açık rızası gereklidir.',
      );
    }

    const message = sanitizeUntrustedText(request.message);
    const preferences = request.preferences ?? {};
    const knownIdentifiers = [user.phone, user.patient?.firstName, user.patient?.lastName].filter(
      (value): value is string => Boolean(value),
    );
    const inputRedacted = JSON.stringify({
      message: redactPii(message, knownIdentifiers),
      preferences,
    });
    const emergencyFlag = detectEmergency(message, request.locale);
    const slots = emergencyFlag ? [] : await this.findAvailableSlots(preferences);
    const providerReply = emergencyFlag
      ? emergencyGuidance(request.locale)
      : await this.provider.respond({
          module: 'appointment_assistant',
          locale: request.locale,
          promptVersion: APPOINTMENT_ASSISTANT_PROMPT_VERSION,
          systemPrompt: APPOINTMENT_ASSISTANT_SYSTEM_PROMPT,
          inputRedacted,
          preferences,
          slots,
        });
    const guarded = emergencyFlag
      ? { text: providerReply, blocked: false }
      : guardAiOutput(providerReply, request.locale);
    if (guarded.blocked) {
      this.logger.warn(`AI output blocked by safety guard (provider=${this.provider.name}).`);
    }
    const reply = redactPii(guarded.text, knownIdentifiers);

    const session = await this.prisma.aiSession.create({
      data: {
        userId,
        patientId: user.patient?.id ?? null,
        module: 'appointment_assistant',
        provider: this.provider.name,
        promptVersion: APPOINTMENT_ASSISTANT_PROMPT_VERSION,
        inputRedacted,
        output: reply,
        emergencyFlag,
      },
      select: { id: true },
    });

    return {
      response: appointmentAssistantResponseSchema.parse({
        sessionId: session.id,
        reply,
        emergencyFlag,
        slots,
      }),
      patientId: user.patient?.id ?? null,
    };
  }

  private async findAvailableSlots(
    preferences: AppointmentAssistantPreferences,
  ): Promise<AppointmentAssistantSlot[]> {
    const { hospitalId, departmentId, doctorId, date } = preferences;
    if (!hospitalId || !departmentId || !doctorId || !date) return [];

    const hospitals = await this.catalog.listHospitals({ page: 1, pageSize: CATALOG_PAGE_SIZE });
    const hospital = hospitals.items.find((item) => item.id === hospitalId);
    if (!hospital) throw new NotFoundException('Şube bulunamadı.');

    const departments = await this.catalog.listDepartments({
      hospitalId,
      page: 1,
      pageSize: CATALOG_PAGE_SIZE,
    });
    const department = departments.items.find((item) => item.id === departmentId);
    if (!department) throw new NotFoundException('Bölüm bulunamadı.');

    const doctors = await this.catalog.listDoctors({
      hospitalId,
      departmentId,
      page: 1,
      pageSize: CATALOG_PAGE_SIZE,
    });
    const doctor = doctors.items.find((item) => item.id === doctorId);
    if (!doctor) throw new NotFoundException('Hekim bulunamadı.');

    const availability = await this.appointments.getSlots({ doctorId, date });
    return availability.slots
      .filter((slot) => slot.available)
      .sort((left, right) => left.startsAt.localeCompare(right.startsAt))
      .slice(0, 5)
      .map((slot) => ({
        hospitalId: hospital.id,
        hospitalName: hospital.name,
        departmentId: department.id,
        departmentName: department.name,
        doctorId: doctor.id,
        doctorName: [doctor.title, doctor.fullName].filter(Boolean).join(' '),
        startsAt: slot.startsAt,
        endsAt: slot.endsAt,
      }));
  }
}
