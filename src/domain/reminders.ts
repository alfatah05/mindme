// Reminder (spec §5.11), persis atOf/fmtCD/whenTxt/freqTxt/nextRem/remSub mockup. "now" eksplisit.
import type { EventReminder, Reminder, ReminderLike, RoutineReminder, Settings } from './types';
import { DN } from './constants';
import { addD, dowMon, fmtMD, fmtWd, mid, pad, tk } from './dates';

/** Kemunculan berikutnya. Event: tanggal+jam (boleh lampau). Routine: berikutnya > now, atau null. */
export function atOf(r: ReminderLike, now: Date): Date | null {
  const p = (r.time || '00:00').split(':');
  const H = +p[0];
  const M = +p[1];
  const t = mid(now);
  if (r.kind === 'event') {
    const q = (r.date || '').split('-');
    return q.length === 3 ? new Date(+q[0], +q[1] - 1, +q[2], H, M) : null;
  }
  if (r.freq === 'monthly') {
    for (let i = 0; i < 3; i++) {
      const y = t.getFullYear();
      const m = t.getMonth() + i;
      const dim = new Date(y, m + 1, 0).getDate();
      const at = new Date(y, m, Math.min(r.dom || 1, dim), H, M);
      if (at > now) return at;
    }
    return null;
  }
  for (let i = 0; i < 8; i++) {
    const d = addD(t, i);
    if (r.freq === 'weekly' && (r.days || []).indexOf((d.getDay() + 6) % 7) < 0) continue;
    const at = new Date(d.getFullYear(), d.getMonth(), d.getDate(), H, M);
    if (at > now) return at;
  }
  return null;
}

/** Countdown: ≥1 hari "{d}d {h}h", ≥1 jam "{h}h {m}m", lainnya "{m}m" (min 1m), ≤0 "Passed". */
export function fmtCD(ms: number): string {
  if (ms <= 0) return 'Passed';
  let m = Math.floor(ms / 6e4);
  const d = Math.floor(m / 1440);
  const h = Math.floor((m % 1440) / 60);
  m = m % 60;
  return d ? d + 'd ' + h + 'h' : h ? h + 'h ' + m + 'm' : (m || 1) + 'm';
}

/** "Today · 15:30", "Tomorrow · 10:00", "Thu, Dec 17 · 19:00". */
export function whenTxt(at: Date, now: Date): string {
  const n = Math.round((mid(at).getTime() - mid(now).getTime()) / 864e5);
  return (n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : fmtWd.format(at) + ', ' + fmtMD.format(at)) + ' \u00b7 ' + pad(at.getHours()) + ':' + pad(at.getMinutes());
}

/** "Every day", "Monthly · day 1", "Mon, Tue, Sat". */
export function freqTxt(r: Pick<RoutineReminder, 'freq' | 'days' | 'dom'>): string {
  return r.freq === 'daily'
    ? 'Every day'
    : r.freq === 'monthly'
      ? 'Monthly \u00b7 day ' + r.dom
      : r.days.length === 7
        ? 'Every day'
        : r.days.map((i) => DN[i]).join(', ');
}

export interface NextRem {
  title: string;
  at: Date;
}

/** Reminder aktif terdekat (event + routine on + Daily check-in dari settings). */
export function nextRem(rem: Reminder[], set: Settings, now: Date): NextRem | null {
  let best: NextRem | null = null;
  const list: { title: string; at: Date | null }[] = rem
    .filter((r) => r.kind === 'event' || r.on)
    .map((r) => ({ title: r.title, at: atOf(r, now) }));
  if (set.reminder && set.time) list.push({ title: 'Daily check-in', at: atOf({ kind: 'routine', freq: 'daily', time: set.time }, now) });
  list.forEach((x) => {
    if (x.at && x.at > now && (!best || x.at < best.at)) best = { title: x.title, at: x.at };
  });
  return best;
}

/** "Next · {title} · in {cd}" atau "No upcoming reminders". */
export function remSub(rem: Reminder[], set: Settings, now: Date): string {
  const b = nextRem(rem, set, now);
  return b ? 'Next \u00b7 ' + b.title + ' · in ' + fmtCD(b.at.getTime() - now.getTime()) : 'No upcoming reminders';
}

/** Tombol Done bertahan selama ini setelah waktu reminder; lewat dari itu = Missed. */
export const CONFIRM_MS = 60 * 60 * 1000;
/** Kartu di section Passed hilang sekian lama setelah masuk Passed (Done = saat dikonfirmasi, Missed = saat jendela Done habis). */
export const PASSED_TTL_MS = 24 * 60 * 60 * 1000;
/** Kemunculan routine yang dicek ke belakang untuk Passed: TTL + jendela Done + 1 jam cadangan. */
const PASSED_LOOKBACK_MS = PASSED_TTL_MS + CONFIRM_MS + 60 * 60 * 1000;
/** Catatan Done routine disimpan selama ini (hari); dipakai juga Recap, jadi cukup panjang untuk melihat tahun lalu. */
export const DONE_KEEP_DAYS = 800;
/** Maksimum kartu di section Passed. */
const PASSED_MAX = 30;

export const isEvent = (r: Reminder): r is EventReminder => r.kind === 'event';

/** upcoming: belum waktunya · confirm: tombol Done terbuka · done / missed: sudah selesai (masuk Passed). */
export type EventPhase = 'upcoming' | 'confirm' | 'done' | 'missed';

export function eventPhase(r: EventReminder, now: Date): EventPhase {
  if (r.doneAt) return 'done';
  const at = atOf(r, now);
  if (!at) return 'missed';
  const t = now.getTime();
  if (t < at.getTime()) return 'upcoming';
  if (t < at.getTime() + CONFIRM_MS) return 'confirm';
  return 'missed';
}

/** Semua kemunculan routine di antara from..to (inklusif), urut naik. */
export function occurrencesIn(r: RoutineReminder, from: Date, to: Date): Date[] {
  const p = (r.time || '00:00').split(':');
  const H = +p[0];
  const M = +p[1];
  const out: Date[] = [];
  for (let d = mid(from); d.getTime() <= to.getTime(); d = addD(d, 1)) {
    if (r.freq === 'weekly') {
      if ((r.days || []).indexOf(dowMon(d)) < 0) continue;
    } else if (r.freq === 'monthly') {
      const dim = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      if (d.getDate() !== Math.min(r.dom || 1, dim)) continue;
    }
    const at = new Date(d.getFullYear(), d.getMonth(), d.getDate(), H, M);
    if (at >= from && at <= to) out.push(at);
  }
  return out;
}

/** Kemunculan routine yang tombol Done-nya sedang terbuka (waktu lewat < 1 jam, belum Done), atau null. */
export function openOccurrence(r: RoutineReminder, now: Date): Date | null {
  if (!r.on) return null;
  const t = now.getTime();
  const since = r.since ?? 0;
  const occ = occurrencesIn(r, new Date(t - CONFIRM_MS), now);
  for (let i = occ.length - 1; i >= 0; i--) {
    const at = occ[i];
    if (at.getTime() <= t - CONFIRM_MS || at.getTime() < since) continue;
    if (r.done && r.done[tk(at)]) continue;
    return at;
  }
  return null;
}

/**
 * Reminder dalam jendela konfirmasi 1 jam (tombol Done terbuka).
 * Warna dari kejadian paling baru (untuk dot di ikon navbar).
 */
export function pendingConfirm(rem: Reminder[], now: Date): { color: string; at: Date } | null {
  let best: { color: string; at: Date } | null = null;
  for (const r of rem) {
    if (isEvent(r)) {
      if (eventPhase(r, now) !== 'confirm') continue;
      const at = atOf(r, now);
      if (!at) continue;
      if (!best || at.getTime() > best.at.getTime()) best = { color: r.color, at };
    } else {
      const at = openOccurrence(r, now);
      if (!at) continue;
      if (!best || at.getTime() > best.at.getTime()) best = { color: r.color, at };
    }
  }
  return best;
}

export interface PassedItem {
  /** unik per kartu: id event, atau "{id}:{tanggal}" untuk kemunculan routine */
  key: string;
  r: Reminder;
  at: Date;
  status: 'done' | 'missed';
}

/**
 * Isi section Passed, terbaru dulu: event yang selesai (Done / jendela 1 jam habis) dan kemunculan routine
 * yang sudah Done atau terlewat. Routine off atau kemunculan sebelum `since` tidak dihitung Missed.
 * Kartu hilang dari Passed 24 jam setelah masuk (data tetap tersimpan untuk Recap).
 */
export function passedItems(rem: Reminder[], now: Date, max: number = PASSED_MAX): PassedItem[] {
  const t = now.getTime();
  const out: PassedItem[] = [];
  const fresh = (enteredAt: number) => t - enteredAt < PASSED_TTL_MS;
  for (const r of rem) {
    if (isEvent(r)) {
      const ph = eventPhase(r, now);
      const at = atOf(r, now);
      if (!at || (ph !== 'done' && ph !== 'missed')) continue;
      const entered = ph === 'done' ? (r.doneAt as number) : at.getTime() + CONFIRM_MS;
      if (fresh(entered)) out.push({ key: r.id, r, at, status: ph });
      continue;
    }
    const since = r.since ?? t;
    for (const at of occurrencesIn(r, new Date(t - PASSED_LOOKBACK_MS), now)) {
      const k = tk(at);
      const doneTs = r.done && r.done[k];
      if (doneTs) {
        if (fresh(doneTs)) out.push({ key: r.id + ':' + k, r, at, status: 'done' });
      } else if (r.on && at.getTime() >= since && at.getTime() + CONFIRM_MS <= t && fresh(at.getTime() + CONFIRM_MS)) {
        out.push({ key: r.id + ':' + k, r, at, status: 'missed' });
      }
    }
  }
  out.sort((a, b) => b.at.getTime() - a.at.getTime());
  return out.slice(0, max);
}

/** Kelompok halaman Reminders: upcoming (termasuk yang tombol Done-nya terbuka), routines, passed terbaru dulu. */
export function groupReminders(rem: Reminder[], now: Date): { upcoming: Reminder[]; routines: Reminder[]; passed: PassedItem[] } {
  const ms = (r: Reminder) => {
    const a = atOf(r, now);
    return a ? a.getTime() : NaN;
  };
  const upcoming = rem
    .filter((r) => {
      if (!isEvent(r)) return false;
      const ph = eventPhase(r, now);
      return ph === 'upcoming' || ph === 'confirm';
    })
    .sort((a, b) => ms(a) - ms(b));
  const routines = rem.filter((r) => r.kind !== 'event');
  return { upcoming, routines, passed: passedItems(rem, now) };
}

/** Tanda fase semua reminder; berubah hanya saat ada kartu yang pindah keadaan (countdown → Done → Passed). */
export function phaseSig(rem: Reminder[], now: Date): string {
  const phases = rem.map((r) => r.id + ':' + (isEvent(r) ? eventPhase(r, now) : openOccurrence(r, now) ? 'open' : '-')).join('|');
  // Kartu Passed yang kedaluwarsa (24 jam) juga mengubah tampilan.
  return phases + '#' + passedItems(rem, now).map((p) => p.key + p.status).join(',');
}
