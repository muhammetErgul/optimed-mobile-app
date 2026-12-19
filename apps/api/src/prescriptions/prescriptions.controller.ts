import { Controller, Get, Param, ParseUUIDPipe, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  listPrescriptionsQuerySchema,
  patientScopeQuerySchema,
  type ListPrescriptionsQuery,
  type Paginated,
  type PatientScopeQuery,
  type PrescriptionDetail,
  type PrescriptionSummary,
} from '@optimed/shared';
import { HealthConsentGuard } from '../consents/health-consent.guard';
import { CurrentUser } from '../common/current-user.decorator';
import { Audited, type AuthedRequest, type AuthUser } from '../common/request.types';
import { PrescriptionsService } from './prescriptions.service';

export class ListPrescriptionsQueryDto implements ListPrescriptionsQuery {
  static readonly schema = listPrescriptionsQuerySchema;
  patientId?: string;
  page!: number;
  pageSize!: number;
}

export class PrescriptionScopeQueryDto implements PatientScopeQuery {
  static readonly schema = patientScopeQuerySchema;
  patientId?: string;
}

@ApiTags('prescriptions')
@ApiBearerAuth()
@Controller({ path: 'prescriptions', version: '1' })
@UseGuards(HealthConsentGuard)
export class PrescriptionsController {
  constructor(private readonly prescriptions: PrescriptionsService) {}

  @Audited({ action: 'prescription.list', resourceType: 'prescription', strict: true })
  @ApiOperation({ summary: 'Hasta (veya yetkili yakını) için reçeteleri sayfalı listeler' })
  @Get()
  async list(
    @CurrentUser() user: AuthUser,
    @Query() query: ListPrescriptionsQueryDto,
    @Req() req: AuthedRequest,
  ): Promise<Paginated<PrescriptionSummary>> {
    req.auditPatientId = query.patientId;
    const { patientId, result } = await this.prescriptions.list(user.id, query);
    req.auditPatientId = patientId ?? query.patientId;
    return result;
  }

  @Audited({ action: 'prescription.read', resourceType: 'prescription', strict: true })
  @ApiOperation({ summary: 'Tekil reçete detayını ve ilaç kullanım saatlerini getirir' })
  @Get(':id')
  async getOne(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Query() query: PrescriptionScopeQueryDto,
    @Req() req: AuthedRequest,
  ): Promise<PrescriptionDetail> {
    req.auditPatientId = query.patientId;
    const { patientId, item } = await this.prescriptions.getOne(user.id, id, query.patientId);
    req.auditPatientId = patientId;
    return item;
  }
}
