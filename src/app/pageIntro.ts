// Kontrol animasi stagger masuk halaman.
// - Sub halaman: selalu animasi setiap kali masuk (komponen baru di-mount).
// - Tab utama: animasi hanya saat pertama load / kembali dari sub halaman,
//   BUKAN saat pindah antar tab utama (cache tetap hidup, intro dikonsumsi sekali).
import { useState } from 'react';
import { canAnimate } from './motion';

/** true sampai tab utama di-mount sekali setelah load atau setelah meninggalkan sub. */
let mainIntroPending = true;

/** Panggil saat navigasi meninggalkan strip tab utama menuju sub halaman. */
export function markLeftMain(): void {
  mainIntroPending = true;
}

/** Ambil flag intro tab utama; setelah dipanggil menjadi false sampai markLeftMain lagi. */
export function consumeMainIntro(): boolean {
  const v = mainIntroPending;
  mainIntroPending = false;
  return v;
}

/**
 * true = pasang class "intro" di root halaman ini.
 * Nilai di-capture sekali saat mount supaya animasi tidak terpotong re-render.
 */
export function usePageIntro(kind: 'main' | 'sub'): boolean {
  const [v] = useState(() => {
    if (!canAnimate()) return false;
    if (kind === 'sub') return true;
    return consumeMainIntro();
  });
  return v;
}
