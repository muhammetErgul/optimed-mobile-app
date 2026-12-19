import {
  CanActivate,
  ForbiddenException,
  Injectable,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { CONSENT_DOCUMENTS, ERROR_CODES, type ConsentTypeName } from '@optimed/shared';
import { IS_PUBLIC_KEY, type AuthedRequest } from '../common/request.types';
import { PrismaService } from '../prisma/prisma.service';

export const REQUIRED_HEALTH_CONSENTS: readonly ConsentTypeName[] = [
  'privacy_notice',
  'explicit_consent',
];

/**
 * Blocks health-data endpoints until the user holds an active (granted, not withdrawn) decision for
 * every required consent at the currently published document version. Publishing a new legal text
 * therefore asks users to consent again. Public routes (e.g. payment webhooks) are skipped.
 */
@Injectable()
export class HealthConsentGuard implements CanActivate {
  constructor(
    private readonly prisma: PrismaService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const userId = context.switchToHttp().getRequest<AuthedRequest>().user?.id;
    // Authentication is enforced by JwtAuthGuard; never grant or deny based on a missing user here.
    if (!userId) return true;

    const rows = await this.prisma.consent.findMany({
      where: {
        userId,
        type: { in: [...REQUIRED_HEALTH_CONSENTS] },
        granted: true,
        revokedAt: null,
      },
      select: { type: true, version: true },
    });
    const missing = REQUIRED_HEALTH_CONSENTS.filter(
      (type) => !rows.some((row) => row.type === type && row.version === CONSENT_DOCUMENTS[type].version),
    );
    if (missing.length > 0) {
      throw new ForbiddenException({
        code: ERROR_CODES.CONSENT_REQUIRED,
        message: 'Bu işlem için aydınlatma metni ve açık rıza onayı gereklidir.',
      });
    }
    return true;
  }
}
