import { Controller, Get, Param, ParseUUIDPipe, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  listResultsQuerySchema,
  metricHistoryQuerySchema,
  patientScopeQuerySchema,
  type ListResultsQuery,
  type MetricHistoryQuery,
  type MetricHistoryResponse,
  type PacsViewerResponse,
  type Paginated,
  type PatientScopeQuery,
  type ResultDetail,
  type ResultDocumentResponse,
  type ResultSummary,
  type ResultTypeName,
} from '@optimed/shared';
import { HealthConsentGuard } from '../consents/health-consent.guard';
import { CurrentUser } from '../common/current-user.decorator';
import { Audited, type AuthedRequest, type AuthUser } from '../common/request.types';
import { ResultsService } from './results.service';

export class ListResultsQueryDto implements ListResultsQuery {
  static readonly schema = listResultsQuerySchema;
  patientId?: string;
  type?: ResultTypeName;
  page!: number;
  pageSize!: number;
}

export class MetricHistoryQueryDto implements MetricHistoryQuery {
  static readonly schema = metricHistoryQuerySchema;
  patientId?: string;
  metricCode!: string;
}

export class PatientScopeQueryDto implements PatientScopeQuery {
  static readonly schema = patientScopeQuerySchema;
  patientId?: string;
}

@ApiTags('results')
@ApiBearerAuth()
@Controller({ path: 'results', version: '1' })
@UseGuards(HealthConsentGuard)
export class ResultsController {
  constructor(private readonly results: ResultsService) {}

  @Audited({ action: 'result.list', resourceType: 'result', strict: true })
  @ApiOperation({ summary: 'Hasta (veya yetkili yakını) için tetkik sonuçlarını sayfalı listeler' })
  @Get()
  async list(
    @CurrentUser() user: AuthUser,
    @Query() query: ListResultsQueryDto,
    @Req() req: AuthedRequest,
  ): Promise<Paginated<ResultSummary>> {
    req.auditPatientId = query.patientId;
    const { patientId, result } = await this.results.list(user.id, query);
    req.auditPatientId = patientId ?? query.patientId;
    return result;
  }

  @Audited({ action: 'result.history', resourceType: 'result', strict: true })
  @ApiOperation({
    summary: 'Laboratuvar parametresi için geçmiş değer serisini (grafik verisi) döner',
  })
  @Get('history')
  async history(
    @CurrentUser() user: AuthUser,
    @Query() query: MetricHistoryQueryDto,
    @Req() req: AuthedRequest,
  ): Promise<MetricHistoryResponse> {
    req.auditPatientId = query.patientId;
    const { patientId, history } = await this.results.getHistory(user.id, query);
    req.auditPatientId = patientId ?? query.patientId;
    return history;
  }

  @Audited({ action: 'result.read', resourceType: 'result', strict: true })
  @ApiOperation({ summary: 'Tekil sonuç detayını ve referans aralıklarını getirir' })
  @Get(':id')
  async getOne(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Query() query: PatientScopeQueryDto,
    @Req() req: AuthedRequest,
  ): Promise<ResultDetail> {
    req.auditPatientId = query.patientId;
    const { patientId, item } = await this.results.getOne(user.id, id, query.patientId);
    req.auditPatientId = patientId;
    return item;
  }

  @Audited({ action: 'result.document', resourceType: 'result', strict: true })
  @ApiOperation({ summary: 'Sonuca ait resmi PDF belgesini döner (Bearer korumalı)' })
  @Get(':id/document')
  async getDocument(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Query() query: PatientScopeQueryDto,
    @Req() req: AuthedRequest,
  ): Promise<ResultDocumentResponse> {
    req.auditPatientId = query.patientId;
    const { patientId, document } = await this.results.getDocument(user.id, id, query.patientId);
    req.auditPatientId = patientId;
    return document;
  }

  @Audited({ action: 'result.pacs_viewer', resourceType: 'result', strict: true })
  @ApiOperation({
    summary: 'Radyoloji sonucu için tek kullanımlık imzalı PACS web görüntüleyici bağlantısını döner',
  })
  @Get(':id/pacs-viewer')
  async getPacsViewer(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Query() query: PatientScopeQueryDto,
    @Req() req: AuthedRequest,
  ): Promise<PacsViewerResponse> {
    req.auditPatientId = query.patientId;
    const { patientId, viewer } = await this.results.getPacsViewer(user.id, id, query.patientId);
    req.auditPatientId = patientId;
    return viewer;
  }
}
