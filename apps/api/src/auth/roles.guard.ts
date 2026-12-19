import {
  CanActivate,
  ForbiddenException,
  Injectable,
  SetMetadata,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ERROR_CODES } from '@optimed/shared';
import type { AuthedRequest } from '../common/request.types';

export type AllowedRole = 'patient' | 'organization_admin' | 'admin';
export const ROLES_KEY = 'roles';
export const Roles = (...roles: AllowedRole[]): MethodDecorator & ClassDecorator =>
  SetMetadata(ROLES_KEY, roles);

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<AllowedRole[] | undefined>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredRoles || requiredRoles.length === 0) return true;

    const request = context.switchToHttp().getRequest<AuthedRequest>();
    const userRole = request.user?.role as AllowedRole | undefined;
    if (!userRole || !requiredRoles.includes(userRole)) {
      throw new ForbiddenException({
        code: ERROR_CODES.FORBIDDEN,
        message: 'Bu işlem için yetkiniz bulunmuyor.',
      });
    }
    return true;
  }
}
