// Recap satu tahun (spec §5.7), persis viewRecap() mockup.
import type { Habit } from './types';
import { LV } from './constants';
export { LV } from './constants';
import { addD, mid, tk } from './dates';
import { bestStreak, cnt, ratioDay } from './metrics';

/** Warna sel heatmap: 0 → LV0; ≤.25 → 1; ≤.5 → 2; ≤.75 → 3; >.75 → 4. */
export function recapColor(r: number): string {
  return LV[recapLevel(r)];
}

/** Level 0–4 untuk rasio r. */
export function recapLevel(r: number): number {
  return r <= 0 ? 0 : r <= 0.25 ? 1 : r <= 0.5 ? 2 : r <= 0.75 ? 3 : 4;
}

export interface RecapCell {
  key: string;
  fut: boolean;
  ratio: number;
  color: string;
}

export interface RecapYear {
  year: number;
  cells: RecapCell[];
  /** Hari yang dihitung (1 Jan s/d hari ini atau 31 Des). */
  days: number;
  total: number;
  perfect: number;
  /** Rata-rata rasio dalam persen (0..100, belum dibulatkan). */
  avg: number;
  best: number;
}

export function recapYear(habits: Habit[], y: number, today: Date): RecapYear {
  const s = new Date(y, 0, 1);
  const e = new Date(y, 11, 31);
  const t = mid(today);
  const ndays = Math.round((e.getTime() - s.getTime()) / 864e5) + 1;
  let totalC = 0;
  let perfect = 0;
  let sumR = 0;
  let days = 0;
  const cells: RecapCell[] = [];
  for (let i = 0; i < ndays; i++) {
    const d = addD(s, i);
    const fut = d > t;
    const r = fut ? 0 : ratioDay(habits, d);
    if (!fut) {
      days++;
      sumR += r;
      if (r === 1 && habits.length) perfect++;
      habits.forEach((h) => {
        totalC += cnt(h, d);
      });
    }
    cells.push({ key: tk(d), fut, ratio: r, color: recapColor(r) });
  }
  const avg = days ? (sumR / days) * 100 : 0;
  let best = 0;
  habits.forEach((h) => {
    best = Math.max(best, bestStreak(h, today));
  });
  return { year: y, cells, days, total: totalC, perfect, avg, best };
}

/** Teks "Share summary". avg dalam persen (dibulatkan di sini). */
export function recapSummaryText(y: number, total: number, avg: number, perfect: number): string {
  return 'My ' + y + ' habit recap: ' + total + ' check-ins, ' + Math.round(avg) + '% average completion, ' + perfect + ' perfect days.';
}
