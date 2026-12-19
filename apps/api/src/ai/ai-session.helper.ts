import { Logger } from '@nestjs/common';
import type { AiLocale } from '@optimed/shared';
import type { AiModuleName } from './ai.provider';
import { guardAiOutput } from './output-guard';
import { redactPii } from './pii-redactor';
import type { PrismaService } from '../prisma/prisma.service';

export function collectIdentifiers(values: ReadonlyArray<string | null | undefined>): string[] {
  return values.filter((value): value is string => Boolean(value && value.trim().length > 0));
}

export function sanitizeAndGuardOutput(
  rawOutput: string,
  locale: AiLocale,
  emergencyFlag: boolean,
  knownIdentifiers: readonly string[],
  providerName: string,
  logger: Logger,
): string {
  const guarded = emergencyFlag
    ? { text: rawOutput, blocked: false }
    : guardAiOutput(rawOutput, locale);
  if (guarded.blocked) {
    logger.warn(`AI output blocked by safety guard (provider=${providerName}).`);
  }
  return redactPii(guarded.text, knownIdentifiers);
}

export async function persistAiSession(
  prisma: PrismaService,
  data: {
    userId: string;
    patientId: string | null;
    module: AiModuleName;
    provider: string;
    promptVersion: string;
    inputRedacted: string;
    output: string;
    emergencyFlag: boolean;
  },
): Promise<string> {
  const session = await prisma.aiSession.create({
    data,
    select: { id: true },
  });
  return session.id;
}
