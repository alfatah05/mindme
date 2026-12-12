// Haptic satu pintu. Web: navigator.vibrate(12). Native: Haptics.impact light (dynamic import).
import { isNative } from './platform';

let enabled = true;

/** Disinkronkan dari settings.haptics oleh AppShell. */
export function setHapticsEnabled(on: boolean): void {
  enabled = on;
}

export function hapticsEnabled(): boolean {
  return enabled;
}

/** buzz() mockup: getaran pendek bila pengaturan aktif. Tidak pernah melempar error. */
export function buzz(): void {
  if (!enabled) return;
  if (isNative()) {
    void (async () => {
      try {
        const { Haptics, ImpactStyle } = await import('@capacitor/haptics');
        await Haptics.impact({ style: ImpactStyle.Light });
      } catch {
        try {
          if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(12);
        } catch {
          /* diabaikan */
        }
      }
    })();
    return;
  }
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(12);
  } catch {
    /* diabaikan */
  }
}
