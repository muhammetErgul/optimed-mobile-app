import { ForbiddenException, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { CONSENT_DOCUMENTS } from '@optimed/shared';
import { IS_PUBLIC_KEY } from '../common/request.types';
import type { PrismaService } from '../prisma/prisma.service';
import { HealthConsentGuard } from './health-consent.guard';

const USER_ID = '2b5a4e2c-8d6f-4d34-9b0a-6c1d7f1e9a10';

function contextFor(user: { id: string } | undefined, isPublic = false): ExecutionContext {
  const handler = (): void => undefined;
  class Host {}
  if (isPublic) Reflect.defineMetadata(IS_PUBLIC_KEY, true, handler);
  return {
    getHandler: () => handler,
    getClass: () => Host,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

describe('HealthConsentGuard', () => {
  let findMany: jest.Mock;
  let guard: HealthConsentGuard;

  beforeEach(() => {
    findMany = jest.fn();
    guard = new HealthConsentGuard({ consent: { findMany } } as unknown as PrismaService, new Reflector());
  });

  const current = (type: 'privacy_notice' | 'explicit_consent') => ({
    type,
    version: CONSENT_DOCUMENTS[type].version,
  });

  it('allows a user with both required consents at the current version', async () => {
    findMany.mockResolvedValue([current('privacy_notice'), current('explicit_consent')]);

    await expect(guard.canActivate(contextFor({ id: USER_ID }))).resolves.toBe(true);
  });

  it('rejects a user who has not granted the explicit health-data consent', async () => {
    findMany.mockResolvedValue([current('privacy_notice')]);

    await expect(guard.canActivate(contextFor({ id: USER_ID }))).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('rejects consents recorded against an outdated document version', async () => {
    findMany.mockResolvedValue([
      { type: 'privacy_notice', version: 'old-1' },
      current('explicit_consent'),
    ]);

    await expect(guard.canActivate(contextFor({ id: USER_ID }))).rejects.toMatchObject({
      response: { code: 'consent_required' },
    });
  });

  it('skips public routes without touching the database', async () => {
    await expect(guard.canActivate(contextFor(undefined, true))).resolves.toBe(true);
    expect(findMany).not.toHaveBeenCalled();
  });
});
