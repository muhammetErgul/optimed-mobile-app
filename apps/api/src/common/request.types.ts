import { SetMetadata } from '@nestjs/common';
import type { Request } from 'express';

export interface AuthUser {
  id: string;
  role: string;
}

export interface AuthedRequest extends Request {
  user?: AuthUser;
  /** Set by controllers when an endpoint touches a specific patient (read by the audit interceptor). */
  auditPatientId?: string;
}

export const IS_PUBLIC_KEY = 'isPublic';
export const Public = (): MethodDecorator & ClassDecorator => SetMetadata(IS_PUBLIC_KEY, true);

export interface AuditOptions {
  action: string;
  resourceType: string;
  /** When true, the request fails if the audit record cannot be written (health-data reads). */
  strict?: boolean;
}
export const AUDIT_KEY = 'audit';
export const Audited = (options: AuditOptions): MethodDecorator => SetMetadata(AUDIT_KEY, options);
