import type { FoodImageMimeType } from '@optimed/shared';
import { Platform } from 'react-native';

export interface PickedMealImage {
  mimeType: FoodImageMimeType;
  base64: string;
}

/**
 * Platform adapter for selecting a meal image.
 * Web uses the native file input immediately; iOS/Android camera & gallery selection will wire
 * `expo-image-picker` once native permissions and store disclosure are approved.
 */
export function isDeviceImagePickerAvailable(): boolean {
  return Platform.OS === 'web' && typeof document !== 'undefined';
}

export function pickMealImageFromDevice(): Promise<PickedMealImage | null> {
  if (!isDeviceImagePickerAvailable()) {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/png,image/jpeg,image/webp';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) {
        resolve(null);
        return;
      }
      const mimeType: FoodImageMimeType =
        file.type === 'image/jpeg' || file.type === 'image/webp' ? file.type : 'image/png';
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        const commaIndex = result.indexOf(',');
        const rawBase64 = commaIndex >= 0 ? result.slice(commaIndex + 1) : '';
        resolve(rawBase64.length >= 16 ? { mimeType, base64: rawBase64 } : null);
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    };
    input.click();
  });
}
