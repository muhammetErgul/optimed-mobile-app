import { ForbiddenException, Injectable } from '@nestjs/common';
import type { User } from '@prisma/client';
import { ERROR_CODES } from '@optimed/shared';
import { PrismaService } from '../prisma/prisma.service';

export interface UpsertResult {
  user: User;
  isNew: boolean;
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findActiveById(id: string): Promise<User | null> {
    return this.prisma.user.findFirst({ where: { id, deletedAt: null } });
  }

  /** Called after a successful OTP verification: marks the phone verified and creates the user on first login. */
  async upsertVerifiedByPhone(phone: string): Promise<UpsertResult> {
    const now = new Date();
    const existing = await this.prisma.user.findUnique({ where: { phone } });
    if (existing?.deletedAt) {
      throw new ForbiddenException({
        code: ERROR_CODES.ACCOUNT_DISABLED,
        message: 'Bu hesap kullanıma kapalıdır.',
      });
    }
    if (existing) {
      const user = await this.prisma.user.update({
        where: { id: existing.id },
        data: { phoneVerifiedAt: existing.phoneVerifiedAt ?? now, lastLoginAt: now },
      });
      return { user, isNew: false };
    }
    const user = await this.prisma.user.create({
      data: { phone, phoneVerifiedAt: now, lastLoginAt: now },
    });
    return { user, isNew: true };
  }
}
