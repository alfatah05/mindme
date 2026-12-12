import { describe, expect, it } from 'vitest';
import type { Reminder, Settings } from '../types';
import { atOf, fmtCD, freqTxt, groupReminders, nextRem, remSub, whenTxt } from '../reminders';

const NOW = new Date(2026, 11, 12, 10, 0); // Sab 12 Des 2026 10:00
const at = (r: Parameters<typeof atOf>[0], now = NOW) => atOf(r, now);

describe('atOf', () => {
  it('event: tanggal + jam, boleh lampau', () => {
    expect(at({ kind: 'event', date: '2026-12-11', time: '15:30' })).toEqual(new Date(2026, 11, 11, 15, 30));
    expect(at({ kind: 'event', date: '', time: '15:30' })).toBeNull();
  });
  it('daily: hari ini bila belum lewat, kalau tidak besok', () => {
    expect(at({ kind: 'routine', freq: 'daily', time: '12:30' })).toEqual(new Date(2026, 11, 12, 12, 30));
    expect(at({ kind: 'routine', freq: 'daily', time: '10:00' })).toEqual(new Date(2026, 11, 13, 10, 0));
    expect(at({ kind: 'routine', freq: 'daily', time: '09:00' })).toEqual(new Date(2026, 11, 13, 9, 0));
  });
  it('weekly: hari terdekat yang dipilih (0 = Senin)', () => {
    expect(at({ kind: 'routine', freq: 'weekly', time: '07:30', days: [0, 1, 2, 3, 4, 5] })).toEqual(new Date(2026, 11, 14, 7, 30));
    expect(at({ kind: 'routine', freq: 'weekly', time: '18:00', days: [6] })).toEqual(new Date(2026, 11, 13, 18, 0));
    expect(at({ kind: 'routine', freq: 'weekly', time: '09:00', days: [5] })).toEqual(new Date(2026, 11, 19, 9, 0));
    expect(at({ kind: 'routine', freq: 'weekly', time: '11:00', days: [5] })).toEqual(new Date(2026, 11, 12, 11, 0));
    expect(at({ kind: 'routine', freq: 'weekly', time: '11:00', days: [] })).toBeNull();
  });
  it('monthly: bulan ini bila belum lewat, kalau tidak bulan depan', () => {
    expect(at({ kind: 'routine', freq: 'monthly', time: '09:00', dom: 1 })).toEqual(new Date(2027, 0, 1, 9, 0));
    expect(at({ kind: 'routine', freq: 'monthly', time: '09:00', dom: 20 })).toEqual(new Date(2026, 11, 20, 9, 0));
  });
  it('monthly 31 dijepit ke 30 dan 28', () => {
    const r = { kind: 'routine' as const, freq: 'monthly' as const, time: '09:00', dom: 31 };
    expect(at(r, new Date(2026, 10, 5))).toEqual(new Date(2026, 10, 30, 9, 0));
    expect(at(r, new Date(2026, 1, 5))).toEqual(new Date(2026, 1, 28, 9, 0));
    expect(at(r, new Date(2028, 1, 5))).toEqual(new Date(2028, 1, 29, 9, 0));
    expect(at(r, new Date(2026, 0, 31, 10))).toEqual(new Date(2026, 1, 28, 9, 0));
  });
});

describe('fmtCD', () => {
  it('semua cabang', () => {
    expect(fmtCD(0)).toBe('Passed');
    expect(fmtCD(-5)).toBe('Passed');
    expect(fmtCD(1)).toBe('1m');
    expect(fmtCD(59_999)).toBe('1m');
    expect(fmtCD(5 * 6e4)).toBe('5m');
    expect(fmtCD(60 * 6e4)).toBe('1h 0m');
    expect(fmtCD(71 * 6e4)).toBe('1h 11m');
    expect(fmtCD(1440 * 6e4)).toBe('1d 0h');
    expect(fmtCD((2 * 1440 + 3 * 60 + 15) * 6e4)).toBe('2d 3h');
  });
});

describe('teks', () => {
  it('whenTxt', () => {
    expect(whenTxt(new Date(2026, 11, 12, 15, 30), NOW)).toBe('Today \u00b7 15:30');
    expect(whenTxt(new Date(2026, 11, 13, 9, 5), NOW)).toBe('Tomorrow \u00b7 09:05');
    expect(whenTxt(new Date(2026, 11, 17, 19, 0), NOW)).toBe('Thu, Dec 17 \u00b7 19:00');
  });
  it('freqTxt', () => {
    expect(freqTxt({ freq: 'daily', days: [], dom: 1 })).toBe('Every day');
    expect(freqTxt({ freq: 'monthly', days: [0], dom: 15 })).toBe('Monthly \u00b7 day 15');
    expect(freqTxt({ freq: 'weekly', days: [0, 1, 2, 3, 4, 5, 6], dom: 1 })).toBe('Every day');
    expect(freqTxt({ freq: 'weekly', days: [0, 2, 6], dom: 1 })).toBe('Mon, Wed, Sun');
  });
});

describe('nextRem / remSub / groupReminders', () => {
  const rem: Reminder[] = [
    { id: 'r0', kind: 'event', title: 'Past', date: '2026-12-11', time: '15:30', color: '#fff', on: true },
    { id: 'r1', kind: 'event', title: 'Dentist', date: '2026-12-14', time: '10:00', color: '#fff', on: true },
    { id: 'r2', kind: 'event', title: 'Soon', date: '2026-12-12', time: '11:11', color: '#fff', on: true },
    { id: 'r3', kind: 'routine', title: 'Off one', freq: 'daily', time: '10:30', days: [], dom: 1, color: '#fff', on: false },
    { id: 'r4', kind: 'routine', title: 'Water', freq: 'daily', time: '12:30', days: [], dom: 1, color: '#fff', on: true },
  ];
  const set: Settings = { reminder: true, time: '10:05', haptics: true };
  it('daily check-in ikut dan routine off diabaikan', () => {
    expect(nextRem(rem, set, NOW)?.title).toBe('Daily check-in');
    expect(remSub(rem, set, NOW)).toBe('Next \u00b7 Daily check-in \u00b7 in 5m');
    expect(remSub(rem, { ...set, reminder: false }, NOW)).toBe('Next \u00b7 Soon \u00b7 in 1h 11m');
    expect(remSub([], { ...set, reminder: false }, NOW)).toBe('No upcoming reminders');
  });
  it('kelompok', () => {
    const g = groupReminders(rem, NOW);
    expect(g.upcoming.map((r) => r.id)).toEqual(['r2', 'r1']);
    expect(g.passed.map((r) => r.id)).toEqual(['r0']);
    expect(g.routines.map((r) => r.id)).toEqual(['r3', 'r4']);
  });
});
