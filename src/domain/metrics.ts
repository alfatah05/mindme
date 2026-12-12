// Rumus spec §5.1–5.5, persis mockup. Semua fungsi murni: data dan "today" lewat argumen.
import type { DayKey, Habit } from './types';
import { addD, mid, parseK, tk } from './dates';

const key = (d: Date | DayKey): DayKey => (typeof d === 'string' ? d : tk(d));

/** Jumlah check-in habit pada hari d (0 bila tidak ada). */
export const cnt = (h: Habit, d: Date | DayKey): number => h.log[key(d)] || 0;

/** Selesai bila count ≥ target. */
export const isDone = (h: Habit, d: Date | DayKey): boolean => cnt(h, d) >= h.target;

/** Sebagian: 0 < count < target. */
export const isPartial = (h: Habit, d: Date | DayKey): boolean => {
  const c = cnt(h, d);
  return c > 0 && c < h.target;
};

/** Streak aktif. Hari ini yang belum selesai tidak memutus streak (mulai dari kemarin). */
export function streak(h: Habit, today: Date): number {
  let d = mid(today);
  if (!isDone(h, d)) d = addD(d, -1);
  let n = 0;
  while (isDone(h, d)) {
    n++;
    d = addD(d, -1);
  }
  return n;
}

/** Run terpanjang hari berturut-turut selesai, dari log pertama sampai hari ini. */
export function bestStreak(h: Habit, today: Date): number {
  const keys = Object.keys(h.log).sort();
  if (!keys.length) return 0;
  let d = parseK(keys[0]);
  const t = mid(today);
  let b = 0;
  let c = 0;
  while (d <= t) {
    if (isDone(h, d)) {
      c++;
      if (c > b) b = c;
    } else c = 0;
    d = addD(d, 1);
  }
  return b;
}

/** Jumlah semua count habit. */
export function total(h: Habit): number {
  let n = 0;
  for (const k in h.log) n += h.log[k];
  return n;
}

/**
 * Habit yang dihitung sebagai penyebut pada hari d.
 * Saat ini mengembalikan SEMUA habit (perilaku mockup).
 * Spec §5.4: versi nyata sebaiknya hanya habit dengan created_at <= d dan belum diarsipkan pada d.
 * Habit di bentuk mockup belum punya created_at, jadi perubahan itu ditunda.
 */
export function habitsActiveOn(habits: Habit[], _d: Date | DayKey): Habit[] {
  return habits;
}

/** rasio(d) = habit selesai / jumlah habit. Tanpa habit → 0. */
export function ratioDay(habits: Habit[], d: Date | DayKey): number {
  const hs = habitsActiveOn(habits, d);
  if (!hs.length) return 0;
  const k = key(d);
  let n = 0;
  hs.forEach((h) => {
    if (isDone(h, k)) n++;
  });
  return n / hs.length;
}

/** Proporsi hari selesai dalam `days` hari terakhir termasuk hari ini (Last 30 days). */
export function rateRange(h: Habit, days: number, today: Date): number {
  const t = mid(today);
  let n = 0;
  for (let i = 0; i < days; i++) if (isDone(h, addD(t, -i))) n++;
  return n / days;
}

/** Panggil fn untuk setiap hari s..e, dipotong di hari ini (hari depan diabaikan). */
export function eachDay(s: Date, e: Date, today: Date, fn: (d: Date) => void): void {
  const t = mid(today);
  let d = mid(s);
  const end = e < t ? e : t;
  while (d <= end) {
    fn(d);
    d = addD(d, 1);
  }
}

/** Month goal (Habit detail): hari selesai bulan ini s/d hari ini ÷ jumlah hari bulan penuh. */
export function monthGoal(h: Habit, today: Date): { done: number; days: number; pct: number } {
  const t = mid(today);
  const days = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
  let done = 0;
  for (let i = 1; i <= t.getDate(); i++) if (isDone(h, new Date(t.getFullYear(), t.getMonth(), i))) done++;
  return { done, days, pct: Math.round((done / days) * 100) };
}
