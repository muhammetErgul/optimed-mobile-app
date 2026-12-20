import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  departmentsQuerySchema,
  doctorsQuerySchema,
  paginationQuerySchema,
  type DepartmentItem,
  type DepartmentsQuery,
  type DoctorItem,
  type DoctorsQuery,
  type HospitalItem,
  type Paginated,
  type PaginationQuery,
  type SupportedLocale,
} from '@optimed/shared';
import { RequestLocale } from '../common/request-locale.decorator';
import { Public } from '../common/request.types';
import { CatalogService } from './catalog.service';

export class PaginationQueryDto implements PaginationQuery {
  static readonly schema = paginationQuerySchema;
  page!: number;
  pageSize!: number;
}

export class DepartmentsQueryDto implements DepartmentsQuery {
  static readonly schema = departmentsQuerySchema;
  hospitalId!: string;
  page!: number;
  pageSize!: number;
}

export class DoctorsQueryDto implements DoctorsQuery {
  static readonly schema = doctorsQuerySchema;
  hospitalId?: string;
  departmentId?: string;
  page!: number;
  pageSize!: number;
}

@ApiTags('catalog')
@Controller({ version: '1' })
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Public()
  @ApiOperation({ summary: 'Aktif hastaneleri sayfalı listeler' })
  @Get('hospitals')
  listHospitals(@Query() query: PaginationQueryDto): Promise<Paginated<HospitalItem>> {
    return this.catalog.listHospitals(query);
  }

  @Public()
  @ApiOperation({ summary: 'Seçilen hastanenin tıbbi bölümlerini sayfalı listeler' })
  @Get('departments')
  listDepartments(
    @Query() query: DepartmentsQueryDto,
    @RequestLocale() locale: SupportedLocale,
  ): Promise<Paginated<DepartmentItem>> {
    return this.catalog.listDepartments(query, locale);
  }

  @Public()
  @ApiOperation({ summary: 'Hastane ve/veya bölüme göre aktif hekimleri sayfalı listeler' })
  @Get('doctors')
  listDoctors(
    @Query() query: DoctorsQueryDto,
    @RequestLocale() locale: SupportedLocale,
  ): Promise<Paginated<DoctorItem>> {
    return this.catalog.listDoctors(query, locale);
  }
}
