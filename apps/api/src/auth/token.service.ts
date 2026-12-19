import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { ERROR_CODES, type TokenResponse } from '@optimed/shared';
import { randomUUID } from 'node:crypto';
import type { Env } from '../config/env';
import { hmacHex, randomToken } from '../common/crypto.util';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const REFRESH_PURPOSE = 'refresh-token';

export interface TokenSubject {
  id: string;
  role: string;
}

export type IssuedTokens = Omit<TokenResponse, 'user'>;

@Injectable()
export class TokenService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService<Env, true>,
    private readonly users: UsersService,
  ) {}

  async issue(subject: TokenSubject, familyId: string = randomUUID()): Promise<IssuedTokens> {
    const accessTtl = this.config.get('JWT_ACCESS_TTL_SECONDS', { infer: true });
    const refreshToken = randomToken();
    await this.prisma.refreshToken.create({
      data: {
        userId: subject.id,
        familyId,
        tokenHash: this.hash(refreshToken),
        expiresAt: new Date(
          Date.now() + this.config.get('JWT_REFRESH_TTL_DAYS', { infer: true }) * MS_PER_DAY,
        ),
      },
    });
    const accessToken = await this.jwt.signAsync(
      { sub: subject.id, role: subject.role },
      { expiresIn: accessTtl },
    );
    return { accessToken, refreshToken, tokenType: 'Bearer', expiresInSeconds: accessTtl };
  }

  /** Rotates a refresh token. Presenting an already-used token revokes the whole family. */
  async rotate(refreshToken: string): Promise<{ userId: string; tokens: IssuedTokens }> {
    const record = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: this.hash(refreshToken) },
    });
    if (!record) throw this.invalidRefresh();

    if (record.revokedAt) {
      await this.revokeFamily(record.familyId);
      throw new UnauthorizedException({
        code: ERROR_CODES.REFRESH_TOKEN_REUSED,
        message: 'Oturumunuz güvenlik nedeniyle sonlandırıldı. Lütfen tekrar giriş yapın.',
      });
    }
    if (record.expiresAt.getTime() <= Date.now()) throw this.invalidRefresh();

    const user = await this.users.findActiveById(record.userId);
    if (!user) throw this.invalidRefresh();

    // Atomic claim: only one concurrent request can rotate this token.
    const claimed = await this.prisma.refreshToken.updateMany({
      where: { id: record.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (claimed.count !== 1) {
      await this.revokeFamily(record.familyId);
      throw this.invalidRefresh();
    }

    const tokens = await this.issue({ id: user.id, role: user.role }, record.familyId);
    return { userId: user.id, tokens };
  }

  async revoke(refreshToken: string): Promise<void> {
    const record = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: this.hash(refreshToken) },
    });
    if (record) await this.revokeFamily(record.familyId);
  }

  private revokeFamily(familyId: string): Promise<unknown> {
    return this.prisma.refreshToken.updateMany({
      where: { familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private hash(token: string): string {
    return hmacHex(this.config.get('JWT_SECRET', { infer: true }), REFRESH_PURPOSE, token);
  }

  private invalidRefresh(): UnauthorizedException {
    return new UnauthorizedException({
      code: ERROR_CODES.INVALID_REFRESH_TOKEN,
      message: 'Oturum yenilenemedi. Lütfen tekrar giriş yapın.',
    });
  }
}
