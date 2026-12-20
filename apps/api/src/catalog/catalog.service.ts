import { Inject, Injectable } from '@nestjs/common';
import {
  localizeDepartmentName,
  localizeDoctorTitle,
  type DepartmentItem,
  type DepartmentsQuery,
  type DoctorItem,
  type DoctorsQuery,
  type HospitalItem,
  type Paginated,
  type PaginationQuery,
  type SupportedLocale,
} from '@optimed/shared';
import { HBYS_CLIENT, type HbysClient } from '../integrations/hbys/hbys.client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CatalogService {
  private syncInFlight: Promise<void> | null = null;

  constructor(
    private readonly prisma: PrismaService,
    @Inject(HBYS_CLIENT) private readonly hbys: HbysClient,
  ) {}

  async listHospitals(query: PaginationQuery): Promise<Paginated<HospitalItem>> {
    await this.ensureSynced();
    const where = { deletedAt: null };
    const [total, rows] = await Promise.all([
      this.prisma.hospital.count({ where }),
      this.prisma.hospital.findMany({
        where,
        orderBy: { name: 'asc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
    ]);
    return {
      items: rows.map((row) => ({
        id: row.id,
        code: row.code,
        name: row.name,
        city: row.city,
        district: row.district,
      })),
      page: query.page,
      pageSize: query.pageSize,
      total,
    };
  }

  async listDepartments(
    query: DepartmentsQuery,
    locale: SupportedLocale = 'tr',
  ): Promise<Paginated<DepartmentItem>> {
    await this.ensureSynced();
    const where = { hospitalId: query.hospitalId, deletedAt: null };
    const [total, rows] = await Promise.all([
      this.prisma.department.count({ where }),
      this.prisma.department.findMany({
        where,
        orderBy: { name: 'asc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
    ]);
    return {
      items: rows.map((row) => ({
        id: row.id,
        hospitalId: row.hospitalId,
        slug: row.slug,
        name: localizeDepartmentName(row.slug, row.name, locale),
      })),
      page: query.page,
      pageSize: query.pageSize,
      total,
    };
  }

  async listDoctors(
    query: DoctorsQuery,
    locale: SupportedLocale = 'tr',
  ): Promise<Paginated<DoctorItem>> {
    await this.ensureSynced();
    const where = {
      deletedAt: null,
      isActive: true,
      ...(query.hospitalId ? { hospitalId: query.hospitalId } : {}),
      ...(query.departmentId ? { departmentId: query.departmentId } : {}),
    };
    const [total, rows] = await Promise.all([
      this.prisma.doctor.count({ where }),
      this.prisma.doctor.findMany({
        where,
        orderBy: { fullName: 'asc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
    ]);
    return {
      items: rows.map((row) => ({
        id: row.id,
        hospitalId: row.hospitalId,
        departmentId: row.departmentId,
        fullName: row.fullName,
        title: localizeDoctorTitle(row.title, locale),
        bio: row.bio,
        photoUrl: row.photoUrl,
        profileUrl: row.profileUrl,
      })),
      page: query.page,
      pageSize: query.pageSize,
      total,
    };
  }

  /**
   * Ensures hospitals, departments and HBYS-linked doctors exist in PostgreSQL.
   * Single-flight to avoid duplicate upserts on concurrent startup requests.
   */
  async ensureSynced(): Promise<void> {
    const linkedDoctors = await this.prisma.doctor.count({
      where: { hbysDoctorId: { not: null }, deletedAt: null },
    });
    if (linkedDoctors > 0) return;

    this.syncInFlight ??= this.syncFromHbys().finally(() => {
      this.syncInFlight = null;
    });
    await this.syncInFlight;
  }

  private async syncFromHbys(): Promise<void> {
    const hbysHospitals = await this.hbys.listHospitals();
    for (const h of hbysHospitals) {
      const hospital = await this.prisma.hospital.upsert({
        where: { code: h.code },
        update: { name: h.name, city: h.city, district: h.district, deletedAt: null },
        create: { code: h.code, name: h.name, city: h.city, district: h.district },
      });

      const hbysDepartments = await this.hbys.listDepartments(h.code);
      const deptIdByHbysId = new Map<string, string>();
      for (const d of hbysDepartments) {
        const department = await this.prisma.department.upsert({
          where: { hospitalId_slug: { hospitalId: hospital.id, slug: d.slug } },
          update: { name: d.name, hbysDepartmentId: d.hbysDepartmentId, deletedAt: null },
          create: {
            hospitalId: hospital.id,
            slug: d.slug,
            name: d.name,
            hbysDepartmentId: d.hbysDepartmentId,
          },
        });
        deptIdByHbysId.set(d.hbysDepartmentId, department.id);
      }

      const hbysDoctors = await this.hbys.listDoctors({ hospitalCode: h.code });
      for (const doc of hbysDoctors) {
        const departmentId = deptIdByHbysId.get(doc.hbysDepartmentId);
        if (!departmentId) continue;
        const existing = await this.prisma.doctor.findFirst({
          where: { hbysDoctorId: doc.hbysDoctorId },
        });
        if (existing) {
          await this.prisma.doctor.update({
            where: { id: existing.id },
            data: {
              hospitalId: hospital.id,
              departmentId,
              fullName: doc.fullName,
              title: doc.title,
              bio: doc.bio,
              isActive: true,
              deletedAt: null,
            },
          });
        } else {
          await this.prisma.doctor.create({
            data: {
              hospitalId: hospital.id,
              departmentId,
              fullName: doc.fullName,
              title: doc.title,
              bio: doc.bio,
              hbysDoctorId: doc.hbysDoctorId,
              isActive: true,
            },
          });
        }
      }
    }
  }
}
