import { BadRequestException, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import {
  digitalTriageResponseSchema,
  ERROR_CODES,
  type DigitalTriageRequest,
  type DigitalTriageResponse,
} from '@optimed/shared';
import { HBYS_CLIENT, type HbysClient } from '../integrations/hbys/hbys.client';
import { PrismaService } from '../prisma/prisma.service';
import { AI_PROVIDER, type AiProvider } from './ai.provider';
import { collectIdentifiers, persistAiSession, sanitizeAndGuardOutput } from './ai-session.helper';
import { aiDisclaimer } from './disclaimers';
import { detectEmergency, emergencyGuidance } from './emergency-detector';
import { sanitizeUntrustedText } from './input-sanitizer';
import { redactPii } from './pii-redactor';
import {
  DIGITAL_TRIAGE_PROMPT_VERSION,
  DIGITAL_TRIAGE_SYSTEM_PROMPT,
} from './prompts/digital-triage';

@Injectable()
export class DigitalTriageService {
  private readonly logger = new Logger(DigitalTriageService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(AI_PROVIDER) private readonly provider: AiProvider,
    @Inject(HBYS_CLIENT) private readonly hbys: HbysClient,
  ) {}

  async submit(
    userId: string,
    request: DigitalTriageRequest,
  ): Promise<{ response: DigitalTriageResponse; patientId: string }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        phone: true,
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            hbysPatientId: true,
            email: true,
          },
        },
      },
    });
    if (!user?.patient) {
      throw new NotFoundException({
        code: ERROR_CODES.PROFILE_NOT_FOUND,
        message: 'Ön görüşme özeti oluşturmak için hasta profilinizi tamamlayın.',
      });
    }

    const appointment = await this.prisma.appointment.findFirst({
      where: { id: request.appointmentId, patientId: user.patient.id, deletedAt: null },
      include: { department: { select: { name: true } } },
    });
    if (!appointment) {
      throw new NotFoundException({
        code: ERROR_CODES.APPOINTMENT_NOT_FOUND,
        message: 'Randevu bulunamadı.',
      });
    }
    if (
      appointment.status === 'cancelled' ||
      appointment.status === 'completed' ||
      appointment.status === 'no_show'
    ) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Yalnızca aktif yaklaşan randevular için ön görüşme özeti gönderilebilir.',
      });
    }

    const chiefComplaint = sanitizeUntrustedText(request.chiefComplaint);
    const symptoms = (request.symptoms ?? []).map(sanitizeUntrustedText).filter(Boolean);
    const additionalNotes = request.additionalNotes
      ? sanitizeUntrustedText(request.additionalNotes)
      : undefined;
    const durationDays = request.durationDays ?? null;

    const combinedText = [chiefComplaint, ...symptoms, additionalNotes ?? ''].join(' ');
    const emergencyFlag = detectEmergency(combinedText, request.locale);

    const knownIdentifiers = collectIdentifiers([
      user.phone,
      user.patient.firstName,
      user.patient.lastName,
      user.patient.email,
    ]);
    const inputRedacted = JSON.stringify({
      appointmentId: appointment.id,
      departmentName: appointment.department.name,
      chiefComplaint: redactPii(chiefComplaint, knownIdentifiers),
      durationDays,
      severity: request.severity,
      symptoms: symptoms.map((symptom) => redactPii(symptom, knownIdentifiers)),
      additionalNotes: additionalNotes ? redactPii(additionalNotes, knownIdentifiers) : null,
    });

    const rawReply = emergencyFlag
      ? emergencyGuidance(request.locale)
      : await this.provider.respond({
          module: 'digital_triage',
          locale: request.locale,
          promptVersion: DIGITAL_TRIAGE_PROMPT_VERSION,
          systemPrompt: DIGITAL_TRIAGE_SYSTEM_PROMPT,
          inputRedacted,
          context: {
            departmentName: appointment.department.name,
            severity: request.severity,
            durationDays,
            symptomCount: symptoms.length,
          },
        });

    const summary = sanitizeAndGuardOutput(
      rawReply,
      request.locale,
      emergencyFlag,
      knownIdentifiers,
      this.provider.name,
      this.logger,
    );

    const sessionId = await persistAiSession(this.prisma, {
      userId,
      patientId: user.patient.id,
      module: 'digital_triage',
      provider: this.provider.name,
      promptVersion: DIGITAL_TRIAGE_PROMPT_VERSION,
      inputRedacted,
      output: summary,
      emergencyFlag,
    });

    let sentToHbys = false;
    let hbysNoteId: string | null = null;
    if (!emergencyFlag && appointment.hbysAppointmentId && user.patient.hbysPatientId) {
      const note = await this.hbys.submitDoctorNote({
        hbysAppointmentId: appointment.hbysAppointmentId,
        hbysPatientId: user.patient.hbysPatientId,
        source: 'digital_triage',
        sessionId,
        summary,
        structuredPayload: {
          severity: request.severity,
          durationDays,
          symptomCount: symptoms.length,
          emergencyFlag: false,
        },
        createdAt: new Date().toISOString(),
      });
      sentToHbys = true;
      hbysNoteId = note.hbysNoteId;
    }

    return {
      response: digitalTriageResponseSchema.parse({
        sessionId,
        summary,
        emergencyFlag,
        sentToHbys,
        hbysNoteId,
        disclaimer: aiDisclaimer(request.locale),
      }),
      patientId: user.patient.id,
    };
  }
}
