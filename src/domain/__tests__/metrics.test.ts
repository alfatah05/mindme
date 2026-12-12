import { describe, expect, it } from 'vitest';
import type { Habit } from '../types';
import { addD, parseK, tk } from '../dates';
import { bestStreak, cnt, eachDay, habitsActiveOn, isDone, isPartial, monthGoal, rateRange, ratioDay, streak, total } from '../metrics';
import { sortHabits } from '../habitSort';

const T0 = new Date(2026, 11, 12); // Sab 12 Des 2026
const k = (n: number) => tk(addD(T0, n));
const mk = (id: string, target: number, offs: number[], val?: number): Habit => ({
  id, name: id, icon: 'run', color: '#FF7A1A', target,
  log: Object.fromEntries(offs.map((o) => [k(o), val ?? target])),
});

describe('cnt / isDone / isPartial', () => {
  const h = mk('a', 2, [0], 1);
  it('target>1 sebagian', () => {
    expect(cnt(h, T0)).toBe(1);
    expect(isDone(h, T0)).toBe(false);
    expect(isPartial(h, T0)).toBe(true);
  });
  it('target>1 selesai', () => {
    const h2 = mk('b', 2, [0], 2);
    expect(isDone(h2, k(0))).toBe(true);
    expect(isPartial(h2, k(0))).toBe(false);
  });
  it('kosong', () => {
    expect(cnt(h, k(-1))).toBe(0);
    expect(isPartial(h, k(-1))).toBe(false);
  });
});

describe('streak', () => {
  it('hari ini belum selesai tidak memutus streak', () => {
    expect(streak(mk('a', 1, [-1, -2, -3]), T0)).toBe(3);
  });
  it('hari ini selesai ikut dihitung', () => {
    expect(streak(mk('a', 1, [0, -1, -2, -3]), T0)).toBe(4);
  });
  it('kemarin kosong = 0 walau ada riwayat', () => {
    expect(streak(mk('a', 1, [-2, -3]), T0)).toBe(0);
  });
  it('hari ini sebagian (target 2) tidak memutus', () => {
    const h = mk('a', 2, [-1, -2]);
    h.log[k(0)] = 1;
    expect(streak(h, T0)).toBe(2);
  });
  it('hari sebagian di tengah memutus', () => {
    const h = mk('a', 2, [-1, -3]);
    h.log[k(-2)] = 1;
    expect(streak(h, T0)).toBe(1);
  });
});

describe('bestStreak', () => {
  it('run terpanjang', () => {
    expect(bestStreak(mk('a', 1, [-20, -19, -18, -17, -10, -9, 0]), T0)).toBe(4);
  });
  it('tanpa log = 0', () => {
    expect(bestStreak(mk('a', 1, []), T0)).toBe(0);
  });
  it('run yang sampai hari ini', () => {
    expect(bestStreak(mk('a', 1, [-30, -2, -1, 0]), T0)).toBe(3);
  });
  it('log hari depan diabaikan', () => {
    expect(bestStreak(mk('a', 1, [1, 2, 3, 4, 5, -1]), T0)).toBe(1);
  });
});

describe('total / ratioDay / rateRange / eachDay / monthGoal', () => {
  it('total menjumlah count', () => {
    const h = mk('a', 3, [0, -1], 2);
    expect(total(h)).toBe(4);
  });
  it('ratioDay', () => {
    const hs = [mk('a', 1, [0]), mk('b', 2, [0], 1), mk('c', 1, [0]), mk('d', 1, [])];
    expect(ratioDay(hs, T0)).toBe(0.5);
    expect(ratioDay([], T0)).toBe(0);
    expect(habitsActiveOn(hs, T0)).toHaveLength(4);
  });
  it('rateRange 30 hari termasuk hari ini', () => {
    expect(rateRange(mk('a', 1, [0, -29, -30]), 30, T0)).toBeCloseTo(2 / 30);
  });
  it('eachDay dipotong di hari ini', () => {
    const out: string[] = [];
    eachDay(addD(T0, -2), addD(T0, 3), T0, (d) => out.push(tk(d)));
    expect(out).toEqual([k(-2), k(-1), k(0)]);
  });
  it('monthGoal memakai bulan penuh', () => {
    const g = monthGoal(mk('a', 1, [0, -1, -11, -12]), T0); // -12 = 30 Nov
    expect(g).toEqual({ done: 3, days: 31, pct: 10 });
  });
});

describe('sortHabits', () => {
  const a = mk('a', 1, [-1]);
  const b = mk('b', 1, [0, -1, -2]);
  const c = mk('c', 1, [0]);
  it('default mempertahankan urutan', () => {
    expect(sortHabits([a, b, c], 'default', T0, T0).map((h) => h.id)).toEqual(['a', 'b', 'c']);
  });
  it('streak menurun', () => {
    expect(sortHabits([a, b, c], 'streak', T0, T0).map((h) => h.id)).toEqual(['b', 'a', 'c']);
  });
  it('todo: belum selesai dulu, stabil', () => {
    expect(sortHabits([b, a, c], 'todo', T0, T0).map((h) => h.id)).toEqual(['a', 'b', 'c']);
    expect(sortHabits([b, a, c], 'todo', addD(T0, -1), T0).map((h) => h.id)).toEqual(['c', 'b', 'a']);
  });
});

describe('dates', () => {
  it('tk/parseK bolak-balik', () => {
    expect(tk(parseK('2026-03-01'))).toBe('2026-03-01');
    expect(tk(addD(parseK('2026-03-01'), -1))).toBe('2026-02-28');
  });
});
