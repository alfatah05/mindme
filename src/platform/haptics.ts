// Haptic satu pintu. Stage 4A: web saja (navigator.vibrate(12)). Stage 12 menambah native tanpa mengubah interface.
let enabled = true;

/** Disinkronkan dari settings.haptics oleh AppShell. */
export function setHapticsEnabled(on: boolean): void {
  enabled = on;
}

export function hapticsEnabled(): boolean {
  return enabled;
}

/** buzz() mockup: getaran pendek bila pengaturan aktif dan didukung. Tidak pernah melempar error. */
export function buzz(): void {
  if (!enabled) return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(12);
  } catch {
    /* diabaikan */
  }
}
