import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  createTelehealthSessionSchema,
  sendTelehealthMessageSchema,
  type AiLocale,
  type CreateTelehealthSessionInput,
  type SendTelehealthMessageInput,
  type TelehealthMessage,
  type TelehealthMessagesResponse,
  type TelehealthSession,
} from '@optimed/shared';
import { CurrentUser } from '../common/current-user.decorator';
import { Audited, type AuthedRequest, type AuthUser } from '../common/request.types';
import { HealthConsentGuard } from '../consents/health-consent.guard';
import { TelehealthService } from './telehealth.service';

const ONE_MINUTE_MS = 60_000;

class CreateTelehealthSessionDto implements CreateTelehealthSessionInput {
  static readonly schema = createTelehealthSessionSchema;
  appointmentId!: string;
  locale?: AiLocale;
}

class SendTelehealthMessageDto implements SendTelehealthMessageInput {
  static readonly schema = sendTelehealthMessageSchema;
  message!: string;
}

@ApiTags('telehealth')
@ApiBearerAuth()
@Controller({ path: 'telehealth', version: '1' })
@UseGuards(HealthConsentGuard)
export class TelehealthController {
  constructor(private readonly telehealth: TelehealthService) {}

  @Post('sessions')
  @Throttle({ default: { limit: 10, ttl: ONE_MINUTE_MS } })
  @Audited({ action: 'telehealth.session.create', resourceType: 'appointment', strict: true })
  @ApiOperation({ summary: 'e-Muayene bekleme odası / görüşme oturumu oluşturur veya getirir' })
  async createSession(
    @CurrentUser() user: AuthUser,
    @Body() body: CreateTelehealthSessionDto,
    @Req() req: AuthedRequest,
  ): Promise<TelehealthSession> {
    const result = await this.telehealth.createOrJoinSession(user.id, body);
    req.auditPatientId = result.patientId;
    return result.session;
  }

  @Get('sessions/:appointmentId')
  @Audited({ action: 'telehealth.session.read', resourceType: 'appointment', strict: true })
  @ApiOperation({ summary: 'Randevuya ait e-Muayene oturum bilgisini döner' })
  async getSession(
    @CurrentUser() user: AuthUser,
    @Param('appointmentId', new ParseUUIDPipe()) appointmentId: string,
    @Req() req: AuthedRequest,
  ): Promise<TelehealthSession> {
    const result = await this.telehealth.getSession(user.id, appointmentId);
    req.auditPatientId = result.patientId;
    return result.session;
  }

  @Get('sessions/:appointmentId/messages')
  @Audited({ action: 'telehealth.message.list', resourceType: 'appointment', strict: true })
  @ApiOperation({ summary: 'e-Muayene sohbet mesajlarını listeler' })
  async listMessages(
    @CurrentUser() user: AuthUser,
    @Param('appointmentId', new ParseUUIDPipe()) appointmentId: string,
    @Req() req: AuthedRequest,
  ): Promise<TelehealthMessagesResponse> {
    const result = await this.telehealth.listMessages(user.id, appointmentId);
    req.auditPatientId = result.patientId;
    return result.response;
  }

  @Post('sessions/:appointmentId/messages')
  @Throttle({ default: { limit: 20, ttl: ONE_MINUTE_MS } })
  @Audited({ action: 'telehealth.message.send', resourceType: 'appointment', strict: true })
  @ApiOperation({ summary: 'e-Muayene görüşmesine mesaj gönderir (acil belirti kontrollü)' })
  async sendMessage(
    @CurrentUser() user: AuthUser,
    @Param('appointmentId', new ParseUUIDPipe()) appointmentId: string,
    @Body() body: SendTelehealthMessageDto,
    @Req() req: AuthedRequest,
  ): Promise<TelehealthMessage> {
    const result = await this.telehealth.sendMessage(user.id, appointmentId, body);
    req.auditPatientId = result.patientId;
    return result.item;
  }
}
