import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/** Reads KEY=VALUE pairs from apps/api/.env without adding a dependency. */
export function readDotEnv(): Record<string, string> {
  try {
    const content = readFileSync(resolve(__dirname, '..', '.env'), 'utf8');
    const entries = content
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith('#') && line.includes('='))
      .map((line) => {
        const index = line.indexOf('=');
        return [line.slice(0, index), line.slice(index + 1)] as const;
      });
    return Object.fromEntries(entries);
  } catch {
    return {};
  }
}

export default function globalSetup(): void {
  const testUrl = process.env.TEST_DATABASE_URL ?? readDotEnv().TEST_DATABASE_URL;
  if (!testUrl) {
    throw new Error('TEST_DATABASE_URL is required for e2e tests (see apps/api/.env.example).');
  }
  execSync('npx prisma migrate deploy', {
    cwd: resolve(__dirname, '..'),
    env: { ...process.env, DATABASE_URL: testUrl },
    stdio: 'ignore',
  });
}
