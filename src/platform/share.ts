// Share teks (Recap summary, dll). Native: @capacitor/share; web: navigator.share → clipboard.
import { copy } from './clipboard';
import { isNative } from './platform';

/**
 * Bagikan atau salin teks.
 * - Native: Share.share
 * - Web: navigator.share bila ada, selain itu clipboard + toast(okMsg)
 * Mengembalikan true bila teks berhasil dibagikan atau disalin.
 */
export async function shareText(text: string, okMsg = 'Copied'): Promise<boolean> {
  if (isNative()) {
    try {
      const { Share } = await import('@capacitor/share');
      await Share.share({ text, dialogTitle: 'MindMe' });
      return true;
    } catch {
      // dibatalkan user atau gagal → fallback clipboard
    }
  }
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      await navigator.share({ text });
      return true;
    }
  } catch {
    // batal atau tidak didukung
  }
  return copy(text, okMsg);
}
