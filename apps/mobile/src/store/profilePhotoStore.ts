import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import { create } from 'zustand';
import { secureKv } from '@/services/secureKv';

const PROFILE_PHOTO_KEY = 'optimed.profile.photoUri';

interface ProfilePhotoState {
  photoUri: string | null;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  setPhotoFromPicker: (sourceUri: string) => Promise<void>;
  clearPhoto: () => Promise<void>;
}

async function deleteIfLocalAvatar(uri: string | null): Promise<void> {
  if (!uri || Platform.OS === 'web') return;
  const dir = FileSystem.documentDirectory;
  if (!dir || !uri.startsWith(dir)) return;
  await FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => undefined);
}

/**
 * Stores the user's selected profile avatar locally on device.
 * Native copies the image into persistent app storage; Web stores it in memory via secureKv.
 */
export const useProfilePhotoStore = create<ProfilePhotoState>((set, get) => ({
  photoUri: null,
  hydrated: false,

  hydrate: async () => {
    try {
      const saved = await secureKv.getItem(PROFILE_PHOTO_KEY);
      if (saved && Platform.OS !== 'web') {
        const info = await FileSystem.getInfoAsync(saved);
        if (!info.exists) {
          await secureKv.deleteItem(PROFILE_PHOTO_KEY).catch(() => undefined);
          set({ photoUri: null, hydrated: true });
          return;
        }
      }
      set({ photoUri: saved, hydrated: true });
    } catch {
      set({ photoUri: null, hydrated: true });
    }
  },

  setPhotoFromPicker: async (sourceUri: string) => {
    const previousUri = get().photoUri;
    let finalUri = sourceUri;

    if (Platform.OS !== 'web' && !sourceUri.startsWith('data:')) {
      const dir = FileSystem.documentDirectory;
      if (dir) {
        const targetUri = `${dir}profile-avatar-${Date.now()}.jpg`;
        await FileSystem.copyAsync({ from: sourceUri, to: targetUri });
        finalUri = targetUri;
      }
    }

    await secureKv.setItem(PROFILE_PHOTO_KEY, finalUri);
    set({ photoUri: finalUri });

    if (previousUri && previousUri !== finalUri) {
      await deleteIfLocalAvatar(previousUri);
    }
  },

  clearPhoto: async () => {
    const previousUri = get().photoUri;
    await secureKv.deleteItem(PROFILE_PHOTO_KEY).catch(() => undefined);
    set({ photoUri: null });
    await deleteIfLocalAvatar(previousUri);
  },
}));
