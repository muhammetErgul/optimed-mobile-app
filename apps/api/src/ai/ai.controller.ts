import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  appointmentAssistantRequestSchema,
  type AppointmentAssistantLocale,
  type AppointmentAssistantPreferences,
  type AppointmentAssistantRequest,
  type AppointmentAssistantResponse,
} from '@optimed/shared';
import { HealthConsentGuard } from '../consents/health-consent.guard';
import { CurrentUser } from '../common/current-user.decorator';
import { Audited, type AuthedRequest, type AuthUser } from '../common/request.types';
import { AppointmentAssistantService } from './appointment-assistant.service';

class AppointmentAssistantRequestDto implements AppointmentAssistantRequest {
  static readonly schema = appointmentAssistantRequestSchema;
  message!: string;
  locale!: AppointmentAssistantLocale;
  preferences?: AppointmentAssistantPreferences;
}

const ONE_MINUTE_MS = 60_000;
// Real providers are billed per request; keep a tighter cap than the global default.
const AI_CHAT_LIMIT_PER_MINUTE = 10;

@ApiTags('ai')
@ApiBearerAuth()
@Controller({ path: 'ai/appointments', version: '1' })
@UseGuards(HealthConsentGuard)
export class AiController {
  constructor(private readonly assistant: AppointmentAssistantService) {}

  @Post('chat')
  @Throttle({ default: { limit: AI_CHAT_LIMIT_PER_MINUTE, ttl: ONE_MINUTE_MS } })
  @Audited({ action: 'ai.appointment_assistant', resourceType: 'ai_session' })
  @ApiOperation({ summary: 'Güvenli randevu asistanı mesajını işler' })
  async chat(
    @CurrentUser() user: AuthUser,
    @Body() body: AppointmentAssistantRequestDto,
    @Req() req: AuthedRequest,
  ): Promise<AppointmentAssistantResponse> {
    const result = await this.assistant.reply(user.id, body);
    if (result.patientId) req.auditPatientId = result.patientId;
    return result.response;
  }
}
