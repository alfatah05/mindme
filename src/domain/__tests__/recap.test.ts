import { describe, expect, it } from 'vitest';
import type { Habit, MoodMap, Reminder } from '../types';
import { addD, tk } from '../dates';
import { LV, recapColor, recapLevel, recapSummaryText, recapYear, reminderRecapYear } from '../recap';
import { dialTicks, mix, moodOf, moodRecapYear, mouthPath } from '../mood';

const T0 = new Date(2026, 0, 10); // 10 Jan 2026
const mk = (id: string, offs: number[]): Habit => ({
  id, name: id, icon: 'run', color: '#fff', target: 1,
  log: Object.fromEntries(offs.map((o) => [tk(addD(T0, o)), 1])),
});

describe('recapColor', () => {
  it('batas 0 / .25 / .5 / .75', () => {
    expect(recapColor(0)).toBe(LV[0]);
    expect(recapColor(0.01)).toBe(LV[1]);
    expect(recapColor(0.25)).toBe(LV[1]);
    expect(recapColor(0.26)).toBe(LV[2]);
    expect(recapColor(0.5)).toBe(LV[2]);
    expect(recapColor(0.51)).toBe(LV[3]);
    expect(recapColor(0.75)).toBe(LV[3]);
    expect(recapColor(0.76)).toBe(LV[4]);
    expect(recapColor(1)).toBe(LV[4]);
    expect(recapLevel(-1)).toBe(0);
  });
});

describe('recapYear', () => {
  const hs = [mk('a', [0, -1, -2, -9, 2]), mk('b', [0, -2, -20])];
  const r = recapYear(hs, 2026, T0);
  it('sel setahun, hari depan fut', () => {
    expect(r.cells).toHaveLength(365);
    expect(r.cells[9]).toMatchObject({ key: '2026-01-10', fut: false, ratio: 1 });
    expect(r.cells[10].fut).toBe(true);
    expect(r.cells[10].color).toBe(LV[0]);
    expect(r.days).toBe(10);
  });
  it('perfect days, total, avg, best', () => {
    expect(r.perfect).toBe(2); // 8 & 10 Jan
    expect(r.total).toBe(6); // a: 10,9,8,1 Jan; b: 10,8 Jan (log hari depan & tahun lalu diabaikan)
    expect(r.avg).toBeCloseTo(((1 + 0.5 + 1 + 0.5) / 10) * 100);
    expect(r.best).toBe(3);
  });
  it('perfect butuh minimal satu habit', () => {
    expect(recapYear([], 2026, T0).perfect).toBe(0);
  });
  it('tahun lampau dihitung penuh, tahun kabisat 366', () => {
    expect(recapYear(hs, 2025, T0).days).toBe(365);
    expect(recapYear(hs, 2025, T0).total).toBe(1);
    expect(recapYear([], 2024, T0).cells).toHaveLength(366);
  });
  it('teks share', () => {
    expect(recapSummaryText(2026, 6, 30.4, 2)).toBe('My 2026 habit recap: 6 check-ins, 30% average completion, 2 perfect days.');
  });
});

describe('mood', () => {
  const mood: MoodMap = {
    [tk(T0)]: { v: 5, tags: [] },
    [tk(addD(T0, -1))]: { v: 4, tags: ['Calm'] },
    [tk(addD(T0, -2))]: { v: 4, tags: [] },
    [tk(addD(T0, 3))]: { v: 1, tags: [] },
  };
  it('moodOf', () => {
    expect(moodOf(mood, T0)).toBe(5);
    expect(moodOf(mood, '2020-01-01')).toBe(0);
  });
  it('mix', () => {
    expect(mix(1)).toBe('rgb(255,92,124)');
    expect(mix(5)).toBe('rgb(61,214,198)');
    expect(mix(4.5)).toBe('rgb(92,219,144)');
  });
  it('mouthPath dan dialTicks', () => {
    expect(mouthPath(3)).toBe('M36 65 Q50 65 64 65');
    expect(mouthPath(5)).toBe('M36 61 Q50 79 64 61');
    const t = dialTicks(3);
    expect(t).toHaveLength(33);
    const c = t.find((x) => Math.abs(x.x1 - 180) < 1e-9)!;
    expect(c).toMatchObject({ strokeWidth: 3.5, opacity: '1.000', stroke: mix(3), y1: 54 });
  });
  it('rekap tahunan', () => {
    const r = moodRecapYear(mood, 2026, T0);
    expect(r.n).toBe(3);
    expect(r.avg).toBeCloseTo(13 / 3);
    expect(r.avgName).toBe('Good');
    expect(r.counts).toEqual([0, 0, 0, 2, 1]);
    expect(r.rows.map((x) => x.pct)).toEqual([33, 67, 0, 0, 0]);
    expect(moodRecapYear({}, 2026, T0)).toMatchObject({ n: 0, avgColor: '#8E8E93', avgName: null });
  });
});

describe('reminderRecapYear', () => {
  const now = new Date(2026, 11, 12, 10, 0);
  const base = { color: '#fff', on: true };
  const rem: Reminder[] = [
    { ...base, id: 'e1', kind: 'event', title: 'A', date: '2026-12-10', time: '09:00', doneAt: +new Date(2026, 11, 10, 9, 5) }, // Done
    { ...base, id: 'e2', kind: 'event', title: 'B', date: '2026-12-11', time: '09:00' }, // Missed
    { ...base, id: 'e3', kind: 'event', title: 'C', date: '2026-12-12', time: '09:30' }, // jendela terbuka → belum dihitung
    { ...base, id: 'e4', kind: 'event', title: 'D', date: '2025-12-30', time: '09:00' }, // tahun lalu, Missed
    {
      ...base, id: 'r1', kind: 'routine', title: 'R', freq: 'daily', time: '08:00', days: [], dom: 1,
      since: +new Date(2026, 11, 10, 0, 0), done: { '2026-12-10': 1, '2026-12-12': 2 },
    },
  ];
  it('menghitung Done / Missed per jenis, persen tepat waktu, dan rentetan terbaik', () => {
    const R = reminderRecapYear(rem, 2026, now);
    expect(R.events).toEqual({ done: 1, missed: 1 });
    expect(R.routines).toEqual({ done: 2, missed: 1 });
    expect(R.done).toBe(3);
    expect(R.missed).toBe(2);
    expect(Math.round(R.pct)).toBe(60);
    expect(R.best).toBe(2);
  });
  it('tahun lain hanya menghitung miliknya; tanpa hasil → 0', () => {
    expect(reminderRecapYear(rem, 2025, now)).toMatchObject({ done: 0, missed: 1, pct: 0, best: 0 });
    expect(reminderRecapYear([], 2026, now)).toMatchObject({ done: 0, missed: 0, pct: 0, best: 0 });
  });
});
