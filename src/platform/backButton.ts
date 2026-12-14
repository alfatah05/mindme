// Tombol back hardware/gesture Android. Hanya aktif di native; di web no-op.
// Urutan: overlay (menu / sheet / kartu mood) → kembali satu level → tab Habits → keluar aplikasi.
import { isNative } from './platform';

export interface BackHandlers {
  /** Tutup overlay yang terbuka. true = ada yang ditutup. */
  closeOverlay: () => boolean;
  /** Kembali satu level. true = ada level yang bisa dikembalikan. */
  goBack: () => boolean;
}

/** Pasang listener; mengembalikan fungsi pelepas. Handler dibaca lewat ref supaya selalu terbaru. */
export function attachBackButton(get: () => BackHandlers): () => void {
  if (!isNative()) return () => {};
  let off: (() => void) | null = null;
  let disposed = false;
  void (async () => {
    try {
      // @vite-ignore: paket native; di web tidak dipakai. Vite tetap scan dynamic import tanpa ini.
      const { App } = await import(/* @vite-ignore */ '@capacitor/app');
      const h = await App.addListener('backButton', () => {
        const b = get();
        if (b.closeOverlay()) return;
        if (b.goBack()) return;
        void App.exitApp();
      });
      if (disposed) void h.remove();
      else off = () => void h.remove();
    } catch (e) {
      console.warn('MindMe back button init failed', e);
    }
  })();
  return () => {
    disposed = true;
    off?.();
  };
}
