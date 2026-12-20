import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import {
  ERROR_CODES,
  labMetricSchema,
  type LabMetric,
  type ListResultsQuery,
  type MetricHistoryPoint,
  type MetricHistoryQuery,
  type MetricHistoryResponse,
  type PacsViewerResponse,
  type Paginated,
  type ResultDetail,
  type ResultDocumentResponse,
  type ResultSummary,
} from '@optimed/shared';
import { z } from 'zod';
import { CatalogService } from '../catalog/catalog.service';
import { HBYS_CLIENT, type HbysClient } from '../integrations/hbys/hbys.client';
import { PatientAccessService, type PatientWithUser } from '../patients/patient-access.service';
import { PrismaService } from '../prisma/prisma.service';

type ResultWithHospital = Prisma.ResultGetPayload<{ include: { hospital: true } }>;

export const storedResultValuesSchema = z.object({
  reportText: z.string().nullable().default(null),
  estimatedReadyAt: z.string().datetime().nullable().default(null),
  metrics: z.array(labMetricSchema).default([]),
});

@Injectable()
export class ResultsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly catalog: CatalogService,
    private readonly access: PatientAccessService,
    @Inject(HBYS_CLIENT) private readonly hbys: HbysClient,
  ) {}

  async list(
    actorUserId: string,
    query: ListResultsQuery,
  ): Promise<{ patientId?: string; result: Paginated<ResultSummary> }> {
    const target = await this.access.resolveTargetPatient(actorUserId, query.patientId, 'results');
    if (!target) {
      return {
        result: { items: [], page: query.page, pageSize: query.pageSize, total: 0 },
      };
    }

    await this.syncFromHbys(target);

    const where: Prisma.ResultWhereInput = {
      patientId: target.id,
      deletedAt: null,
      ...(query.type ? { type: query.type } : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.result.count({ where }),
      this.prisma.result.findMany({
        where,
        include: { hospital: true },
        orderBy: [{ performedAt: 'desc' }, { createdAt: 'desc' }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
    ]);

    return {
      patientId: target.id,
      result: {
        items: rows.map((row) => this.toSummary(row)),
        page: query.page,
        pageSize: query.pageSize,
        total,
      },
    };
  }

  async getHistory(
    actorUserId: string,
    query: MetricHistoryQuery,
  ): Promise<{ patientId?: string; history: MetricHistoryResponse }> {
    const target = await this.access.resolveTargetPatient(actorUserId, query.patientId, 'results');
    const normalizedCode = query.metricCode.trim().toUpperCase();

    if (!target) {
      return {
        history: {
          metricCode: normalizedCode,
          metricName: normalizedCode,
          unit: '',
          refMin: null,
          refMax: null,
          points: [],
        },
      };
    }

    await this.syncFromHbys(target);

    const rows = await this.prisma.result.findMany({
      where: { patientId: target.id, type: 'laboratory', deletedAt: null },
      orderBy: { performedAt: 'asc' },
    });

    const points: MetricHistoryPoint[] = [];
    let meta: Pick<LabMetric, 'name' | 'unit' | 'refMin' | 'refMax'> | null = null;

    for (const row of rows) {
      if (!row.performedAt) continue;
      const parsed = storedResultValuesSchema.safeParse(row.values ?? {});
      if (!parsed.success) continue;
      const metric = parsed.data.metrics.find((m) => m.code.toUpperCase() === normalizedCode);
      if (!metric) continue;
      meta = {
        name: metric.name,
        unit: metric.unit,
        refMin: metric.refMin,
        refMax: metric.refMax,
      };
      points.push({
        resultId: row.id,
        performedAt: row.performedAt.toISOString(),
        value: metric.value,
        flag: metric.flag,
      });
    }

    return {
      patientId: target.id,
      history: {
        metricCode: normalizedCode,
        metricName: meta?.name ?? normalizedCode,
        unit: meta?.unit ?? '',
        refMin: meta?.refMin ?? null,
        refMax: meta?.refMax ?? null,
        points,
      },
    };
  }

  async getOne(
    actorUserId: string,
    resultId: string,
    requestedPatientId?: string,
  ): Promise<{ patientId: string; item: ResultDetail }> {
    if (requestedPatientId) {
      await this.access.resolveTargetPatient(actorUserId, requestedPatientId, 'results');
    }

    const row = await this.prisma.result.findFirst({
      where: {
        id: resultId,
        deletedAt: null,
        ...(requestedPatientId ? { patientId: requestedPatientId } : {}),
      },
      include: { hospital: true },
    });
    if (!row) {
      throw this.notFound();
    }

    const target = await this.access.verifyRecordOwnerAccess(
      actorUserId,
      row.patientId,
      'results',
      () => this.notFound(),
    );

    const parsed = storedResultValuesSchema.safeParse(row.values ?? {});
    const metrics = parsed.success ? parsed.data.metrics : [];
    const reportText = parsed.success ? parsed.data.reportText : null;

    return {
      patientId: target.id,
      item: {
        ...this.toSummary(row),
        reportText,
        metrics,
      },
    };
  }

  async getDocument(
    actorUserId: string,
    resultId: string,
    requestedPatientId?: string,
  ): Promise<{ patientId: string; document: ResultDocumentResponse }> {
    if (requestedPatientId) {
      await this.access.resolveTargetPatient(actorUserId, requestedPatientId, 'results');
    }

    const row = await this.prisma.result.findFirst({
      where: {
        id: resultId,
        deletedAt: null,
        ...(requestedPatientId ? { patientId: requestedPatientId } : {}),
      },
    });
    if (!row) {
      throw this.notFound();
    }

    const target = await this.access.verifyRecordOwnerAccess(
      actorUserId,
      row.patientId,
      'results',
      () => this.notFound(),
    );

    if (!row.documentRef) {
      throw new NotFoundException({
        code: ERROR_CODES.RESULT_DOCUMENT_NOT_FOUND,
        message: 'Bu sonuca ait PDF belgesi bulunmuyor.',
      });
    }

    const hbysPatientId = await this.access.ensureHbysPatientId(target);
    const pdf = await this.hbys.getResultDocument(hbysPatientId, row.documentRef);
    if (!pdf) {
      throw new NotFoundException({
        code: ERROR_CODES.RESULT_DOCUMENT_NOT_FOUND,
        message: 'Bu sonuca ait PDF belgesi bulunamadı.',
      });
    }

    return {
      patientId: target.id,
      document: {
        resultId: row.id,
        filename: pdf.filename,
        mimeType: 'application/pdf',
        contentBase64: pdf.pdfBytes.toString('base64'),
      },
    };
  }

  async getPacsViewer(
    actorUserId: string,
    resultId: string,
    requestedPatientId?: string,
  ): Promise<{ patientId: string; viewer: PacsViewerResponse }> {
    if (requestedPatientId) {
      await this.access.resolveTargetPatient(actorUserId, requestedPatientId, 'results');
    }

    const row = await this.prisma.result.findFirst({
      where: {
        id: resultId,
        deletedAt: null,
        ...(requestedPatientId ? { patientId: requestedPatientId } : {}),
      },
    });
    if (!row) {
      throw this.notFound();
    }

    const target = await this.access.verifyRecordOwnerAccess(
      actorUserId,
      row.patientId,
      'results',
      () => this.notFound(),
    );

    if (row.type !== 'radiology' || !row.hbysResultId) {
      throw new NotFoundException({
        code: ERROR_CODES.RESULT_DOCUMENT_NOT_FOUND,
        message: 'Bu sonuca ait PACS görüntüsü bulunmuyor.',
      });
    }

    const hbysPatientId = await this.access.ensureHbysPatientId(target);
    const link = await this.hbys.getPacsViewerUrl(hbysPatientId, row.hbysResultId);
    if (!link) {
      throw new NotFoundException({
        code: ERROR_CODES.RESULT_DOCUMENT_NOT_FOUND,
        message: 'Bu sonuca ait PACS görüntüleme bağlantısı bulunamadı.',
      });
    }

    return {
      patientId: target.id,
      viewer: {
        resultId: row.id,
        viewerUrl: link.viewerUrl,
        expiresAt: link.expiresAt,
        studyInstanceUid: link.studyInstanceUid,
        modality: link.modality,
        isMock: link.isMock,
      },
    };
  }

  private async syncFromHbys(patient: PatientWithUser): Promise<void> {
    await this.catalog.ensureSynced();
    const hbysPatientId = await this.access.ensureHbysPatientId(patient);
    const [hbysResults, hospitals, existingRows] = await Promise.all([
      this.hbys.listResults(hbysPatientId),
      this.prisma.hospital.findMany({ where: { deletedAt: null } }),
      this.prisma.result.findMany({
        where: { patientId: patient.id, deletedAt: null },
        select: { id: true, hbysResultId: true, publishedAt: true },
      }),
    ]);
    const hospitalIdByCode = new Map(hospitals.map((h) => [h.code, h.id]));
    const existingByHbysId = new Map(
      existingRows
        .filter((row): row is typeof row & { hbysResultId: string } => Boolean(row.hbysResultId))
        .map((row) => [row.hbysResultId, row]),
    );

    for (const item of hbysResults) {
      const hospitalId = hospitalIdByCode.get(item.hospitalCode) ?? null;
      const publishedAt = item.publishedAt ? new Date(item.publishedAt) : null;
      const valuesPayload: Prisma.InputJsonObject = {
        reportText: item.reportText,
        estimatedReadyAt: item.estimatedReadyAt ?? null,
        metrics: item.metrics as unknown as Prisma.InputJsonArray,
      };
      const previous = existingByHbysId.get(item.hbysResultId);
      const becamePublished = Boolean(publishedAt) && (!previous || previous.publishedAt === null);

      const saved = await this.prisma.result.upsert({
        where: { hbysResultId: item.hbysResultId },
        update: {
          hospitalId,
          type: item.type,
          title: item.title,
          performedAt: new Date(item.performedAt),
          publishedAt,
          documentRef: item.hasDocument ? item.hbysResultId : null,
          values: valuesPayload,
          deletedAt: null,
        },
        create: {
          patientId: patient.id,
          hospitalId,
          type: item.type,
          title: item.title,
          performedAt: new Date(item.performedAt),
          publishedAt,
          hbysResultId: item.hbysResultId,
          documentRef: item.hasDocument ? item.hbysResultId : null,
          values: valuesPayload,
        },
      });

      // KVKK-safe notification: never embeds clinical values, abnormal flags, or diagnosis text.
      if (becamePublished && patient.userId) {
        await this.prisma.notification.create({
          data: {
            userId: patient.userId,
            channel: 'in_app',
            type: 'result_ready',
            title: 'Tetkik sonucunuz hazır',
            body: 'Yeni yayınlanan tetkik sonucunuzu Optimed Sağlık uygulamasından güvenle görüntüleyebilirsiniz.',
            data: { resultId: saved.id, resultType: item.type },
            sentAt: new Date(),
          },
        });
      }
    }
  }

  private toSummary(row: ResultWithHospital): ResultSummary {
    const parsed = storedResultValuesSchema.safeParse(row.values ?? {});
    const metrics = parsed.success ? parsed.data.metrics : [];
    const estimatedReadyAt = parsed.success ? parsed.data.estimatedReadyAt : null;
    const hasAbnormal = metrics.some((m) => m.flag !== 'normal');
    const isReady = row.publishedAt !== null;
    return {
      id: row.id,
      patientId: row.patientId,
      type: row.type,
      status: isReady ? 'ready' : 'pending',
      title: row.title,
      hospitalName: row.hospital?.name ?? null,
      performedAt: row.performedAt ? row.performedAt.toISOString() : null,
      publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
      estimatedReadyAt: isReady ? null : estimatedReadyAt,
      hasAbnormal,
      hasDocument: Boolean(row.documentRef),
    };
  }

  private notFound(): NotFoundException {
    return new NotFoundException({
      code: ERROR_CODES.RESULT_NOT_FOUND,
      message: 'Sonuç kaydı bulunamadı.',
    });
  }
}
