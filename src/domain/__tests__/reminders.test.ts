import { describe, expect, it } from 'vitest';
import type { EventReminder, Reminder, RoutineReminder, Settings } from '../types';
import { CONFIRM_MS, atOf, eventPhase, fmtCD, freqTxt, groupReminders, nextRem, occurrencesIn, openOccurrence, passedItems, phaseSig, remSub, whenTxt } from '../reminders';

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
    expect(g.passed.map((p) => p.r.id)).toEqual(['r0']);
    expect(g.passed[0].status).toBe('missed');
    expect(g.routines.map((r) => r.id)).toEqual(['r3', 'r4']);
  });
});

const ev = (date: string, time: string, extra: Partial<EventReminder> = {}): EventReminder => ({ id: 'e', kind: 'event', title: 'E', date, time, color: '#fff', on: true, ...extra });
const ro = (extra: Partial<RoutineReminder> = {}): RoutineReminder => ({ id: 'q', kind: 'routine', title: 'Q', freq: 'daily', time: '09:00', days: [], dom: 1, color: '#fff', on: true, since: 0, ...extra });

describe('eventPhase', () => {
  it('upcoming → confirm (tepat di waktunya) → missed setelah 1 jam; done mengalahkan semuanya', () => {
    const e = ev('2026-12-12', '10:00');
    expect(eventPhase(e, new Date(2026, 11, 12, 9, 59))).toBe('upcoming');
    expect(eventPhase(e, new Date(2026, 11, 12, 10, 0))).toBe('confirm');
    expect(eventPhase(e, new Date(2026, 11, 12, 10, 59))).toBe('confirm');
    expect(eventPhase(e, new Date(2026, 11, 12, 11, 0))).toBe('missed');
    expect(eventPhase(ev('2026-12-12', '10:00', { doneAt: 1 }), new Date(2026, 11, 12, 10, 30))).toBe('done');
    expect(CONFIRM_MS).toBe(3_600_000);
  });
});

describe('occurrencesIn', () => {
  it('daily, weekly, monthly (dijepit ke akhir bulan)', () => {
    const from = new Date(2026, 11, 10, 0, 0);
    const to = new Date(2026, 11, 12, 10, 0);
    expect(occurrencesIn(ro(), from, to)).toEqual([new Date(2026, 11, 10, 9, 0), new Date(2026, 11, 11, 9, 0), new Date(2026, 11, 12, 9, 0)]);
    // Kamis 10 Des = 3, Jumat = 4, Sabtu = 5
    expect(occurrencesIn(ro({ freq: 'weekly', days: [4] }), from, to)).toEqual([new Date(2026, 11, 11, 9, 0)]);
    expect(occurrencesIn(ro({ freq: 'monthly', dom: 31 }), new Date(2026, 10, 1), new Date(2026, 11, 31, 23, 0))).toEqual([new Date(2026, 10, 30, 9, 0), new Date(2026, 11, 31, 9, 0)]);
  });
});

describe('openOccurrence', () => {
  const now = new Date(2026, 11, 12, 10, 0);
  it('terbuka sampai tepat 1 jam, hilang setelah Done / off / sebelum since', () => {
    expect(openOccurrence(ro({ time: '09:30' }), now)).toEqual(new Date(2026, 11, 12, 9, 30));
    expect(openOccurrence(ro({ time: '10:00' }), now)).toEqual(new Date(2026, 11, 12, 10, 0));
    expect(openOccurrence(ro({ time: '09:00' }), now)).toBeNull();
    expect(openOccurrence(ro({ time: '10:30' }), now)).toBeNull();
    expect(openOccurrence(ro({ time: '09:30', done: { '2026-12-12': 1 } }), now)).toBeNull();
    expect(openOccurrence(ro({ time: '09:30', on: false }), now)).toBeNull();
    expect(openOccurrence(ro({ time: '09:30', since: +new Date(2026, 11, 12, 9, 45) }), now)).toBeNull();
  });
});

describe('passedItems', () => {
  const now = new Date(2026, 11, 12, 10, 0);
  it('event: Done dan Missed; routine: per kemunculan, terbaru dulu', () => {
    const rem: Reminder[] = [
      ev('2026-12-12', '06:00', { id: 'a', doneAt: +new Date(2026, 11, 12, 6, 10) }),
      ev('2026-12-12', '09:30', { id: 'b' }), // masih dalam jendela 1 jam → belum Passed
      ev('2026-12-12', '08:00', { id: 'c' }),
      ro({ id: 'd', since: +new Date(2026, 11, 10, 12, 0), done: { '2026-12-12': +new Date(2026, 11, 12, 9, 5) } }),
    ];
    const got = passedItems(rem, now).map((p) => p.key + ':' + p.status);
    expect(got).toEqual(['d:2026-12-12:done', 'c:missed', 'a:done']);
  });
  it('routine off atau tanpa since tidak menghasilkan Missed; yang sudah Done tetap tampil', () => {
    const off = ro({ id: 'o', on: false, done: { '2026-12-12': +new Date(2026, 11, 12, 9, 5) } });
    expect(passedItems([off], now).map((p) => p.status)).toEqual(['done']);
    const nosince = ro({ id: 'n' });
    delete (nosince as { since?: number }).since;
    expect(passedItems([nosince], now)).toEqual([]);
  });
  it('dibatasi jumlahnya', () => {
    const many = [1, 2, 3, 4, 5, 6].map((i) => ro({ id: 'q' + i, since: 0 }));
    expect(passedItems(many, now, 5)).toHaveLength(5);
  });
  it('kartu hilang 24 jam setelah masuk Passed (Missed: sejak jendela 1 jam habis; Done: sejak dikonfirmasi)', () => {
    const missed = ev('2026-12-11', '08:00', { id: 'm' }); // masuk Passed 11 Des 09:00
    expect(passedItems([missed], new Date(2026, 11, 12, 8, 59)).map((p) => p.key)).toEqual(['m']);
    expect(passedItems([missed], new Date(2026, 11, 12, 9, 0))).toEqual([]);
    const done = ev('2026-12-11', '08:00', { id: 'd', doneAt: +new Date(2026, 11, 11, 8, 30) });
    expect(passedItems([done], new Date(2026, 11, 12, 8, 29)).map((p) => p.key)).toEqual(['d']);
    expect(passedItems([done], new Date(2026, 11, 12, 8, 30))).toEqual([]);
    // routine: kemunculan kemarin 09:00 tanpa Done → Missed sejak 10:00, hilang 24 jam kemudian
    const r = ro({ id: 'z', since: 0 });
    expect(passedItems([r], new Date(2026, 11, 12, 9, 59)).map((p) => p.key)).toEqual(['z:2026-12-11']);
    expect(passedItems([r], new Date(2026, 11, 12, 10, 0)).map((p) => p.key)).toEqual(['z:2026-12-12']);
  });
});

describe('groupReminders + phaseSig dengan jendela Done', () => {
  const now = new Date(2026, 11, 12, 10, 20);
  const rem: Reminder[] = [ev('2026-12-12', '10:00', { id: 'w' }), ev('2026-12-12', '12:00', { id: 'f' }), ev('2026-12-12', '10:00', { id: 'x', doneAt: +new Date(2026, 11, 12, 10, 5) })];
  it('event yang tombol Done-nya terbuka tetap di upcoming (paling atas); yang Done langsung ke Passed', () => {
    const g = groupReminders(rem, now);
    expect(g.upcoming.map((r) => r.id)).toEqual(['w', 'f']);
    expect(g.passed.map((p) => p.key + ':' + p.status)).toEqual(['x:done']);
  });
  it('phaseSig berubah hanya saat ada fase yang berganti', () => {
    const a = phaseSig(rem, new Date(2026, 11, 12, 10, 20));
    expect(phaseSig(rem, new Date(2026, 11, 12, 10, 40))).toBe(a);
    expect(phaseSig(rem, new Date(2026, 11, 12, 11, 0))).not.toBe(a);
  });
});
