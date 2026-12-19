import type { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env';
import type { PrismaService } from '../prisma/prisma.service';
import { AuditService } from './audit.service';

function build(create: jest.Mock): AuditService {
  const prisma = { auditLog: { create } } as unknown as PrismaService;
  const config = { get: jest.fn().mockReturnValue('x'.repeat(32)) } as unknown as ConfigService<Env, true>;
  return new AuditService(prisma, config);
}

const ENTRY = { action: 'result.read', resourceType: 'result' };

describe('AuditService', () => {
  it('swallows write failures by default so non-critical requests keep working', async () => {
    const service = build(jest.fn().mockRejectedValue(new Error('db down')));

    await expect(service.record(ENTRY)).resolves.toBeUndefined();
  });

  it('rethrows write failures in strict mode so health-data reads fail closed', async () => {
    const service = build(jest.fn().mockRejectedValue(new Error('db down')));

    await expect(service.record(ENTRY, { strict: true })).rejects.toThrow('db down');
  });

  it('never stores the raw IP address', async () => {
    const create = jest.fn().mockResolvedValue({});
    const service = build(create);

    await service.record({ ...ENTRY, ip: '203.0.113.7' });

    const data = (create.mock.calls[0]?.[0] as { data: { ipHash?: string } }).data;
    expect(data.ipHash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(data)).not.toContain('203.0.113.7');
  });
});
