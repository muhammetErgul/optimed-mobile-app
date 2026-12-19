import { Injectable } from '@nestjs/common';
import { HEALTH_STATUS, type HealthResponse } from '@optimed/shared';
import { PrismaService } from '../prisma/prisma.service';

export interface HealthCheckResult {
  httpHealthy: boolean;
  body: HealthResponse;
}

@Injectable()
export class HealthService {
  constructor(private readonly prisma: PrismaService) {}

  async check(): Promise<HealthCheckResult> {
    let database: HealthResponse['database'] = HEALTH_STATUS.OK;
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      database = HEALTH_STATUS.ERROR;
    }

    return {
      httpHealthy: database === HEALTH_STATUS.OK,
      body: {
        status: database === HEALTH_STATUS.OK ? HEALTH_STATUS.OK : HEALTH_STATUS.ERROR,
        database,
        timestamp: new Date().toISOString(),
      },
    };
  }
}
