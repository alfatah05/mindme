import { describe, expect, it } from 'vitest';
import type { Habit } from '../types';
import { addD, tk } from '../dates';
import { avgRange, byHabit, chartGeometry, lerpC, periodFor, points, rateNote, sumRange, valColor, xLabel } from '../analyze';

const T0 = new Date(2026, 11, 12); // Sabtu
const mk = (id: string, offs: number[], target = 1): Habit => ({
  id, name: id, icon: 'run', color: '#fff', target,
  log: Object.fromEntries(offs.map((o) => [tk(addD(T0, o)), target])),
});

describe('periodFor', () => {
  it('week = Senin–Minggu', () => {
    const p = periodFor('week', 0, T0);
    expect(tk(p.s)).toBe('2026-12-07');
    expect(p.s.getDay()).toBe(1);
    expect(tk(p.e)).toBe('2026-12-13');
    expect(p.n).toBe(7);
    expect(p.label).toBe('DEC 7-13');
  });
  it('week hari Minggu masih minggu yang sama', () => {
    expect(tk(periodFor('week', 0, new Date(2026, 11, 13)).s)).toBe('2026-12-07');
  });
  it('week offset dan label lintas bulan', () => {
    const p = periodFor('week', 2, T0);
    expect(tk(p.s)).toBe('2026-11-23');
    expect(periodFor('week', 1, T0).label).toBe('NOV 30-DEC 6');
  });
  it('month + offset', () => {
    const p = periodFor('month', 0, T0);
    expect([tk(p.s), tk(p.e), p.n, p.label]).toEqual(['2026-12-01', '2026-12-31', 31, 'DECEMBER 2026']);
    const q = periodFor('month', 10, T0);
    expect([tk(q.s), tk(q.e), q.n]).toEqual(['2026-02-01', '2026-02-28', 28]);
    expect(periodFor('month', 12, T0).label).toBe('DECEMBER 2025');
  });
  it('year + offset', () => {
    const p = periodFor('year', 1, T0);
    expect([tk(p.s), tk(p.e), p.n, p.label]).toEqual(['2025-01-01', '2025-12-31', 12, '2025']);
  });
});

describe('points', () => {
  const hs = [mk('a', [0, -1, -5]), mk('b', [-1])];
  it('week: hari depan null', () => {
    const p = periodFor('week', 0, T0);
    expect(points(hs, p, 'week', T0)).toEqual([50, 0, 0, 0, 100, 50, null]);
  });
  it('month: titik setelah hari ini null', () => {
    const pts = points(hs, periodFor('month', 0, T0), 'month', T0);
    expect(pts).toHaveLength(31);
    expect(pts[11]).toBe(50);
    expect(pts[12]).toBeNull();
    expect(pts[30]).toBeNull();
  });
  it('year: rata-rata bulanan, bulan depan null', () => {
    const pts = points(hs, periodFor('year', 0, T0), 'year', T0);
    expect(pts).toHaveLength(12);
    expect(pts[11]).toBeCloseTo(((0.5 + 1 + 0.5) / 12) * 100);
    expect(pts[10]).toBe(0);
    const next = points(hs, periodFor('year', 0, new Date(2026, 5, 15)), 'year', new Date(2026, 5, 15));
    expect(next[6]).toBeNull();
    expect(next[5]).toBe(0);
  });
});

describe('sumRange / avgRange / byHabit', () => {
  const hs = [mk('a', [0, -1, -5]), mk('b', [-1], 2)];
  const p = periodFor('week', 0, T0);
  it('sumRange menjumlah count, hari depan diabaikan', () => {
    hs[0].log[tk(addD(T0, 1))] = 1;
    expect(sumRange(hs, p, T0)).toBe(3 + 2);
  });
  it('avgRange atas hari yang dihitung saja (6 hari)', () => {
    expect(avgRange(hs, p, T0)).toBeCloseTo((0.5 + 1 + 0.5) / 6);
    expect(avgRange(hs, periodFor('week', -1, T0), T0)).toBe(0);
  });
  it('byHabit', () => {
    expect(byHabit(hs, p, T0).map((r) => r.pc)).toEqual([50, 17]);
  });
  it('rateNote', () => {
    expect([rateNote(75), rateNote(74.9), rateNote(50), rateNote(10)]).toEqual(['Strong', 'Steady', 'Steady', 'Room to grow']);
  });
});

describe('warna dan label', () => {
  it('lerpC / valColor', () => {
    expect(lerpC('#000000', '#ffffff', 0.5)).toBe('rgb(128,128,128)');
    expect(valColor(0)).toBe('rgb(95,168,200)');
    expect(valColor(50)).toBe('rgb(182,224,74)');
    expect(valColor(100)).toBe('rgb(255,198,26)');
    expect(valColor(150)).toBe('rgb(255,198,26)');
  });
  it('xLabel', () => {
    const m = periodFor('month', 0, T0);
    const labels = Array.from({ length: m.n }, (_, i) => xLabel(i, m, 'month')).filter(Boolean);
    expect(labels).toEqual(['1', '6', '11', '16', '21', '26', '31']);
    const feb = periodFor('month', 10, T0);
    expect(xLabel(27, feb, 'month')).toBe(''); // 27%5=2: terlalu dekat label 26, disembunyikan (perilaku mockup)
    expect(xLabel(25, feb, 'month')).toBe('26');
    const nov = periodFor('month', 1, T0); // 30 hari: i=29, 29%5=4 → tampil
    expect(xLabel(29, nov, 'month')).toBe('30');
    expect(xLabel(0, periodFor('week', 0, T0), 'week')).toBe('Dec 7');
    expect(xLabel(11, periodFor('year', 0, T0), 'year')).toBe('Dec');
  });
});

describe('chartGeometry', () => {
  const p = periodFor('week', 0, T0);
  it('grid, garis vertikal, titik', () => {
    const g = chartGeometry([50, 0, 0, 0, 100, 50, null], p, 'week', 4);
    expect(g.grid.map((x) => x.y)).toEqual([220, 168.5, 117, 65.5, 14]);
    expect(g.vlines).toHaveLength(7);
    expect(g.dots).toHaveLength(6);
    expect(g.dots[0]).toMatchObject({ x: 34, y: 117, r: 5.5, strokeWidth: 3 });
    expect(g.dots[4]).toMatchObject({ sel: true, r: 7, strokeWidth: 4 });
    expect(g.d.startsWith('M34 117 C')).toBe(true);
    expect((g.d.match(/C/g) || []).length).toBe(5);
  });
  it('satu titik = tanpa path', () => {
    const g = chartGeometry([50, null, null, null, null, null, null], p, 'week', null);
    expect(g.d).toBe('');
    expect(g.dots).toHaveLength(1);
  });
  it('titik kecil bila n>14', () => {
    const m = periodFor('month', 0, T0);
    const g = chartGeometry(new Array(m.n).fill(10), m, 'month', null);
    expect(g.dots[0]).toMatchObject({ r: 3.2, strokeWidth: 2 });
    expect(g.vlines).toHaveLength(0);
  });
});
