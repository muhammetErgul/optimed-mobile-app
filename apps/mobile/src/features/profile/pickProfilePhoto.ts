import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

export type PickProfilePhotoResult =
  | { status: 'picked'; uri: string }
  | { status: 'cancelled' }
  | { status: 'denied' };

/**
 * Opens the device photo library with a square crop for selecting a user profile avatar.
 * Requests media library permission on native platforms before launching the picker.
 */
export async function pickProfilePhotoAsync(): Promise<PickProfilePhotoResult> {
  if (Platform.OS !== 'web') {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      return { status: 'denied' };
    }
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.78,
    base64: Platform.OS === 'web',
  });

  if (result.canceled || !result.assets.length) {
    return { status: 'cancelled' };
  }

  const asset = result.assets[0];
  if (!asset) {
    return { status: 'cancelled' };
  }

  if (Platform.OS === 'web' && asset.base64) {
    const mime = asset.mimeType || 'image/jpeg';
    return { status: 'picked', uri: `data:${mime};base64,${asset.base64}` };
  }

  return { status: 'picked', uri: asset.uri };
}
