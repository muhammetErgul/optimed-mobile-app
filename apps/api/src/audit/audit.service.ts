import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Prisma } from '@prisma/client';
import type { Env } from '../config/env';
import { hmacHex } from '../common/crypto.util';
import { PrismaService } from '../prisma/prisma.service';

const IP_PURPOSE = 'audit-ip';

export interface AuditEntry {
  actorUserId?: string;
  patientId?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  ip?: string;
  metadata?: Prisma.InputJsonObject;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  /** Who did what, when. Never receives personal data values: only identifiers and outcomes. */
  async record(entry: AuditEntry, options: { strict?: boolean } = {}): Promise<void> {
    try {
      await this.prisma.auditLog.create({
        data: {
          actorUserId: entry.actorUserId,
          patientId: entry.patientId,
          action: entry.action,
          resourceType: entry.resourceType,
          resourceId: entry.resourceId,
          ipHash: entry.ip
            ? hmacHex(this.config.get('JWT_SECRET', { infer: true }), IP_PURPOSE, entry.ip)
            : undefined,
          metadata: entry.metadata,
        },
      });
    } catch (error) {
      this.logger.error(`Audit write failed: ${error instanceof Error ? error.name : 'unknown'}`);
      // Health-data reads must not succeed without a trace (KVKK accountability).
      if (options.strict) throw error;
    }
  }
}
