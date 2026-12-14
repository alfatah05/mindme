// Recap satu tahun (spec §5.7), persis viewRecap() mockup.
import type { Habit, Reminder } from './types';
import { LV } from './constants';
export { LV } from './constants';
import { addD, mid, tk } from './dates';
import { bestStreak, cnt, ratioDay } from './metrics';
import { CONFIRM_MS, DONE_KEEP_DAYS, atOf, eventPhase, isEvent, occurrencesIn } from './reminders';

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

export interface ReminderRecapKind {
  done: number;
  missed: number;
}

export interface ReminderRecap {
  year: number;
  done: number;
  missed: number;
  /** Persen kegiatan yang dijalankan tepat waktu (Done dalam jendela 1 jam), 0..100 belum dibulatkan; 0 bila belum ada hasil. */
  pct: number;
  events: ReminderRecapKind;
  routines: ReminderRecapKind;
  /** Rentetan Done berturut-turut terpanjang (urut waktu, event dan routine digabung). */
  best: number;
}

/**
 * Recap reminder satu tahun. Done = dikonfirmasi dalam jendela 1 jam (tepat waktu); Missed = jendela habis tanpa Done.
 * Yang belum selesai (belum waktunya / jendela masih terbuka) tidak dihitung. Routine off atau kemunculan sebelum `since`
 * tidak dihitung Missed; kemunculan yang lebih tua dari batas penyimpanan catatan Done dilewati (hasilnya tidak diketahui).
 */
export function reminderRecapYear(rem: Reminder[], y: number, now: Date): ReminderRecap {
  const s = new Date(y, 0, 1);
  const e = new Date(y, 11, 31, 23, 59, 59);
  const t = now.getTime();
  const lo = new Date(Math.max(s.getTime(), t - DONE_KEEP_DAYS * 864e5));
  const hi = new Date(Math.min(e.getTime(), t));
  const events: ReminderRecapKind = { done: 0, missed: 0 };
  const routines: ReminderRecapKind = { done: 0, missed: 0 };
  const outcomes: { at: number; done: boolean }[] = [];
  for (const r of rem) {
    if (isEvent(r)) {
      const at = atOf(r, now);
      if (!at || at < s || at > e) continue;
      const ph = eventPhase(r, now);
      if (ph === 'done') events.done++;
      else if (ph === 'missed') events.missed++;
      else continue;
      outcomes.push({ at: at.getTime(), done: ph === 'done' });
      continue;
    }
    if (lo > hi) continue;
    for (const at of occurrencesIn(r, lo, hi)) {
      const a = at.getTime();
      if (r.done && r.done[tk(at)]) {
        routines.done++;
        outcomes.push({ at: a, done: true });
      } else if (r.on && r.since != null && a >= r.since && a + CONFIRM_MS <= t) {
        routines.missed++;
        outcomes.push({ at: a, done: false });
      }
    }
  }
  outcomes.sort((a, b) => a.at - b.at);
  let best = 0;
  let run = 0;
  for (const o of outcomes) {
    run = o.done ? run + 1 : 0;
    best = Math.max(best, run);
  }
  const done = events.done + routines.done;
  const missed = events.missed + routines.missed;
  const total = done + missed;
  return { year: y, done, missed, pct: total ? (done / total) * 100 : 0, events, routines, best };
}
