import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit(): Promise<void> {
    // Lazy-friendly: a missing database must not stop the API from booting,
    // so /v1/health can report the failure instead.
    try {
      await this.$connect();
    } catch {
      // Connection errors are surfaced by the health check; never log the URL (contains credentials).
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
