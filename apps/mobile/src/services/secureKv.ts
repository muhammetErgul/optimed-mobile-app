import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const webMemoryStore = new Map<string, string>();

/**
 * Uses hardware-backed `expo-secure-store` on iOS & Android.
 * Falls back to an ephemeral in-memory map on Web (never `localStorage`) so sensitive tokens
 * are never persisted to unencrypted browser storage.
 */
export const secureKv = {
  async getItem(key: string): Promise<string | null> {
    if (Platform.OS === 'web') {
      return webMemoryStore.get(key) ?? null;
    }
    return SecureStore.getItemAsync(key);
  },

  async setItem(key: string, value: string): Promise<void> {
    if (Platform.OS === 'web') {
      webMemoryStore.set(key, value);
      return;
    }
    await SecureStore.setItemAsync(key, value);
  },

  async deleteItem(key: string): Promise<void> {
    if (Platform.OS === 'web') {
      webMemoryStore.delete(key);
      return;
    }
    await SecureStore.deleteItemAsync(key);
  },
};
