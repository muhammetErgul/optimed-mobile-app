import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import type { ResultDocumentResponse } from '@optimed/shared';

function sanitizeFilename(name: string): string {
  const clean = name.replace(/[^a-zA-Z0-9._-]/g, '_');
  return clean.endsWith('.pdf') ? clean : `${clean}.pdf`;
}

/**
 * Opens a Bearer-fetched base64 PDF document without exposing tokens in URLs
 * and removes the temporary cache file after the native share/viewer sheet closes.
 */
export async function openPdfDocument(doc: ResultDocumentResponse): Promise<boolean> {
  const filename = sanitizeFilename(doc.filename);

  if (Platform.OS === 'web') {
    if (typeof window === 'undefined' || typeof atob !== 'function') return false;
    const binary = atob(doc.contentBase64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const opened = window.open(url, '_blank', 'noopener,noreferrer');
    if (!opened) {
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.click();
    }
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
    return true;
  }

  const dir = FileSystem.cacheDirectory;
  if (!dir || !(await Sharing.isAvailableAsync())) {
    return false;
  }

  const fileUri = `${dir}${Date.now()}-${filename}`;
  try {
    await FileSystem.writeAsStringAsync(fileUri, doc.contentBase64, {
      encoding: FileSystem.EncodingType.Base64,
    });
    await Sharing.shareAsync(fileUri, {
      mimeType: 'application/pdf',
      UTI: 'com.adobe.pdf',
    });
    return true;
  } finally {
    await FileSystem.deleteAsync(fileUri, { idempotent: true });
  }
}
