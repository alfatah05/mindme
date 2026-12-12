// Kontrol animasi stagger masuk halaman.
// - Class "intro" dipasang saat mount, lalu dilepas otomatis setelah animasi selesai.
//   Supaya check-in / update data tidak memutar ulang rise, dan transition :active (spring)
//   tidak bentrok dengan animation transform.
// - Tab utama hanya re-mount saat load / kembali dari sub (key peek stabil),
//   jadi pindah antar tab utama tidak memicu stagger.
import { useEffect, useState } from 'react';
import { canAnimate } from './motion';

/** Durasi rise + stagger max (~8 item × 45ms) + buffer. */
const INTRO_MS = 900;

/**
 * true = pasang class "intro" di root halaman ini.
 * Otomatis jadi false setelah INTRO_MS supaya animasi one-shot.
 */
export function usePageIntro(_kind: 'main' | 'sub'): boolean {
  const [on, setOn] = useState(() => canAnimate());

  useEffect(() => {
    if (!on) return;
    const t = window.setTimeout(() => setOn(false), INTRO_MS);
    return () => window.clearTimeout(t);
  }, [on]);

  return on;
}

/** @deprecated no-op, dibiarkan agar import lama tidak putus. */
export function markLeftMain(): void {}
