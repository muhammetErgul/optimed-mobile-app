import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Prisma } from '@prisma/client';
import {
  ERROR_CODES,
  appliedDiscountSchema,
  createOrganizationSchema,
  discountRuleConditionsSchema,
  verifyOrganizationMemberSchema,
  type CampaignItem,
  type CreateOrganizationInput,
  type ImportOrganizationCsvInput,
  type ImportOrganizationCsvResponse,
  type IssuedEmployeeCode,
  type OrganizationAggregateReport,
  type OrganizationItem,
  type OrganizationReportQuery,
  type Paginated,
  type PaginationQuery,
  type VerifiedOrganizationMembership,
  type VerifyOrganizationMemberInput,
} from '@optimed/shared';
import { z } from 'zod';
import { safeEqualHex } from '../common/crypto.util';
import type { AuthUser } from '../common/request.types';
import type { Env } from '../config/env';
import { PrismaService } from '../prisma/prisma.service';
import {
  generateOneTimeVerificationCode,
  hashEmployeeRef,
  hashVerificationCode,
  parseEmployeeRefCsv,
} from './csv-parser';

const CAMPAIGN_INCLUDE = {
  hospital: true,
  discountRules: {
    where: { deletedAt: null },
    orderBy: { priority: 'desc' as const },
  },
} as const;

type CampaignWithRelations = Prisma.CampaignGetPayload<{ include: typeof CAMPAIGN_INCLUDE }>;

const storedDiscountsArraySchema = z.array(appliedDiscountSchema);

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

@Injectable()
export class OrganizationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  async listMine(userId: string): Promise<VerifiedOrganizationMembership[]> {
    const now = new Date();
    const memberships = await this.prisma.organizationMember.findMany({
      where: {
        userId,
        status: 'verified',
        organization: { isActive: true, deletedAt: null },
      },
      include: {
        organization: {
          include: {
            campaigns: {
              where: {
                deletedAt: null,
                isActive: true,
                AND: [
                  { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
                  { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
                ],
              },
              include: CAMPAIGN_INCLUDE,
              orderBy: { createdAt: 'desc' },
            },
          },
        },
      },
      orderBy: { verifiedAt: 'desc' },
    });

    return memberships.map((m) => ({
      membershipId: m.id,
      verifiedAt: (m.verifiedAt ?? m.updatedAt).toISOString(),
      organization: {
        id: m.organization.id,
        code: m.organization.code,
        name: m.organization.name,
      },
      campaigns: m.organization.campaigns.map((c) => this.toCampaignItem(c)),
    }));
  }

  async verifyMembership(
    userId: string,
    rawInput: VerifyOrganizationMemberInput,
  ): Promise<VerifiedOrganizationMembership> {
    const input = verifyOrganizationMemberSchema.parse(rawInput);
    const secret = this.secret();

    const organization = await this.prisma.organization.findFirst({
      where: { code: input.organizationCode, isActive: true, deletedAt: null },
    });
    if (!organization) {
      throw this.invalidVerification();
    }

    const employeeRefHash = hashEmployeeRef(secret, organization.id, input.employeeRef);
    const member = await this.prisma.organizationMember.findUnique({
      where: {
        organizationId_employeeRefHash: {
          organizationId: organization.id,
          employeeRefHash,
        },
      },
    });

    if (!member || member.status === 'revoked') {
      throw this.invalidVerification();
    }

    if (member.status === 'verified') {
      if (member.userId === userId) {
        throw new ConflictException({
          code: ERROR_CODES.ORG_MEMBER_ALREADY_VERIFIED,
          message: 'Bu kurum üyeliğiniz zaten doğrulanmış.',
        });
      }
      throw this.invalidVerification();
    }

    if (!member.verificationCodeHash) {
      throw this.invalidVerification();
    }

    const expectedHash = hashVerificationCode(secret, organization.id, input.verificationCode);
    if (!safeEqualHex(member.verificationCodeHash, expectedHash)) {
      throw this.invalidVerification();
    }

    const now = new Date();
    const claimed = await this.prisma.organizationMember.updateMany({
      where: {
        id: member.id,
        status: 'pending',
        verificationCodeHash: member.verificationCodeHash,
      },
      data: {
        userId,
        status: 'verified',
        verifiedAt: now,
        verificationCodeHash: null, // single-use: immediately wiped on verification
      },
    });

    if (claimed.count !== 1) {
      throw this.invalidVerification();
    }

    const allMine = await this.listMine(userId);
    const matched = allMine.find((item) => item.membershipId === member.id);
    if (!matched) {
      throw this.invalidVerification();
    }
    return matched;
  }

  // ---------- Admin endpoints ----------

  async listAdmin(query: PaginationQuery): Promise<Paginated<OrganizationItem>> {
    const where = { deletedAt: null };
    const [total, rows] = await Promise.all([
      this.prisma.organization.count({ where }),
      this.prisma.organization.findMany({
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
        isActive: row.isActive,
      })),
      page: query.page,
      pageSize: query.pageSize,
      total,
    };
  }

  async createAdmin(rawInput: CreateOrganizationInput): Promise<OrganizationItem> {
    const input = createOrganizationSchema.parse(rawInput);
    const existing = await this.prisma.organization.findUnique({ where: { code: input.code } });
    if (existing) {
      throw new ConflictException({
        code: ERROR_CODES.ORGANIZATION_CODE_TAKEN,
        message: 'Bu kurum kodu zaten kayıtlı.',
      });
    }

    const created = await this.prisma.$transaction(async (tx) => {
      const org = await tx.organization.create({
        data: {
          code: input.code,
          name: input.name,
          isActive: input.isActive,
        },
      });

      if (input.defaultDiscountPercent !== undefined) {
        const baseSlug = `kurum-${org.code.toLowerCase().replace(/[^a-z0-9-]/g, '-')}`;
        await tx.campaign.create({
          data: {
            slug: baseSlug,
            title: `${org.name} Çalışan İndirimi`,
            description: `${org.name} anlaşmalı kurum çalışanlarına özel %${input.defaultDiscountPercent} indirim.`,
            organizationId: org.id,
            isActive: true,
            discountRules: {
              create: {
                effectType: 'percent',
                effectValue: input.defaultDiscountPercent,
                priority: 20,
                combinable: false,
                conditions: {},
              },
            },
          },
        });
      }

      return org;
    });

    return {
      id: created.id,
      code: created.code,
      name: created.name,
      isActive: created.isActive,
    };
  }

  async importMembersCsv(
    organizationId: string,
    input: ImportOrganizationCsvInput,
  ): Promise<ImportOrganizationCsvResponse> {
    const org = await this.prisma.organization.findFirst({
      where: { id: organizationId, deletedAt: null },
    });
    if (!org) throw this.notFound();

    const refs = parseEmployeeRefCsv(input.csvText);
    if (refs.length === 0) {
      throw new BadRequestException({
        code: ERROR_CODES.CSV_EMPTY_OR_INVALID,
        message: 'CSV içinde geçerli çalışan referansı bulunamadı.',
      });
    }

    const secret = this.secret();
    const issuedCodes: IssuedEmployeeCode[] = [];
    let skippedVerifiedCount = 0;

    for (const employeeRef of refs) {
      const employeeRefHash = hashEmployeeRef(secret, org.id, employeeRef);
      const existing = await this.prisma.organizationMember.findUnique({
        where: {
          organizationId_employeeRefHash: {
            organizationId: org.id,
            employeeRefHash,
          },
        },
      });

      if (existing?.status === 'verified') {
        skippedVerifiedCount += 1;
        continue;
      }

      const verificationCode = generateOneTimeVerificationCode();
      const verificationCodeHash = hashVerificationCode(secret, org.id, verificationCode);

      await this.prisma.organizationMember.upsert({
        where: {
          organizationId_employeeRefHash: {
            organizationId: org.id,
            employeeRefHash,
          },
        },
        update: {
          verificationCodeHash,
          status: 'pending',
        },
        create: {
          organizationId: org.id,
          employeeRefHash,
          verificationCodeHash,
          status: 'pending',
        },
      });

      issuedCodes.push({ employeeRef, verificationCode });
    }

    return {
      organizationId: org.id,
      importedCount: issuedCodes.length,
      skippedVerifiedCount,
      issuedCodes,
    };
  }

  /**
   * Returns strictly aggregate membership & financial discount statistics for an organization.
   * KVKK data minimization: zero individual user/patient IDs, names, phones, or medical departments.
   */
  async getAggregateReport(
    actor: AuthUser,
    organizationId: string,
    query: OrganizationReportQuery,
  ): Promise<OrganizationAggregateReport> {
    const org = await this.prisma.organization.findFirst({
      where: { id: organizationId, deletedAt: null },
    });
    if (!org) throw this.notFound();

    if (actor.role === 'organization_admin') {
      const member = await this.prisma.organizationMember.findFirst({
        where: { organizationId: org.id, userId: actor.id, status: 'verified' },
        select: { id: true },
      });
      if (!member) {
        throw new ForbiddenException({
          code: ERROR_CODES.FORBIDDEN,
          message: 'Yalnızca yetkili olduğunuz kurumun raporuna erişebilirsiniz.',
        });
      }
    }

    const fromDate = query.from ? new Date(query.from) : null;
    const toDate = query.to ? new Date(query.to) : null;

    const [memberGroups, paidOrders] = await Promise.all([
      this.prisma.organizationMember.groupBy({
        by: ['status'],
        where: { organizationId: org.id },
        _count: { _all: true },
      }),
      this.prisma.order.findMany({
        where: {
          organizationId: org.id,
          status: 'paid',
          ...(fromDate || toDate
            ? {
                createdAt: {
                  ...(fromDate ? { gte: fromDate } : {}),
                  ...(toDate ? { lte: toDate } : {}),
                },
              }
            : {}),
        },
        select: {
          userId: true,
          subtotal: true,
          discountTotal: true,
          total: true,
          appliedDiscounts: true,
        },
      }),
    ]);

    const statusCount = new Map<string, number>();
    let totalImported = 0;
    for (const row of memberGroups) {
      statusCount.set(row.status, row._count._all);
      totalImported += row._count._all;
    }

    const uniqueUsers = new Set<string>();
    let grossSubtotal = 0;
    let totalDiscountAmount = 0;
    let netPaidTotal = 0;
    const campaignTotals = new Map<
      string,
      {
        campaignId: string;
        campaignTitle: string;
        appliedCount: number;
        totalDiscountAmount: number;
      }
    >();

    for (const order of paidOrders) {
      uniqueUsers.add(order.userId);
      grossSubtotal += Number(order.subtotal);
      totalDiscountAmount += Number(order.discountTotal);
      netPaidTotal += Number(order.total);

      const parsedDiscounts = storedDiscountsArraySchema.safeParse(order.appliedDiscounts);
      if (!parsedDiscounts.success) continue;
      for (const d of parsedDiscounts.data) {
        const entry = campaignTotals.get(d.campaignId) ?? {
          campaignId: d.campaignId,
          campaignTitle: d.campaignTitle,
          appliedCount: 0,
          totalDiscountAmount: 0,
        };
        entry.appliedCount += 1;
        entry.totalDiscountAmount = roundMoney(entry.totalDiscountAmount + d.amount);
        campaignTotals.set(d.campaignId, entry);
      }
    }

    return {
      organization: { id: org.id, code: org.code, name: org.name },
      period: {
        from: fromDate ? fromDate.toISOString() : null,
        to: toDate ? toDate.toISOString() : null,
      },
      members: {
        totalImported,
        verifiedCount: statusCount.get('verified') ?? 0,
        pendingCount: statusCount.get('pending') ?? 0,
        revokedCount: statusCount.get('revoked') ?? 0,
      },
      usage: {
        currency: 'TRY',
        paidOrdersCount: paidOrders.length,
        uniqueBeneficiariesCount: uniqueUsers.size,
        grossSubtotal: roundMoney(grossSubtotal),
        totalDiscountAmount: roundMoney(totalDiscountAmount),
        netPaidTotal: roundMoney(netPaidTotal),
      },
      byCampaign: [...campaignTotals.values()].sort(
        (a, b) => b.totalDiscountAmount - a.totalDiscountAmount,
      ),
    };
  }

  private toCampaignItem(row: CampaignWithRelations): CampaignItem {
    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      description: row.description,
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

  private secret(): string {
    return this.config.get('JWT_SECRET', { infer: true });
  }

  private notFound(): NotFoundException {
    return new NotFoundException({
      code: ERROR_CODES.ORGANIZATION_NOT_FOUND,
      message: 'Anlaşmalı kurum bulunamadı.',
    });
  }

  private invalidVerification(): UnauthorizedException {
    return new UnauthorizedException({
      code: ERROR_CODES.ORG_VERIFICATION_INVALID,
      message: 'Kurum kodu, çalışan referansı veya tek kullanımlık doğrulama kodu geçersiz.',
    });
  }
}
