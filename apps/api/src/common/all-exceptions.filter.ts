import {
  Catch,
  HttpException,
  HttpStatus,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import { ERROR_CODES, type ApiError } from '@optimed/shared';
import type { Response } from 'express';
import { reportUnhandledException } from './sentry-reporter';

const STATUS_CODES: Record<number, string> = {
  [HttpStatus.BAD_REQUEST]: ERROR_CODES.VALIDATION_FAILED,
  [HttpStatus.UNAUTHORIZED]: ERROR_CODES.UNAUTHORIZED,
  [HttpStatus.FORBIDDEN]: ERROR_CODES.FORBIDDEN,
  [HttpStatus.NOT_FOUND]: ERROR_CODES.NOT_FOUND,
  [HttpStatus.TOO_MANY_REQUESTS]: ERROR_CODES.TOO_MANY_REQUESTS,
};

const DEFAULT_MESSAGES: Record<number, string> = {
  [HttpStatus.UNAUTHORIZED]: 'Oturum gerekli.',
  [HttpStatus.FORBIDDEN]: 'Bu işlem için yetkiniz yok.',
  [HttpStatus.NOT_FOUND]: 'Kayıt bulunamadı.',
  [HttpStatus.TOO_MANY_REQUESTS]: 'Çok fazla deneme yaptınız. Lütfen biraz bekleyin.',
};
const GENERIC_MESSAGE = 'İşlem tamamlanamadı. Lütfen daha sonra tekrar deneyin.';

interface ErrorBody {
  code?: string;
  message?: string | string[];
  details?: ApiError['error']['details'];
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const payload = this.toPayload(exception);
    response.status(payload.statusCode).json(payload);
  }

  private toPayload(exception: unknown): ApiError {
    if (exception instanceof HttpException) {
      const statusCode = exception.getStatus();
      const raw = exception.getResponse();
      const body: ErrorBody = typeof raw === 'string' ? { message: raw } : (raw as ErrorBody);
      const message =
        typeof body.message === 'string' && body.code
          ? body.message
          : (DEFAULT_MESSAGES[statusCode] ?? GENERIC_MESSAGE);
      return {
        statusCode,
        error: {
          code: body.code ?? STATUS_CODES[statusCode] ?? ERROR_CODES.INTERNAL,
          message,
          ...(body.details ? { details: body.details } : {}),
        },
      };
    }

    // Log only the error class: messages of DB/driver errors can contain personal data.
    this.logger.error(
      `Unhandled exception: ${exception instanceof Error ? exception.name : typeof exception}`,
    );
    void reportUnhandledException(exception, {
      dsn: process.env.SENTRY_DSN,
      environment: process.env.SENTRY_ENVIRONMENT ?? process.env.NODE_ENV ?? 'development',
      release: process.env.APP_RELEASE,
    });
    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      error: { code: ERROR_CODES.INTERNAL, message: GENERIC_MESSAGE },
    };
  }
}
