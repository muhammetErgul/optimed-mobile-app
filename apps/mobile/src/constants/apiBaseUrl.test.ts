import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { extractLanHostFromExpoUri, resolveApiBaseUrl } from './apiBaseUrl';

test('extractLanHostFromExpoUri parses IPv4 LAN hosts and ignores loopback or tunnel domains', () => {
  assert.equal(extractLanHostFromExpoUri('192.168.1.199:8081'), '192.168.1.199');
  assert.equal(extractLanHostFromExpoUri('exp://192.168.1.199:8081/--/'), '192.168.1.199');
  assert.equal(extractLanHostFromExpoUri('localhost:8081'), null);
  assert.equal(extractLanHostFromExpoUri('127.0.0.1:8081'), null);
  assert.equal(extractLanHostFromExpoUri('abc-xyz.anonymous.8081.exp.direct'), null);
});

test('resolveApiBaseUrl auto-detects LAN IP for physical iOS and Android devices on Expo Go', () => {
  // Explicit env always wins
  assert.equal(
    resolveApiBaseUrl({
      envUrl: 'http://10.20.30.40:3000/',
      platformOs: 'ios',
      expoHostUri: '192.168.1.199:8081',
    }),
    'http://10.20.30.40:3000',
  );

  // Physical iPhone scanning QR without EXPO_PUBLIC_API_URL
  assert.equal(
    resolveApiBaseUrl({
      platformOs: 'ios',
      expoHostUri: '192.168.1.199:8081',
    }),
    'http://192.168.1.199:3000',
  );

  // Physical Android phone scanning QR without EXPO_PUBLIC_API_URL
  assert.equal(
    resolveApiBaseUrl({
      platformOs: 'android',
      expoHostUri: 'exp://192.168.1.199:8081',
    }),
    'http://192.168.1.199:3000',
  );

  // Android emulator (adb reverse / localhost hostUri) falls back to 10.0.2.2
  assert.equal(
    resolveApiBaseUrl({
      platformOs: 'android',
      expoHostUri: 'localhost:8081',
    }),
    'http://10.0.2.2:3000',
  );

  // Web always uses localhost when env is unset
  assert.equal(
    resolveApiBaseUrl({
      platformOs: 'web',
      expoHostUri: '192.168.1.199:8081',
    }),
    'http://localhost:3000',
  );
});

test('resolveApiBaseUrl enforces HTTPS and explicit URL in production', () => {
  assert.equal(
    resolveApiBaseUrl({
      extraApiUrl: 'https://api.optimed.example/',
      appEnv: 'production',
      platformOs: 'ios',
    }),
    'https://api.optimed.example',
  );

  assert.throws(() =>
    resolveApiBaseUrl({
      envUrl: 'http://api.optimed.example',
      appEnv: 'production',
      platformOs: 'ios',
    }),
  );

  assert.throws(() =>
    resolveApiBaseUrl({
      appEnv: 'production',
      platformOs: 'android',
      expoHostUri: '192.168.1.199:8081',
    }),
  );
});
