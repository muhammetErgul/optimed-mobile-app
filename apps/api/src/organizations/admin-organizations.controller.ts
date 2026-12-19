import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  createOrganizationSchema,
  importOrganizationCsvSchema,
  listAdminOrganizationsQuerySchema,
  organizationReportQuerySchema,
  type CreateOrganizationInput,
  type ImportOrganizationCsvInput,
  type ImportOrganizationCsvResponse,
  type ListAdminOrganizationsQuery,
  type OrganizationAggregateReport,
  type OrganizationItem,
  type OrganizationReportQuery,
  type Paginated,
} from '@optimed/shared';
import { Roles } from '../auth/roles.guard';
import { CurrentUser } from '../common/current-user.decorator';
import { Audited, type AuthUser } from '../common/request.types';
import { OrganizationsService } from './organizations.service';

export class AdminOrganizationsPageDto implements ListAdminOrganizationsQuery {
  static readonly schema = listAdminOrganizationsQuerySchema;
  page!: number;
  pageSize!: number;
}

export class CreateOrganizationDto implements CreateOrganizationInput {
  static readonly schema = createOrganizationSchema;
  code!: string;
  name!: string;
  isActive?: boolean;
  defaultDiscountPercent?: number;
}

export class ImportOrganizationCsvDto implements ImportOrganizationCsvInput {
  static readonly schema = importOrganizationCsvSchema;
  csvText!: string;
}

export class OrganizationReportQueryDto implements OrganizationReportQuery {
  static readonly schema = organizationReportQuerySchema;
  from?: string;
  to?: string;
}

@ApiTags('admin/organizations')
@ApiBearerAuth()
@Controller({ path: 'admin/organizations', version: '1' })
export class AdminOrganizationsController {
  constructor(private readonly organizations: OrganizationsService) {}

  @Roles('admin')
  @ApiOperation({ summary: 'Anlaşmalı kurumları sayfalı listeler (Admin)' })
  @Get()
  list(@Query() query: AdminOrganizationsPageDto): Promise<Paginated<OrganizationItem>> {
    return this.organizations.listAdmin(query);
  }

  @Roles('admin')
  @Audited({ action: 'admin.organization.create', resourceType: 'organization' })
  @ApiOperation({
    summary: 'Yeni anlaşmalı kurum (ve isteğe bağlı kurum indirimi) oluşturur (Admin)',
  })
  @Post()
  create(@Body() body: CreateOrganizationDto): Promise<OrganizationItem> {
    return this.organizations.createAdmin(body);
  }

  @Roles('admin')
  @Audited({ action: 'admin.organization.import_csv', resourceType: 'organization_member' })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Çalışan referans listesini (CSV) hashleyerek içe aktarır ve tek kullanımlık doğrulama kodları üretir',
  })
  @Post(':id/members/import-csv')
  importCsv(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: ImportOrganizationCsvDto,
  ): Promise<ImportOrganizationCsvResponse> {
    return this.organizations.importMembersCsv(id, body);
  }

  @Roles('admin', 'organization_admin')
  @Audited({ action: 'admin.organization.report', resourceType: 'organization' })
  @ApiOperation({
    summary:
      'KVKK veri minimizasyonlu, yalnızca toplu kullanım ve indirim istatistiklerini içeren kurum raporunu döner',
  })
  @Get(':id/reports')
  getReport(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Query() query: OrganizationReportQueryDto,
  ): Promise<OrganizationAggregateReport> {
    return this.organizations.getAggregateReport(user, id, query);
  }
}
