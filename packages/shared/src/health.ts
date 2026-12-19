import { z } from 'zod';

export const HEALTH_STATUS = {
  OK: 'ok',
  ERROR: 'error',
} as const;

export const healthResponseSchema = z.object({
  status: z.enum([HEALTH_STATUS.OK, HEALTH_STATUS.ERROR]),
  database: z.enum([HEALTH_STATUS.OK, HEALTH_STATUS.ERROR]),
  timestamp: z.string().datetime(),
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;
