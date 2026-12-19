import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { AuthedRequest } from './request.types';

/**
 * Rate limits signed-in users per account instead of per IP, so users behind a shared NAT or load
 * balancer do not exhaust each other's quota. Anonymous requests (OTP, catalog) stay keyed by IP.
 * Must run AFTER JwtAuthGuard so equest.user is populated.
 */
@Injectable()
export class UserThrottlerGuard extends ThrottlerGuard {
  protected override getTracker(req: Record<string, unknown>): Promise<string> {
    const request = req as unknown as AuthedRequest;
    return Promise.resolve(request.user?.id ? `user:${request.user.id}` : (request.ip ?? 'unknown'));
  }
}
