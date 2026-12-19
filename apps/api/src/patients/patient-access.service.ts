import { ForbiddenException, Inject, Injectable } from '@nestjs/common';
import type { Patient, User } from '@prisma/client';
import {
  ERROR_CODES,
  type AccessiblePatientsResponse,
  type PatientProfile,
  type RelationScopeName,
} from '@optimed/shared';
import { HBYS_CLIENT, type HbysClient } from '../integrations/hbys/hbys.client';
import { PrismaService } from '../prisma/prisma.service';

export type PatientWithUser = Patient & { user: User | null };

@Injectable()
export class PatientAccessService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(HBYS_CLIENT) private readonly hbys: HbysClient,
  ) {}

  async listAccessible(actorUserId: string): Promise<AccessiblePatientsResponse> {
    const now = new Date();
    const [own, relations] = await Promise.all([
      this.prisma.patient.findFirst({ where: { userId: actorUserId, deletedAt: null } }),
      this.prisma.patientRelation.findMany({
        where: {
          relativeUserId: actorUserId,
          status: 'active',
          revokedAt: null,
          consentedAt: { not: null },
          OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
          patient: { deletedAt: null },
        },
        include: { patient: true },
        orderBy: { createdAt: 'asc' },
      }),
    ]);

    return {
      self: own ? this.toProfile(own) : null,
      relatives: relations.map((rel) => ({
        patientId: rel.patientId,
        fullName: `${rel.patient.firstName} ${rel.patient.lastName}`.trim(),
        relationType: rel.relationType,
        scopes: rel.scopes,
      })),
    };
  }

  /**
   * Resolves the patient whose clinical records are being queried.
   * - When `requestedPatientId` is omitted (or matches the caller's own profile), returns own profile (or null if not created yet).
   * - When `requestedPatientId` targets another patient, verifies an active, consented, non-expired `PatientRelation`
   *   containing `requiredScope`. Throws 403 `relative_access_denied` otherwise.
   */
  async resolveTargetPatient(
    actorUserId: string,
    requestedPatientId: string | undefined,
    requiredScope: RelationScopeName,
  ): Promise<PatientWithUser | null> {
    const own = await this.prisma.patient.findFirst({
      where: { userId: actorUserId, deletedAt: null },
      include: { user: true },
    });

    if (!requestedPatientId || requestedPatientId === own?.id) {
      return own;
    }

    return this.verifyRelativeAccessOrThrow(actorUserId, requestedPatientId, requiredScope);
  }

  /**
   * Verifies that `actorUserId` is allowed to read a record belonging to `ownerPatientId` under `requiredScope`.
   * Throws 403 if a relative relation exists without the required scope, or `onStrangerError()` when completely unrelated.
   */
  async verifyRecordOwnerAccess(
    actorUserId: string,
    ownerPatientId: string,
    requiredScope: RelationScopeName,
    onStrangerError: () => Error,
  ): Promise<PatientWithUser> {
    const own = await this.prisma.patient.findFirst({
      where: { userId: actorUserId, deletedAt: null },
      include: { user: true },
    });
    if (own?.id === ownerPatientId) {
      return own;
    }

    const anyRelation = await this.prisma.patientRelation.findFirst({
      where: { patientId: ownerPatientId, relativeUserId: actorUserId },
    });
    if (!anyRelation) {
      throw onStrangerError();
    }

    return this.verifyRelativeAccessOrThrow(actorUserId, ownerPatientId, requiredScope);
  }

  async ensureHbysPatientId(patient: PatientWithUser): Promise<string> {
    if (patient.hbysPatientId) return patient.hbysPatientId;
    const matched = await this.hbys.matchPatient({
      localPatientId: patient.id,
      phone: patient.user?.phone ?? '',
      firstName: patient.firstName,
      lastName: patient.lastName,
      birthDate: patient.birthDate ? patient.birthDate.toISOString().slice(0, 10) : null,
    });
    await this.prisma.patient.update({
      where: { id: patient.id },
      data: { hbysPatientId: matched.hbysPatientId },
    });
    return matched.hbysPatientId;
  }

  private async verifyRelativeAccessOrThrow(
    actorUserId: string,
    targetPatientId: string,
    requiredScope: RelationScopeName,
  ): Promise<PatientWithUser> {
    const now = new Date();
    const relation = await this.prisma.patientRelation.findFirst({
      where: {
        patientId: targetPatientId,
        relativeUserId: actorUserId,
        status: 'active',
        revokedAt: null,
        consentedAt: { not: null },
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
      include: { patient: { include: { user: true } } },
    });

    if (!relation || relation.patient.deletedAt || !relation.scopes.includes(requiredScope)) {
      throw new ForbiddenException({
        code: ERROR_CODES.RELATIVE_ACCESS_DENIED,
        message: 'Bu hastanın sağlık verilerine erişim yetkiniz bulunmuyor.',
      });
    }

    return relation.patient;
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
