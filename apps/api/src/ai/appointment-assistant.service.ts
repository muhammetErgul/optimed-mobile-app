import { ForbiddenException, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import type {
  AiLocale,
  AppointmentAssistantPreferences,
  AppointmentAssistantRequest,
  AppointmentAssistantResponse,
  AppointmentAssistantSlot,
  SuggestedDepartment,
  SuggestedDoctor,
} from '@optimed/shared';
import { appointmentAssistantResponseSchema } from '@optimed/shared';
import { AppointmentsService } from '../appointments/appointments.service';
import { CatalogService } from '../catalog/catalog.service';
import { PrismaService } from '../prisma/prisma.service';
import { defaultFollowUpQuestions, routeComplaintToDepartments } from './complaint-router';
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
    const hasCompletePrefs = Boolean(
      preferences.hospitalId && preferences.departmentId && preferences.doctorId && preferences.date,
    );
    const suggestions =
      emergencyFlag || hasCompletePrefs
        ? { suggestedDepartments: [], suggestedDoctors: [], followUpQuestions: [] }
        : await this.findSuggestions(message, preferences, request.locale);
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
        suggestedDepartments: suggestions.suggestedDepartments,
        suggestedDoctors: suggestions.suggestedDoctors,
        followUpQuestions: suggestions.followUpQuestions,
      }),
      patientId: user.patient?.id ?? null,
    };
  }

  private async findSuggestions(
    message: string,
    preferences: AppointmentAssistantPreferences,
    locale: AiLocale,
  ): Promise<{
    suggestedDepartments: SuggestedDepartment[];
    suggestedDoctors: SuggestedDoctor[];
    followUpQuestions: string[];
  }> {
    const routes = routeComplaintToDepartments(message, 3);
    const followUpQuestions = defaultFollowUpQuestions(locale);
    if (routes.length === 0) {
      return { suggestedDepartments: [], suggestedDoctors: [], followUpQuestions };
    }

    const hospitals = await this.catalog.listHospitals({ page: 1, pageSize: CATALOG_PAGE_SIZE });
    const hospital = preferences.hospitalId
      ? hospitals.items.find((item) => item.id === preferences.hospitalId)
      : hospitals.items[0];
    if (!hospital) {
      return { suggestedDepartments: [], suggestedDoctors: [], followUpQuestions };
    }

    const departments = await this.catalog.listDepartments({
      hospitalId: hospital.id,
      page: 1,
      pageSize: CATALOG_PAGE_SIZE,
    });

    const suggestedDepartments: SuggestedDepartment[] = [];
    for (const route of routes) {
      const dept = departments.items.find((item) => item.slug === route.slug);
      if (!dept) continue;
      suggestedDepartments.push({
        departmentId: dept.id,
        hospitalId: hospital.id,
        hospitalName: hospital.name,
        slug: dept.slug,
        name: dept.name,
        reason: route.reason[locale],
      });
    }

    const suggestedDoctors: SuggestedDoctor[] = [];
    if (suggestedDepartments.length > 0) {
      const primaryDept = suggestedDepartments[0]!;
      const doctors = await this.catalog.listDoctors({
        hospitalId: hospital.id,
        departmentId: primaryDept.departmentId,
        page: 1,
        pageSize: 4,
      });
      for (const doc of doctors.items.slice(0, 4)) {
        suggestedDoctors.push({
          doctorId: doc.id,
          departmentId: doc.departmentId,
          hospitalId: doc.hospitalId,
          fullName: doc.fullName,
          title: doc.title ?? '',
          departmentName: primaryDept.name,
          hospitalName: hospital.name,
        });
      }
    }

    return { suggestedDepartments, suggestedDoctors, followUpQuestions };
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
