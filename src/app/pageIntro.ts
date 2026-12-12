// Kontrol animasi stagger masuk halaman.
// - Sub halaman: selalu animasi setiap kali masuk (komponen baru di-mount).
// - Tab utama: key pane stabil (peek-0..3) → komponen HANYA re-mount saat load awal
//   atau setelah kembali dari sub (panes dikosongkan). Jadi cukup: intro = true on mount.
//   Pindah antar tab utama TIDAK me-remount → tidak ada stagger.
import { useState } from 'react';
import { canAnimate } from './motion';

/**
 * true = pasang class "intro" di root halaman ini.
 * Nilai di-capture sekali saat mount supaya animasi tidak terpotong re-render.
 */
export function usePageIntro(kind: 'main' | 'sub'): boolean {
  const [v] = useState(() => canAnimate());
  // kind disimpan untuk dokumentasi / future use; perilaku sama: animasi on mount.
  void kind;
  return v;
}

/** @deprecated tidak diperlukan lagi; dibiarkan no-op agar import lama tidak putus. */
export function markLeftMain(): void {}
