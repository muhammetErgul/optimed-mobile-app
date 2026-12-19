import { UserThrottlerGuard } from './user-throttler.guard';

type Tracker = (req: Record<string, unknown>) => Promise<string>;

describe('UserThrottlerGuard', () => {
  const tracker = (UserThrottlerGuard.prototype as unknown as { getTracker: Tracker }).getTracker;

  it('keys signed-in users by account id, not by shared IP', async () => {
    await expect(tracker({ ip: '10.0.0.1', user: { id: 'u1' } })).resolves.toBe('user:u1');
  });

  it('keys anonymous requests by IP', async () => {
    await expect(tracker({ ip: '10.0.0.1' })).resolves.toBe('10.0.0.1');
  });
});
