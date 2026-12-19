import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Patient } from '@prisma/client';
import {
  ERROR_CODES,
  claimRelativeInvitationSchema,
  createDependentPatientSchema,
  createRelativeInvitationSchema,
  type CreateDependentPatientInput,
  type CreateRelativeInvitationInput,
  type PatientProfile,
  type PatientRelativesResponse,
  type RelativeInvitationResponse,
} from '@optimed/shared';
import type { Env } from '../config/env';
import { hmacHex, randomToken } from '../common/crypto.util';
import { PrismaService } from '../prisma/prisma.service';

const INVITATION_CODE_PURPOSE = 'patient-relative-invitation';
const INVITATION_TTL_MS = 24 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export function getGuardianExpiry(birthDate: Date, now: Date): Date | null {
  const expiry = new Date(
    Date.UTC(birthDate.getUTCFullYear() + 18, birthDate.getUTCMonth(), birthDate.getUTCDate()),
  );
  return expiry.getTime() > now.getTime() ? expiry : null;
}

@Injectable()
export class PatientRelationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  async createInvitation(
    userId: string,
    input: CreateRelativeInvitationInput,
  ): Promise<RelativeInvitationResponse> {
    const data = createRelativeInvitationSchema.parse(input);
    const patientId = await this.getOwnedPatientId(userId);
    const now = new Date();
    const code = randomToken();
    const codeExpiresAt = new Date(now.getTime() + INVITATION_TTL_MS);
    const accessExpiresAt = new Date(now.getTime() + data.expiresInDays * DAY_MS);
    const relation = await this.prisma.patientRelation.create({
      data: {
        patientId,
        relationType: data.relationType,
        scopes: data.scopes,
        status: 'pending',
        inviteCodeHash: this.hashInvitationCode(code),
        expiresAt: accessExpiresAt,
      },
      select: { id: true },
    });

    return {
      relationId: relation.id,
      code,
      codeExpiresAt: codeExpiresAt.toISOString(),
      accessExpiresAt: accessExpiresAt.toISOString(),
    };
  }

  async claimInvitation(
    userId: string,
    inputCode: string,
  ): Promise<{ relationId: string; patientId: string; status: 'pending' }> {
    const { code } = claimRelativeInvitationSchema.parse({ code: inputCode });
    const codeHash = this.hashInvitationCode(code);
    const cutoff = new Date(Date.now() - INVITATION_TTL_MS);
    const relation = await this.prisma.patientRelation.findFirst({
      where: {
        inviteCodeHash: codeHash,
        status: 'pending',
        relativeUserId: null,
        createdAt: { gt: cutoff },
      },
      select: {
        id: true,
        patientId: true,
        patient: { select: { userId: true, deletedAt: true } },
      },
    });

    if (
      !relation ||
      relation.patient.deletedAt ||
      relation.patient.userId === userId
    ) {
      throw this.invalidInvitation();
    }

    const consumed = await this.prisma.patientRelation.updateMany({
      where: {
        id: relation.id,
        inviteCodeHash: codeHash,
        status: 'pending',
        relativeUserId: null,
        createdAt: { gt: cutoff },
      },
      data: { relativeUserId: userId, inviteCodeHash: null },
    });
    if (consumed.count !== 1) throw this.invalidInvitation();

    return { relationId: relation.id, patientId: relation.patientId, status: 'pending' };
  }

  async listOwnedRelations(userId: string): Promise<PatientRelativesResponse> {
    const patientId = await this.getOwnedPatientId(userId);
    const relations = await this.prisma.patientRelation.findMany({
      where: { patientId, status: { in: ['pending', 'active'] }, relativeUserId: { not: null } },
      include: { relativeUser: { include: { patient: true } } },
      orderBy: { createdAt: 'desc' },
    });
    const now = Date.now();

    return {
      items: relations.map((relation) => ({
        id: relation.id,
        relationType: relation.relationType,
        scopes: relation.scopes,
        status:
          relation.status === 'active' &&
          relation.expiresAt !== null &&
          relation.expiresAt.getTime() <= now
            ? 'expired'
            : relation.status,
        expiresAt: relation.expiresAt?.toISOString() ?? null,
        relativeName: relation.relativeUser?.patient
          ? `${relation.relativeUser.patient.firstName} ${relation.relativeUser.patient.lastName}`.trim()
          : null,
      })),
    };
  }

  async listPendingRequests(userId: string): Promise<PatientRelativesResponse> {
    const patientId = await this.getOwnedPatientId(userId);
    const relations = await this.prisma.patientRelation.findMany({
      where: { patientId, status: 'pending', relativeUserId: { not: null } },
      include: { relativeUser: { include: { patient: true } } },
      orderBy: { createdAt: 'asc' },
    });

    return {
      items: relations.map((relation) => ({
        id: relation.id,
        relationType: relation.relationType,
        scopes: relation.scopes,
        status: 'pending',
        expiresAt: relation.expiresAt?.toISOString() ?? null,
        relativeName: relation.relativeUser?.patient
          ? `${relation.relativeUser.patient.firstName} ${relation.relativeUser.patient.lastName}`.trim()
          : null,
      })),
    };
  }

  async approveRelation(
    userId: string,
    relationId: string,
  ): Promise<{ patientId: string; status: 'active' }> {
    const patientId = await this.getOwnedPatientId(userId);
    const now = new Date();
    const updated = await this.prisma.patientRelation.updateMany({
      where: {
        id: relationId,
        patientId,
        status: 'pending',
        relativeUserId: { not: null },
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
      data: { status: 'active', consentedAt: now },
    });
    if (updated.count !== 1) throw this.relationNotFound();
    return { patientId, status: 'active' };
  }

  async rejectRelation(
    userId: string,
    relationId: string,
  ): Promise<{ patientId: string; status: 'revoked' }> {
    return this.closePendingRelation(userId, relationId);
  }

  async revokeRelation(
    userId: string,
    relationId: string,
  ): Promise<{ patientId: string; status: 'revoked' }> {
    const patientId = await this.getOwnedPatientId(userId);
    const updated = await this.prisma.patientRelation.updateMany({
      where: {
        id: relationId,
        patientId,
        status: { in: ['pending', 'active'] },
      },
      data: { status: 'revoked', revokedAt: new Date() },
    });
    if (updated.count !== 1) throw this.relationNotFound();
    return { patientId, status: 'revoked' };
  }

  async createDependent(userId: string, input: CreateDependentPatientInput): Promise<PatientProfile> {
    const data = createDependentPatientSchema.parse(input);
    const birthDate = new Date(`${data.birthDate}T00:00:00.000Z`);
    const now = new Date();
    const expiresAt = getGuardianExpiry(birthDate, now);
    if (!expiresAt || birthDate.getTime() > now.getTime()) {
      throw new BadRequestException({
        code: ERROR_CODES.RELATIVE_ACCESS_DENIED,
        message: 'Yalnızca 18 yaşından küçük hastalar için veli profili oluşturulabilir.',
      });
    }

    const patient = await this.prisma.$transaction(async (tx) => {
      const dependent = await tx.patient.create({
        data: {
          userId: null,
          firstName: data.firstName,
          lastName: data.lastName,
          birthDate,
          gender: data.gender,
          email: data.email ?? null,
        },
      });
      await tx.patientRelation.create({
        data: {
          patientId: dependent.id,
          relativeUserId: userId,
          relationType: 'guardian',
          scopes: data.scopes,
          status: 'active',
          consentedAt: now,
          expiresAt,
          isGuardian: true,
        },
      });
      return dependent;
    });

    return this.toProfile(patient);
  }

  private async closePendingRelation(
    userId: string,
    relationId: string,
  ): Promise<{ patientId: string; status: 'revoked' }> {
    const patientId = await this.getOwnedPatientId(userId);
    const updated = await this.prisma.patientRelation.updateMany({
      where: {
        id: relationId,
        patientId,
        status: 'pending',
        relativeUserId: { not: null },
      },
      data: { status: 'revoked', revokedAt: new Date() },
    });
    if (updated.count !== 1) throw this.relationNotFound();
    return { patientId, status: 'revoked' };
  }

  private async getOwnedPatientId(userId: string): Promise<string> {
    const patient = await this.prisma.patient.findFirst({
      where: { userId, deletedAt: null },
      select: { id: true },
    });
    if (!patient) {
      throw new NotFoundException({
        code: ERROR_CODES.PROFILE_NOT_FOUND,
        message: 'Hasta profili henüz oluşturulmadı.',
      });
    }
    return patient.id;
  }

  private hashInvitationCode(code: string): string {
    return hmacHex(
      this.config.get('JWT_SECRET', { infer: true }),
      INVITATION_CODE_PURPOSE,
      code,
    );
  }

  private invalidInvitation(): BadRequestException {
    return new BadRequestException({
      code: 'invalid_relative_invitation',
      message: 'Davet kodu geçersiz, süresi dolmuş veya daha önce kullanılmış.',
    });
  }

  private relationNotFound(): NotFoundException {
    return new NotFoundException({
      code: ERROR_CODES.RELATIVE_ACCESS_DENIED,
      message: 'İlişki isteği bulunamadı veya artık değiştirilemiyor.',
    });
  }

  private toProfile(patient: Patient): PatientProfile {
    return {
      id: patient.id,
      firstName: patient.firstName,
      lastName: patient.lastName,
      birthDate: patient.birthDate ? patient.birthDate.toISOString().slice(0, 10) : null,
      gender: patient.gender,
      email: patient.email,
    };
  }
}
