import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import {
  ERROR_CODES,
  localizeDepartmentName,
  medicationItemSchema,
  type ListPrescriptionsQuery,
  type Paginated,
  type PrescriptionDetail,
  type PrescriptionSummary,
  type SupportedLocale,
} from '@optimed/shared';
import { z } from 'zod';
import { CatalogService } from '../catalog/catalog.service';
import { HBYS_CLIENT, type HbysClient } from '../integrations/hbys/hbys.client';
import { PatientAccessService, type PatientWithUser } from '../patients/patient-access.service';
import { PrismaService } from '../prisma/prisma.service';

const storedPrescriptionPayloadSchema = z.object({
  doctorName: z.string().nullable().default(null),
  departmentName: z.string().nullable().default(null),
  notes: z.string().nullable().default(null),
  medications: z.array(medicationItemSchema).default([]),
});

const PRESCRIPTION_INCLUDE = {
  doctor: { include: { department: true } },
} as const;

type PrescriptionWithDept = Prisma.PrescriptionGetPayload<{
  include: typeof PRESCRIPTION_INCLUDE;
}>;

@Injectable()
export class PrescriptionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly catalog: CatalogService,
    private readonly access: PatientAccessService,
    @Inject(HBYS_CLIENT) private readonly hbys: HbysClient,
  ) {}

  async list(
    actorUserId: string,
    query: ListPrescriptionsQuery,
    locale: SupportedLocale = 'tr',
  ): Promise<{ patientId?: string; result: Paginated<PrescriptionSummary> }> {
    const target = await this.access.resolveTargetPatient(
      actorUserId,
      query.patientId,
      'prescriptions',
    );
    if (!target) {
      return {
        result: { items: [], page: query.page, pageSize: query.pageSize, total: 0 },
      };
    }

    await this.syncFromHbys(target);

    const where: Prisma.PrescriptionWhereInput = {
      patientId: target.id,
      deletedAt: null,
    };

    const [total, rows] = await Promise.all([
      this.prisma.prescription.count({ where }),
      this.prisma.prescription.findMany({
        where,
        include: PRESCRIPTION_INCLUDE,
        orderBy: { issuedAt: 'desc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
    ]);

    return {
      patientId: target.id,
      result: {
        items: rows.map((row) => this.toSummary(row, locale)),
        page: query.page,
        pageSize: query.pageSize,
        total,
      },
    };
  }

  async getOne(
    actorUserId: string,
    prescriptionId: string,
    requestedPatientId?: string,
    locale: SupportedLocale = 'tr',
  ): Promise<{ patientId: string; item: PrescriptionDetail }> {
    if (requestedPatientId) {
      await this.access.resolveTargetPatient(actorUserId, requestedPatientId, 'prescriptions');
    }

    const row = await this.prisma.prescription.findFirst({
      where: {
        id: prescriptionId,
        deletedAt: null,
        ...(requestedPatientId ? { patientId: requestedPatientId } : {}),
      },
      include: PRESCRIPTION_INCLUDE,
    });
    if (!row) {
      throw this.notFound();
    }

    const target = await this.access.verifyRecordOwnerAccess(
      actorUserId,
      row.patientId,
      'prescriptions',
      () => this.notFound(),
    );

    const parsed = storedPrescriptionPayloadSchema.safeParse(row.items);
    const medications = parsed.success ? parsed.data.medications : [];
    const notes = parsed.success ? parsed.data.notes : null;

    return {
      patientId: target.id,
      item: {
        ...this.toSummary(row, locale),
        notes,
        medications,
      },
    };
  }

  private async syncFromHbys(patient: PatientWithUser): Promise<void> {
    await this.catalog.ensureSynced();
    const hbysPatientId = await this.access.ensureHbysPatientId(patient);
    const hbysPrescriptions = await this.hbys.listPrescriptions(hbysPatientId);

    for (const item of hbysPrescriptions) {
      const doctor = await this.prisma.doctor.findFirst({
        where: { hbysDoctorId: item.hbysDoctorId, deletedAt: null },
        select: { id: true },
      });

      const payload: Prisma.InputJsonObject = {
        doctorName: item.doctorName,
        departmentName: item.departmentName,
        notes: item.notes,
        medications: item.medications as unknown as Prisma.InputJsonArray,
      };

      await this.prisma.prescription.upsert({
        where: { hbysPrescriptionId: item.hbysPrescriptionId },
        update: {
          doctorId: doctor?.id ?? null,
          issuedAt: new Date(item.issuedAt),
          items: payload,
          deletedAt: null,
        },
        create: {
          patientId: patient.id,
          doctorId: doctor?.id ?? null,
          issuedAt: new Date(item.issuedAt),
          items: payload,
          hbysPrescriptionId: item.hbysPrescriptionId,
        },
      });
    }
  }

  private toSummary(
    row: PrescriptionWithDept,
    locale: SupportedLocale = 'tr',
  ): PrescriptionSummary {
    const parsed = storedPrescriptionPayloadSchema.safeParse(row.items);
    const rawDept = parsed.success ? parsed.data.departmentName : null;
    const deptSlug = row.doctor?.department?.slug;
    const localizedDept =
      deptSlug && rawDept ? localizeDepartmentName(deptSlug, rawDept, locale) : rawDept;

    return {
      id: row.id,
      patientId: row.patientId,
      issuedAt: row.issuedAt.toISOString(),
      doctorName: parsed.success ? parsed.data.doctorName : null,
      departmentName: localizedDept,
      medicationCount: parsed.success ? parsed.data.medications.length : 0,
    };
  }

  private notFound(): NotFoundException {
    return new NotFoundException({
      code: ERROR_CODES.PRESCRIPTION_NOT_FOUND,
      message: 'Reçete kaydı bulunamadı.',
    });
  }
}
