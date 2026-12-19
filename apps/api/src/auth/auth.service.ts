import { Injectable, UnauthorizedException } from '@nestjs/common';
import {
  deleteAccountResponseSchema,
  ERROR_CODES,
  type DeleteAccountResponse,
  type OtpRequestResponse,
  type TokenResponse,
} from '@optimed/shared';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import { OtpService } from './otp.service';
import { TokenService } from './token.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly otp: OtpService,
    private readonly tokens: TokenService,
    private readonly users: UsersService,
    private readonly prisma: PrismaService,
  ) {}

  async requestOtp(phone: string): Promise<OtpRequestResponse> {
    return { expiresInSeconds: await this.otp.request(phone) };
  }

  async verifyOtp(phone: string, code: string): Promise<TokenResponse> {
    await this.otp.verify(phone, code);
    const { user, isNew } = await this.users.upsertVerifiedByPhone(phone);
    const tokens = await this.tokens.issue({ id: user.id, role: user.role });
    return { ...tokens, user: { id: user.id, isNewUser: isNew } };
  }

  async refresh(refreshToken: string): Promise<TokenResponse> {
    const { userId, tokens } = await this.tokens.rotate(refreshToken);
    return { ...tokens, user: { id: userId, isNewUser: false } };
  }

  logout(refreshToken: string): Promise<void> {
    return this.tokens.revoke(refreshToken);
  }

  /**
   * Soft-deletes the account, revokes all active tokens/consents/relations, deletes push tokens,
   * and scrubs direct identifiers on the patient record while retaining append-only audit history.
   */
  async deleteAccount(
    userId: string,
    _reason?: string,
  ): Promise<{ response: DeleteAccountResponse; patientId: string | null }> {
    const now = new Date();
    const patientId = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.findFirst({
        where: { id: userId, deletedAt: null },
        select: { id: true, patient: { select: { id: true } } },
      });
      if (!user) {
        throw new UnauthorizedException({
          code: ERROR_CODES.UNAUTHORIZED,
          message: 'Oturum gerekli veya hesap zaten silinmiş.',
        });
      }

      await tx.user.update({ where: { id: userId }, data: { deletedAt: now } });
      await tx.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: now },
      });
      await tx.pushToken.deleteMany({ where: { userId } });
      await tx.consent.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: now },
      });
      await tx.patientRelation.updateMany({
        where: { relativeUserId: userId, revokedAt: null },
        data: { status: 'revoked', revokedAt: now },
      });

      if (user.patient) {
        await tx.patient.update({
          where: { id: user.patient.id },
          data: {
            deletedAt: now,
            firstName: 'Silinmiş',
            lastName: 'Kullanıcı',
            email: null,
            birthDate: null,
            nationalIdEncrypted: null,
            nationalIdHash: null,
          },
        });
        await tx.patientRelation.updateMany({
          where: { patientId: user.patient.id, revokedAt: null },
          data: { status: 'revoked', revokedAt: now },
        });
        return user.patient.id;
      }

      return null;
    });

    return {
      response: deleteAccountResponseSchema.parse({
        deletedAt: now.toISOString(),
        retainedForLegalAudit: true,
      }),
      patientId,
    };
  }
}
