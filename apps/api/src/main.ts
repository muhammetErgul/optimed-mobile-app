import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp, setupSwagger } from './app.setup';

const DEFAULT_PORT = 3000;
const LISTEN_HOST = '0.0.0.0'; // reachable from Android emulator (10.0.2.2) and LAN devices

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  configureApp(app);
  if (process.env.NODE_ENV !== 'production') {
    setupSwagger(app);
  }
  app.enableShutdownHooks();

  const port = Number(process.env.PORT ?? DEFAULT_PORT);
  await app.listen(port, LISTEN_HOST);
  new Logger('Bootstrap').log(`API listening on port ${port}`);
}

void bootstrap();
