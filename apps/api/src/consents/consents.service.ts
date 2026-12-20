import { BadRequestException, Injectable } from '@nestjs/common';
import {
  CONSENT_DOCUMENTS,
  ERROR_CODES,
  getLocalizedConsentDocuments,
  type ConsentDocument,
  type ConsentRecord,
  type GrantConsentInput,
  type SupportedLocale,
} from '@optimed/shared';
import type { Consent } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ConsentsService {
  constructor(private readonly prisma: PrismaService) {}

  listDocuments(locale: SupportedLocale = 'tr'): ConsentDocument[] {
    return getLocalizedConsentDocuments(locale);
  }

  /** Latest decision per consent type. */
  async listForUser(userId: string): Promise<ConsentRecord[]> {
    const rows = await this.prisma.consent.findMany({
      where: { userId },
      orderBy: { grantedAt: 'desc' },
    });
    const latest = new Map<string, Consent>();
    for (const row of rows) {
      if (!latest.has(row.type)) latest.set(row.type, row);
    }
    return [...latest.values()].map((row) => this.toRecord(row));
  }

  /**
   * Appends a new decision. Withdrawing (granted=false) also stamps revoked_at on earlier grants of the
   * same type so the history stays intact. The version must match the currently published document.
   */
  async record(userId: string, input: GrantConsentInput): Promise<ConsentRecord> {
    const current = CONSENT_DOCUMENTS[input.type];
    if (input.version !== current.version) {
      throw new BadRequestException({
        code: ERROR_CODES.CONSENT_VERSION_MISMATCH,
        message: 'Metin sürümü güncel değil. Lütfen güncel metni okuyup tekrar onaylayın.',
      });
    }

    const row = await this.prisma.$transaction(async (tx) => {
      if (!input.granted) {
        await tx.consent.updateMany({
          where: { userId, type: input.type, granted: true, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }
      return tx.consent.create({
        data: {
          userId,
          type: input.type,
          version: input.version,
          granted: input.granted,
          source: 'mobile_app',
        },
      });
    });
    return this.toRecord(row);
  }

  private toRecord(row: Consent): ConsentRecord {
    return {
      type: row.type,
      version: row.version,
      granted: row.granted,
      grantedAt: row.grantedAt.toISOString(),
      revokedAt: row.revokedAt ? row.revokedAt.toISOString() : null,
    };
  }
}
