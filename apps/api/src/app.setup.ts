import { VersioningType, type INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AllExceptionsFilter } from './common/all-exceptions.filter';
import { ZodValidationPipe } from './common/zod-validation.pipe';

/** Shared by main.ts and the e2e tests so both run the exact same HTTP pipeline. */
export function configureApp(app: INestApplication): void {
  const isProduction = process.env.NODE_ENV === 'production';
  // Allow base64 meal photos (up to 1.5 MB) and CSV imports (500 KB) while keeping a strict upper cap.
  (app as NestExpressApplication).useBodyParser('json', { limit: '2mb' });
  // JSON API: security headers are cheap hardening. CSP is skipped outside production so Swagger UI works.
  app.use(helmet({ contentSecurityPolicy: isProduction ? undefined : false }));
  const hops = Number(process.env.TRUST_PROXY_HOPS ?? 0);
  if (hops > 0) {
    (app as NestExpressApplication).set('trust proxy', hops);
  }
  const corsOrigins = process.env.CORS_ORIGINS?.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  if (corsOrigins && corsOrigins.length > 0) {
    app.enableCors({ origin: corsOrigins, credentials: true });
  } else if (!isProduction) {
    app.enableCors();
  }
  app.enableVersioning({ type: VersioningType.URI });
  app.useGlobalPipes(new ZodValidationPipe());
  app.useGlobalFilters(new AllExceptionsFilter());
}

export function setupSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('Optimed API')
    .setDescription('Optimed Sağlık Grubu hasta mobil uygulaması API')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, config));
}
