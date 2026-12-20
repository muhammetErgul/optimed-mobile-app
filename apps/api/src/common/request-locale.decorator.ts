import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import { resolveLocale, type SupportedLocale } from '@optimed/shared';
import type { Request } from 'express';

/**
 * Resolves the caller's preferred locale from the HTTP `Accept-Language` header.
 * Always falls back to `'tr'` when missing or unsupported.
 */
export const RequestLocale = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): SupportedLocale => {
    const req = ctx.switchToHttp().getRequest<Request>();
    const raw = req.headers['accept-language'];
    const value = Array.isArray(raw) ? raw[0] : raw;
    return resolveLocale(value);
  },
);
