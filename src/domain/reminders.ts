// Reminder (spec §5.11), persis atOf/fmtCD/whenTxt/freqTxt/nextRem/remSub mockup. "now" eksplisit.
import type { Reminder, ReminderLike, RoutineReminder, Settings } from './types';
import { DN } from './constants';
import { addD, fmtMD, fmtWd, mid, pad } from './dates';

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
  return b ? 'Next \u00b7 ' + b.title + ' \u00b7 in ' + fmtCD(b.at.getTime() - now.getTime()) : 'No upcoming reminders';
}

/** Kelompok halaman Reminders (viewRem): upcoming terdekat dulu, routines, passed terbaru dulu. */
export function groupReminders(rem: Reminder[], now: Date): { upcoming: Reminder[]; routines: Reminder[]; passed: Reminder[] } {
  const ev = rem.filter((r) => r.kind === 'event');
  const ms = (r: Reminder) => {
    const a = atOf(r, now);
    return a ? a.getTime() : NaN;
  };
  const by = (a: Reminder, b: Reminder) => ms(a) - ms(b);
  const upcoming = ev.filter((r) => {
    const a = atOf(r, now);
    return !!a && a > now;
  }).sort(by);
  const passed = ev.filter((r) => {
    const a = atOf(r, now);
    return !a || a <= now;
  }).sort(by).reverse();
  const routines = rem.filter((r) => r.kind !== 'event');
  return { upcoming, routines, passed };
}
