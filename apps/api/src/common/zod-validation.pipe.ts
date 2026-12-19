import {
  BadRequestException,
  Injectable,
  type ArgumentMetadata,
  type PipeTransform,
} from '@nestjs/common';
import { ERROR_CODES } from '@optimed/shared';
import type { ZodTypeAny } from 'zod';

interface SchemaCarrier {
  schema?: ZodTypeAny;
}

/**
 * Global pipe: any DTO class exposing `static schema` (a Zod schema) is validated and replaced
 * by the parsed (and transformed) value. Error details contain only field paths and messages,
 * never the submitted values.
 */
@Injectable()
export class ZodValidationPipe implements PipeTransform {
  transform(value: unknown, metadata: ArgumentMetadata): unknown {
    if (metadata.type === 'custom') return value;
    const schema = (metadata.metatype as SchemaCarrier | undefined)?.schema;
    if (!schema) return value;

    const result = schema.safeParse(value);
    if (result.success) return result.data as unknown;

    throw new BadRequestException({
      code: ERROR_CODES.VALIDATION_FAILED,
      message: 'Gönderilen bilgiler geçersiz.',
      details: result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    });
  }
}
