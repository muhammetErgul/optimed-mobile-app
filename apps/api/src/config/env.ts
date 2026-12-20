import { z } from 'zod';

const booleanFlag = z
  .enum(['true', 'false'])
  .default('true')
  .transform((value) => value === 'true');

export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(3000),
    DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
    JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
    JWT_ACCESS_TTL_SECONDS: z.coerce.number().int().positive().default(900),
    JWT_REFRESH_TTL_DAYS: z.coerce.number().int().positive().default(30),
    OTP_TTL_SECONDS: z.coerce.number().int().positive().default(300),
    OTP_MAX_ATTEMPTS: z.coerce.number().int().positive().default(5),
    OTP_MAX_REQUESTS_PER_10_MIN: z.coerce.number().int().positive().default(5),
    // Only honoured when NODE_ENV is development/test AND SMS_DRIVER=mock.
    MOCK_SMS_FIXED_CODE: z
      .string()
      .regex(/^\d{6}$/, 'MOCK_SMS_FIXED_CODE must be 6 digits')
      .default('123456'),
    THROTTLE_ENABLED: booleanFlag,
    // Number of reverse proxies in front of the API (0 = none). Needed for correct client IPs.
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
    // Refund policy is undecided (see docs/integration-questions.md); patients cannot refund by default.
    PATIENT_SELF_REFUND_ENABLED: z
      .enum(['true', 'false'])
      .default('false')
      .transform((value) => value === 'true'),
    HBYS_DRIVER: z.enum(['mock', 'bizmed']).default('mock'),
    SMS_DRIVER: z.enum(['mock']).default('mock'),
    PAYMENT_DRIVER: z.enum(['mock', 'iyzico', 'paytr']).default('mock'),
    PAYMENT_WEBHOOK_SECRET: z.string().min(16).optional(),
    WHATSAPP_DRIVER: z.enum(['mock', 'cloud_api']).default('mock'),
    WHATSAPP_CONTACT_NUMBER: z
      .string()
      .regex(/^\d{10,15}$/, 'WHATSAPP_CONTACT_NUMBER must be 10-15 international digits')
      .default('908500000899'),
    AI_DRIVER: z.enum(['mock']).default('mock'),
    SENTRY_DSN: z.string().url().optional(),
    SENTRY_ENVIRONMENT: z.string().min(1).max(64).optional(),
    APP_RELEASE: z.string().min(1).max(64).optional(),
    TELEHEALTH_ENABLED: booleanFlag,
    TELEHEALTH_DRIVER: z.enum(['mock', 'livekit']).default('mock'),
    AD_ATTRIBUTION_DRIVER: z.enum(['mock', 'capi']).default('mock'),
    CMS_DRIVER: z.enum(['mock', 'wordpress_rest']).default('mock'),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV === 'production') {
      if (env.SMS_DRIVER === 'mock') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['SMS_DRIVER'],
          message: 'SMS_DRIVER=mock is not allowed in production (no real SMS provider yet)',
        });
      }
      if (env.PAYMENT_DRIVER === 'mock') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['PAYMENT_DRIVER'],
          message: 'PAYMENT_DRIVER=mock is not allowed in production',
        });
      }
      if (env.WHATSAPP_DRIVER === 'mock') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['WHATSAPP_DRIVER'],
          message: 'WHATSAPP_DRIVER=mock is not allowed in production',
        });
      }
      if (!env.THROTTLE_ENABLED) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['THROTTLE_ENABLED'],
          message: 'Rate limiting cannot be disabled in production',
        });
      }
      if (env.TELEHEALTH_ENABLED && env.TELEHEALTH_DRIVER === 'mock') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['TELEHEALTH_DRIVER'],
          message: 'TELEHEALTH_DRIVER=mock is not allowed in production when TELEHEALTH_ENABLED=true',
        });
      }
    }
  });

export type Env = z.infer<typeof envSchema>;

export function validateEnv(raw: Record<string, unknown>): Env {
  const result = envSchema.safeParse(raw);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${details}`);
  }
  return result.data;
}
