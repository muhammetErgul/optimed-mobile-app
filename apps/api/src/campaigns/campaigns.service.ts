import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  ERROR_CODES,
  appliedDiscountSchema,
  discountRuleConditionsSchema,
  resolveLocalizedField,
  type CalculateQuoteInput,
  type CampaignItem,
  type CreateCampaignInput,
  type ListCampaignsQuery,
  type Paginated,
  type PaginationQuery,
  type QuoteResponse,
  type SupportedLocale,
  type UpdateCampaignInput,
} from '@optimed/shared';
import { z } from 'zod';
import { PrismaService } from '../prisma/prisma.service';
import { derivePatientGroups, evaluateDiscounts, type EvaluatableRule } from './discount-engine';

const CAMPAIGN_INCLUDE = {
  hospital: true,
  discountRules: {
    where: { deletedAt: null },
    orderBy: { priority: 'desc' as const },
  },
} as const;

type CampaignWithRelations = Prisma.CampaignGetPayload<{ include: typeof CAMPAIGN_INCLUDE }>;

const storedAppliedDiscountsSchema = z.array(appliedDiscountSchema);

@Injectable()
export class CampaignsService {
  constructor(private readonly prisma: PrismaService) {}

  async listVisibleForUser(
    userId: string,
    query: ListCampaignsQuery,
    locale: SupportedLocale = 'tr',
  ): Promise<Paginated<CampaignItem>> {
    const now = new Date();
    const orgIds = await this.getVerifiedOrganizationIds(userId);

    const where: Prisma.CampaignWhereInput = {
      deletedAt: null,
      isActive: true,
      AND: [
        { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
        { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
        {
          OR: [
            { organizationId: null },
            ...(orgIds.length > 0 ? [{ organizationId: { in: orgIds } }] : []),
          ],
        },
        ...(query.hospitalId
          ? [{ OR: [{ hospitalId: null }, { hospitalId: query.hospitalId }] }]
          : []),
      ],
    };

    const [total, rows] = await Promise.all([
      this.prisma.campaign.count({ where }),
      this.prisma.campaign.findMany({
        where,
        include: CAMPAIGN_INCLUDE,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
    ]);

    return {
      items: rows.map((row) => this.toCampaignItem(row, locale)),
      page: query.page,
      pageSize: query.pageSize,
      total,
    };
  }

  async getVisibleById(
    userId: string,
    campaignId: string,
    locale: SupportedLocale = 'tr',
  ): Promise<CampaignItem> {
    const orgIds = await this.getVerifiedOrganizationIds(userId);
    const row = await this.prisma.campaign.findFirst({
      where: { id: campaignId, deletedAt: null, isActive: true },
      include: CAMPAIGN_INCLUDE,
    });
    if (!row || (row.organizationId && !orgIds.includes(row.organizationId))) {
      throw this.notFound();
    }
    return this.toCampaignItem(row, locale);
  }

  async calculateQuote(
    userId: string,
    input: CalculateQuoteInput,
    locale: SupportedLocale = 'tr',
  ): Promise<QuoteResponse> {
    const now = new Date();
    const [patient, memberships, previousOrders, campaigns, hospital] = await Promise.all([
      this.prisma.patient.findFirst({ where: { userId, deletedAt: null } }),
      this.prisma.organizationMember.findMany({
        where: { userId, status: 'verified', organization: { isActive: true, deletedAt: null } },
        include: { organization: true },
      }),
      this.prisma.order.findMany({
        where: { userId, status: 'paid' },
        select: { appliedDiscounts: true },
      }),
      this.prisma.campaign.findMany({
        where: { deletedAt: null, isActive: true },
        include: CAMPAIGN_INCLUDE,
      }),
      input.hospitalId
        ? this.prisma.hospital.findFirst({
            where: { id: input.hospitalId, deletedAt: null },
            select: { id: true, code: true },
          })
        : input.hospitalCode
          ? this.prisma.hospital.findFirst({
              where: { code: input.hospitalCode, deletedAt: null },
              select: { id: true, code: true },
            })
          : Promise.resolve(null),
    ]);

    const completedAppointmentsCount = patient
      ? await this.prisma.appointment.count({
          where: { patientId: patient.id, status: 'completed', deletedAt: null },
        })
      : 0;

    const ruleUsageByUser: Record<string, number> = {};
    for (const order of previousOrders) {
      const parsed = storedAppliedDiscountsSchema.safeParse(order.appliedDiscounts);
      if (!parsed.success) continue;
      for (const discount of parsed.data) {
        ruleUsageByUser[discount.ruleId] = (ruleUsageByUser[discount.ruleId] ?? 0) + 1;
      }
    }

    const patientGroups = derivePatientGroups({
      birthDate: patient?.birthDate ?? null,
      completedAppointmentsCount,
      previousOrdersCount: previousOrders.length,
      now,
    });

    const evaluatableRules: EvaluatableRule[] = [];
    for (const campaign of campaigns) {
      for (const rule of campaign.discountRules) {
        const parsedCond = discountRuleConditionsSchema.safeParse(rule.conditions ?? {});
        evaluatableRules.push({
          id: rule.id,
          campaignId: campaign.id,
          campaignTitle: resolveLocalizedField(
            campaign.translations,
            locale,
            'title',
            campaign.title,
          ),
          campaignIsActive: campaign.isActive,
          campaignHospitalId: campaign.hospitalId,
          campaignOrganizationId: campaign.organizationId,
          campaignStartsAt: campaign.startsAt,
          campaignEndsAt: campaign.endsAt,
          effectType: rule.effectType,
          effectValue: Number(rule.effectValue),
          priority: rule.priority,
          combinable: rule.combinable,
          usageLimit: rule.usageLimit,
          usedCount: rule.usedCount,
          conditions: parsedCond.success ? parsedCond.data : {},
        });
      }
    }

    return evaluateDiscounts(
      {
        hospitalId: hospital?.id ?? input.hospitalId ?? null,
        hospitalCode: hospital?.code ?? input.hospitalCode ?? null,
        channel: input.channel,
        items: input.items,
      },
      {
        now,
        patientGroups,
        organizationIds: memberships.map((m) => m.organizationId),
        organizationCodes: memberships.map((m) => m.organization.code),
        completedAppointmentsCount,
        previousOrdersCount: previousOrders.length,
        ruleUsageByUser,
      },
      evaluatableRules,
    );
  }

  // ---------- Admin operations ----------

  async listAdmin(query: PaginationQuery): Promise<Paginated<CampaignItem>> {
    const where = { deletedAt: null };
    const [total, rows] = await Promise.all([
      this.prisma.campaign.count({ where }),
      this.prisma.campaign.findMany({
        where,
        include: CAMPAIGN_INCLUDE,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
    ]);

    return {
      items: rows.map((row) => this.toCampaignItem(row)),
      page: query.page,
      pageSize: query.pageSize,
      total,
    };
  }

  async createAdmin(input: CreateCampaignInput): Promise<CampaignItem> {
    const existing = await this.prisma.campaign.findUnique({ where: { slug: input.slug } });
    if (existing) {
      throw new ConflictException({
        code: ERROR_CODES.CAMPAIGN_SLUG_TAKEN,
        message: 'Bu kampanya kısa adı (slug) zaten kullanılıyor.',
      });
    }

    const created = await this.prisma.campaign.create({
      data: {
        slug: input.slug,
        title: input.title,
        description: input.description ?? null,
        ...(input.translations !== undefined
          ? {
              translations:
                input.translations === null
                  ? Prisma.DbNull
                  : (input.translations as Prisma.InputJsonObject),
            }
          : {}),
        imageUrl: input.imageUrl ?? null,
        hospitalId: input.hospitalId ?? null,
        organizationId: input.organizationId ?? null,
        startsAt: input.startsAt ? new Date(input.startsAt) : null,
        endsAt: input.endsAt ? new Date(input.endsAt) : null,
        isActive: input.isActive,
        discountRules: {
          create: input.rules.map((rule) => ({
            effectType: rule.effectType,
            effectValue: rule.effectValue,
            priority: rule.priority,
            combinable: rule.combinable,
            usageLimit: rule.usageLimit ?? null,
            conditions: rule.conditions as Prisma.InputJsonObject,
          })),
        },
      },
      include: CAMPAIGN_INCLUDE,
    });

    return this.toCampaignItem(created);
  }

  async updateAdmin(campaignId: string, input: UpdateCampaignInput): Promise<CampaignItem> {
    const existing = await this.prisma.campaign.findFirst({
      where: { id: campaignId, deletedAt: null },
    });
    if (!existing) throw this.notFound();

    const updated = await this.prisma.$transaction(async (tx) => {
      if (input.rules) {
        await tx.discountRule.updateMany({
          where: { campaignId, deletedAt: null },
          data: { deletedAt: new Date() },
        });
      }

      return tx.campaign.update({
        where: { id: campaignId },
        data: {
          ...(input.title !== undefined ? { title: input.title } : {}),
          ...(input.description !== undefined ? { description: input.description } : {}),
          ...(input.translations !== undefined
            ? {
                translations:
                  input.translations === null
                    ? Prisma.DbNull
                    : (input.translations as Prisma.InputJsonObject),
              }
            : {}),
          ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
          ...(input.hospitalId !== undefined ? { hospitalId: input.hospitalId } : {}),
          ...(input.organizationId !== undefined ? { organizationId: input.organizationId } : {}),
          ...(input.startsAt !== undefined
            ? { startsAt: input.startsAt ? new Date(input.startsAt) : null }
            : {}),
          ...(input.endsAt !== undefined
            ? { endsAt: input.endsAt ? new Date(input.endsAt) : null }
            : {}),
          ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
          ...(input.rules
            ? {
                discountRules: {
                  create: input.rules.map((rule) => ({
                    effectType: rule.effectType,
                    effectValue: rule.effectValue,
                    priority: rule.priority,
                    combinable: rule.combinable,
                    usageLimit: rule.usageLimit ?? null,
                    conditions: rule.conditions as Prisma.InputJsonObject,
                  })),
                },
              }
            : {}),
        },
        include: CAMPAIGN_INCLUDE,
      });
    });

    return this.toCampaignItem(updated);
  }

  async removeAdmin(campaignId: string): Promise<void> {
    const existing = await this.prisma.campaign.findFirst({
      where: { id: campaignId, deletedAt: null },
    });
    if (!existing) throw this.notFound();
    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.discountRule.updateMany({
        where: { campaignId, deletedAt: null },
        data: { deletedAt: now },
      }),
      this.prisma.campaign.update({
        where: { id: campaignId },
        data: { isActive: false, deletedAt: now },
      }),
    ]);
  }

  private async getVerifiedOrganizationIds(userId: string): Promise<string[]> {
    const rows = await this.prisma.organizationMember.findMany({
      where: { userId, status: 'verified', organization: { isActive: true, deletedAt: null } },
      select: { organizationId: true },
    });
    return rows.map((r) => r.organizationId);
  }

  private toCampaignItem(
    row: CampaignWithRelations,
    locale: SupportedLocale = 'tr',
  ): CampaignItem {
    return {
      id: row.id,
      slug: row.slug,
      title: resolveLocalizedField(row.translations, locale, 'title', row.title),
      description:
        row.description !== null
          ? resolveLocalizedField(row.translations, locale, 'description', row.description)
          : null,
      imageUrl: row.imageUrl,
      hospitalId: row.hospitalId,
      hospitalName: row.hospital?.name ?? null,
      organizationId: row.organizationId,
      startsAt: row.startsAt ? row.startsAt.toISOString() : null,
      endsAt: row.endsAt ? row.endsAt.toISOString() : null,
      isActive: row.isActive,
      rules: row.discountRules.map((rule) => {
        const parsed = discountRuleConditionsSchema.safeParse(rule.conditions ?? {});
        return {
          id: rule.id,
          effectType: rule.effectType,
          effectValue: Number(rule.effectValue),
          priority: rule.priority,
          combinable: rule.combinable,
          usageLimit: rule.usageLimit,
          usedCount: rule.usedCount,
          conditions: parsed.success ? parsed.data : {},
        };
      }),
    };
  }

  private notFound(): NotFoundException {
    return new NotFoundException({
      code: ERROR_CODES.CAMPAIGN_NOT_FOUND,
      message: 'Kampanya bulunamadı.',
    });
  }
}
