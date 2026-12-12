// Deteksi native (Capacitor) vs web. Tidak mengimpor paket Capacitor di top-level.

let cached: boolean | null = null;

/** true hanya di WebView iOS/Android Capacitor. */
export function isNative(): boolean {
  if (cached !== null) return cached;
  try {
    const Cap = (typeof window !== 'undefined' && (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor) || null;
    cached = !!(Cap && typeof Cap.isNativePlatform === 'function' && Cap.isNativePlatform());
  } catch {
    cached = false;
  }
  return cached;
}
