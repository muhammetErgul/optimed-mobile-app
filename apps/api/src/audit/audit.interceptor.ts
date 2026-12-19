import {
  HttpException,
  Injectable,
  type CallHandler,
  type ExecutionContext,
  type NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { catchError, from, mergeMap, throwError, type Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { AUDIT_KEY, type AuditOptions, type AuthedRequest } from '../common/request.types';
import { AuditService } from './audit.service';

const HTTP_INTERNAL_ERROR = 500;

/**
 * Writes and awaits an audit row for every handler marked with @Audited,
 * for both success and failure, before completing the HTTP response.
 */
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly audit: AuditService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const options = this.reflector.get<AuditOptions | undefined>(AUDIT_KEY, context.getHandler());
    if (!options) return next.handle();

    const http = context.switchToHttp();
    const request = http.getRequest<AuthedRequest>();

    const write = (statusCode: number, strict = false): Promise<void> =>
      this.audit.record({
        actorUserId: request.user?.id,
        patientId: request.auditPatientId,
        action: options.action,
        resourceType: options.resourceType,
        ip: request.ip,
        metadata: {
          method: request.method,
          statusCode,
          outcome: statusCode < 400 ? 'success' : 'failure',
        },
      }, { strict });

    return next.handle().pipe(
      mergeMap((value: unknown) =>
        from(write(http.getResponse<{ statusCode: number }>().statusCode, options.strict)).pipe(
          map(() => value),
        ),
      ),
      catchError((error: unknown) => {
        const status = error instanceof HttpException ? error.getStatus() : HTTP_INTERNAL_ERROR;
        return from(write(status)).pipe(mergeMap(() => throwError(() => error)));
      }),
    );
  }
}
