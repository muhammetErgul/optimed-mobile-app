import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import {
  createAppointmentSchema,
  listAppointmentsQuerySchema,
  patientScopeQuerySchema,
  slotsQuerySchema,
  updateAppointmentSchema,
  type AppointmentItem,
  type AppointmentStatusName,
  type CreateAppointmentInput,
  type ListAppointmentsQuery,
  type Paginated,
  type PatientScopeQuery,
  type SlotsQuery,
  type SlotsResponse,
  type SupportedLocale,
  type UpdateAppointmentInput,
} from '@optimed/shared';
import { HealthConsentGuard } from '../consents/health-consent.guard';
import { CurrentUser } from '../common/current-user.decorator';
import { RequestLocale } from '../common/request-locale.decorator';
import { Audited, type AuthedRequest, type AuthUser } from '../common/request.types';
import { AppointmentsService } from './appointments.service';

export class SlotsQueryDto implements SlotsQuery {
  static readonly schema = slotsQuerySchema;
  doctorId!: string;
  date!: string;
}

export class ListAppointmentsQueryDto implements ListAppointmentsQuery {
  static readonly schema = listAppointmentsQuerySchema;
  status?: AppointmentStatusName;
  patientId?: string;
  page!: number;
  pageSize!: number;
}

export class AppointmentPatientScopeQueryDto implements PatientScopeQuery {
  static readonly schema = patientScopeQuerySchema;
  patientId?: string;
}

export class CreateAppointmentDto implements CreateAppointmentInput {
  static readonly schema = createAppointmentSchema;
  hospitalId!: string;
  departmentId!: string;
  doctorId!: string;
  startsAt!: string;
  idempotencyKey?: string;
}

export class UpdateAppointmentDto implements UpdateAppointmentInput {
  static readonly schema = updateAppointmentSchema;
  startsAt!: string;
}

@ApiTags('appointments')
@ApiBearerAuth()
@Controller({ path: 'appointments', version: '1' })
@UseGuards(HealthConsentGuard)
export class AppointmentsController {
  constructor(private readonly appointments: AppointmentsService) {}

  @ApiOperation({ summary: 'Seçilen hekim ve tarih için uygun/dolu randevu saatlerini getirir' })
  @Get('slots')
  getSlots(@Query() query: SlotsQueryDto): Promise<SlotsResponse> {
    return this.appointments.getSlots(query);
  }

  @Audited({ action: 'appointment.list', resourceType: 'appointment', strict: true })
  @ApiOperation({ summary: 'Oturum sahibinin randevularını sayfalı listeler' })
  @Get()
  async list(
    @CurrentUser() user: AuthUser,
    @Query() query: ListAppointmentsQueryDto,
    @RequestLocale() locale: SupportedLocale,
    @Req() req: AuthedRequest,
  ): Promise<Paginated<AppointmentItem>> {
    const { patientId, result } = await this.appointments.listMine(user.id, query, locale);
    req.auditPatientId = patientId;
    return result;
  }

  @Audited({ action: 'appointment.read', resourceType: 'appointment', strict: true })
  @ApiOperation({ summary: 'Tekil randevu detayını getirir' })
  @Get(':id')
  async getOne(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Query() query: AppointmentPatientScopeQueryDto,
    @RequestLocale() locale: SupportedLocale,
    @Req() req: AuthedRequest,
  ): Promise<AppointmentItem> {
    const { patientId, item } = await this.appointments.getOne(
      user.id,
      id,
      query.patientId,
      locale,
    );
    req.auditPatientId = patientId;
    return item;
  }

  @Audited({ action: 'appointment.create', resourceType: 'appointment' })
  @ApiOperation({ summary: 'Yeni randevu oluşturur (Idempotency-Key destekli)' })
  @Post()
  async create(
    @CurrentUser() user: AuthUser,
    @Body() body: CreateAppointmentDto,
    @Headers('idempotency-key') idempotencyHeader: string | undefined,
    @RequestLocale() locale: SupportedLocale,
    @Req() req: AuthedRequest,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AppointmentItem> {
    const { patientId, item, replayed } = await this.appointments.create(
      user.id,
      body,
      idempotencyHeader,
      locale,
    );
    req.auditPatientId = patientId;
    res.status(replayed ? HttpStatus.OK : HttpStatus.CREATED);
    return item;
  }

  @Audited({ action: 'appointment.update', resourceType: 'appointment' })
  @ApiOperation({ summary: 'Randevu saatini günceller' })
  @Patch(':id')
  async update(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: UpdateAppointmentDto,
    @RequestLocale() locale: SupportedLocale,
    @Req() req: AuthedRequest,
  ): Promise<AppointmentItem> {
    const { patientId, item } = await this.appointments.reschedule(user.id, id, body, locale);
    req.auditPatientId = patientId;
    return item;
  }

  @Audited({ action: 'appointment.cancel', resourceType: 'appointment' })
  @ApiOperation({ summary: 'Randevuyu iptal eder' })
  @Delete(':id')
  async remove(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @RequestLocale() locale: SupportedLocale,
    @Req() req: AuthedRequest,
  ): Promise<AppointmentItem> {
    const { patientId, item } = await this.appointments.cancel(user.id, id, locale);
    req.auditPatientId = patientId;
    return item;
  }

  @Audited({ action: 'appointment.cancel', resourceType: 'appointment' })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Randevuyu iptal eder (POST alternatifi)' })
  @Post(':id/cancel')
  async cancelPost(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @RequestLocale() locale: SupportedLocale,
    @Req() req: AuthedRequest,
  ): Promise<AppointmentItem> {
    const { patientId, item } = await this.appointments.cancel(user.id, id, locale);
    req.auditPatientId = patientId;
    return item;
  }
}
