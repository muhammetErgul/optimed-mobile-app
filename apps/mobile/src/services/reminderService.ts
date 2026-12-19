import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import {
  buildPrivacySafeReminderCopy,
  parseDoseTimes,
} from '@/features/results/medicationReminders';
import { secureKv } from './secureKv';

const REMINDER_STORE_KEY = 'optimed.med_reminder_ids';

type ReminderMap = Record<string, string[]>;

async function readReminderMap(): Promise<ReminderMap> {
  const raw = await secureKv.getItem(REMINDER_STORE_KEY);
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return parsed as ReminderMap;
    }
  } catch {
    // ignore corrupted map
  }
  return {};
}

async function writeReminderMap(map: ReminderMap): Promise<void> {
  await secureKv.setItem(REMINDER_STORE_KEY, JSON.stringify(map));
}

export async function isMedicationReminderEnabled(reminderKey: string): Promise<boolean> {
  const map = await readReminderMap();
  return Boolean(map[reminderKey]?.length);
}

export type ReminderToggleResult = 'enabled' | 'enabled_web' | 'disabled' | 'permission_denied';

export async function setMedicationReminder(params: {
  reminderKey: string;
  times: readonly string[];
  enable: boolean;
}): Promise<ReminderToggleResult> {
  const map = await readReminderMap();
  const existingIds = map[params.reminderKey] ?? [];

  if (!params.enable) {
    if (Platform.OS !== 'web') {
      for (const id of existingIds) {
        try {
          await Notifications.cancelScheduledNotificationAsync(id);
        } catch {
          // already cancelled by OS
        }
      }
    }
    delete map[params.reminderKey];
    await writeReminderMap(map);
    return 'disabled';
  }

  const parsedTimes = parseDoseTimes(params.times);
  if (parsedTimes.length === 0) return 'disabled';

  if (Platform.OS === 'web') {
    map[params.reminderKey] = parsedTimes.map((t) => `web-${t.label}`);
    await writeReminderMap(map);
    return 'enabled_web';
  }

  const currentPerm = await Notifications.getPermissionsAsync();
  let granted = currentPerm.granted;
  if (!granted) {
    const requested = await Notifications.requestPermissionsAsync();
    granted = requested.granted;
  }
  if (!granted) {
    return 'permission_denied';
  }

  for (const id of existingIds) {
    try {
      await Notifications.cancelScheduledNotificationAsync(id);
    } catch {
      // ignore
    }
  }

  const scheduledIds: string[] = [];
  for (const dose of parsedTimes) {
    const copy = buildPrivacySafeReminderCopy(dose.label);
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: copy.title,
        body: copy.body,
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: dose.hour,
        minute: dose.minute,
      },
    });
    scheduledIds.push(id);
  }

  map[params.reminderKey] = scheduledIds;
  await writeReminderMap(map);
  return 'enabled';
}
