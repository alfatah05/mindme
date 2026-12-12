import { describe, expect, it } from 'vitest';
import type { Habit, MoodMap } from '../types';
import { addD, tk } from '../dates';
import { LV, recapColor, recapLevel, recapSummaryText, recapYear } from '../recap';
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
