import Constants from 'expo-constants';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import {
  notificationItemSchema,
  paginatedSchema,
  pushTokenRecordSchema,
  unreadCountResponseSchema,
  type NotificationItem,
  type Paginated,
  type PushPlatformName,
  type PushTokenRecord,
  type UnreadCountResponse,
} from '@optimed/shared';
import { NOTIFIED_RESULT_IDS_KEY, REGISTERED_PUSH_TOKEN_KEY } from '@/constants/storage';
import i18n from '@/i18n';
import { api } from './api';
import { secureKv } from './secureKv';

const paginatedNotificationsSchema = paginatedSchema(notificationItemSchema);

export function fetchMyNotifications(
  page = 1,
  pageSize = 30,
): Promise<Paginated<NotificationItem>> {
  return api.get(`/v1/notifications?page=${page}&pageSize=${pageSize}`, {
    schema: paginatedNotificationsSchema,
  });
}

export function fetchUnreadNotificationCount(): Promise<UnreadCountResponse> {
  return api.get('/v1/notifications/unread-count', {
    schema: unreadCountResponseSchema,
  });
}

export function markNotificationRead(notificationId: string): Promise<NotificationItem> {
  return api.patch(`/v1/notifications/${encodeURIComponent(notificationId)}/read`, {
    schema: notificationItemSchema,
  });
}

export function markAllNotificationsRead(): Promise<UnreadCountResponse> {
  return api.post('/v1/notifications/read-all', {
    schema: unreadCountResponseSchema,
  });
}

export function registerPushTokenRemote(
  token: string,
  platform: PushPlatformName,
): Promise<PushTokenRecord> {
  return api.post('/v1/notifications/push-token', {
    body: { token, platform },
    schema: pushTokenRecordSchema,
  });
}

export function unregisterPushTokenRemote(token: string): Promise<void> {
  return api.delete('/v1/notifications/push-token', {
    body: { token },
  });
}

function resolvePushPlatform(): PushPlatformName {
  if (Platform.OS === 'ios') return 'ios';
  if (Platform.OS === 'android') return 'android';
  return 'web';
}

async function resolveExpoOrDevicePushToken(): Promise<string | null> {
  const easExtra = Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined;
  const projectId = Constants.easConfig?.projectId ?? easExtra?.eas?.projectId;
  try {
    const expoToken = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined,
    );
    if (expoToken.data && expoToken.data.length >= 12) {
      return expoToken.data;
    }
  } catch {
    // Fall back to native FCM/APNs device token in local dev builds without EAS projectId
  }

  try {
    const nativeToken = await Notifications.getDevicePushTokenAsync();
    if (typeof nativeToken.data === 'string' && nativeToken.data.length >= 12) {
      return nativeToken.data;
    }
  } catch {
    // Simulator without push capability
  }
  return null;
}

/**
 * Requests OS notification permission and registers the device push token with the API.
 * Safe no-op on web or unconfigured simulators.
 */
export async function acquireAndRegisterPushToken(): Promise<PushTokenRecord | null> {
  if (Platform.OS === 'web') return null;

  try {
    const perm = await Notifications.getPermissionsAsync();
    let granted = perm.granted;
    if (!granted) {
      const asked = await Notifications.requestPermissionsAsync();
      granted = asked.granted;
    }
    if (!granted) return null;

    const token = await resolveExpoOrDevicePushToken();
    if (!token) return null;

    const record = await registerPushTokenRemote(token, resolvePushPlatform());
    await secureKv.setItem(REGISTERED_PUSH_TOKEN_KEY, token);
    return record;
  } catch {
    return null;
  }
}

export async function unregisterStoredPushToken(): Promise<void> {
  const stored = await secureKv.getItem(REGISTERED_PUSH_TOKEN_KEY);
  if (!stored) return;
  try {
    await unregisterPushTokenRemote(stored);
  } catch {
    // Offline or expired session: still clear local reference
  } finally {
    await secureKv.deleteItem(REGISTERED_PUSH_TOKEN_KEY);
  }
}

async function readDispatchedIds(): Promise<Set<string>> {
  const raw = await secureKv.getItem(NOTIFIED_RESULT_IDS_KEY);
  if (!raw) return new Set();
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((item): item is string => typeof item === 'string'));
    }
  } catch {
    // ignore corrupted list
  }
  return new Set();
}

async function saveDispatchedIds(ids: Set<string>): Promise<void> {
  const capped = [...ids].slice(-100);
  await secureKv.setItem(NOTIFIED_RESULT_IDS_KEY, JSON.stringify(capped));
}

/**
 * Fires a single KVKK-safe local OS notification when a new `result_ready` item
 * is observed for the signed-in user. Never includes clinical values on the lock screen.
 */
export async function dispatchLocalResultAlertsIfNew(
  items: readonly NotificationItem[],
): Promise<void> {
  if (Platform.OS === 'web') return;

  const unreadResults = items.filter(
    (item) => item.type === 'result_ready' && item.readAt === null,
  );
  if (unreadResults.length === 0) return;

  const seen = await readDispatchedIds();
  const unseen = unreadResults.filter((item) => !seen.has(item.id));
  if (unseen.length === 0) return;

  for (const item of unseen) {
    seen.add(item.id);
  }
  await saveDispatchedIds(seen);

  try {
    const perm = await Notifications.getPermissionsAsync();
    let granted = perm.granted;
    if (!granted) {
      const asked = await Notifications.requestPermissionsAsync();
      granted = asked.granted;
    }
    if (!granted) return;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: i18n.t('notifications.localPushTitle'),
        body: i18n.t('notifications.localPushBody'),
        sound: true,
      },
      trigger: null,
    });
  } catch {
    // Notifications may be unavailable in restricted simulator environments
  }
}
