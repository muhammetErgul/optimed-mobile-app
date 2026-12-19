import { readDotEnv } from './global-setup';

const fileEnv = readDotEnv();
const testUrl = process.env.TEST_DATABASE_URL ?? fileEnv.TEST_DATABASE_URL;
if (!testUrl) throw new Error('TEST_DATABASE_URL is required for e2e tests.');

// Always run against the dedicated test database, never the development one.
process.env.DATABASE_URL = testUrl;
process.env.NODE_ENV = 'test';
process.env.THROTTLE_ENABLED = 'false';
process.env.SMS_DRIVER = 'mock';
process.env.PATIENT_SELF_REFUND_ENABLED = 'true';
process.env.MOCK_SMS_FIXED_CODE = '123456';
process.env.OTP_MAX_ATTEMPTS = '3';
process.env.JWT_SECRET ??= fileEnv.JWT_SECRET ?? 'e2e-only-secret-e2e-only-secret-e2e-only-secret';
