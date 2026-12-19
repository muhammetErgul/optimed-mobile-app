import { createParamDecorator, UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import { ERROR_CODES } from '@optimed/shared';
import type { AuthedRequest, AuthUser } from './request.types';

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser => {
    const request = ctx.switchToHttp().getRequest<AuthedRequest>();
    if (!request.user) {
      throw new UnauthorizedException({
        code: ERROR_CODES.UNAUTHORIZED,
        message: 'Oturum gerekli.',
      });
    }
    return request.user;
  },
);
