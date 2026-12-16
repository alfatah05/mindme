import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import Dexie from 'dexie';
import { MindMeDB } from '../db';
import { bootstrap } from '../bootstrap';
import { fillLegacy, migrateLegacy } from '../migrateLegacy';
import { fresh, mulberry, seed } from '../seed';
import { tk } from '../../domain/dates';
import { STORAGE_KEY } from '../../domain/constants';
import type { Meta } from '../schema';

const NOW = new Date(2026, 11, 12, 8, 0);
let db: MindMeDB;
let n = 0;

beforeEach(() => {
  localStorage.clear();
  db = new MindMeDB('test-' + n++);
});
afterEach(async () => {
  db.close();
  await Dexie.delete(db.name);
});

describe('seed helpers (masih dipakai Reset to sample)', () => {
  it('mulberry deterministik', () => {
    const a = mulberry(11),
      b = mulberry(11);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
  it('6 habit, hari ini sesuai spec §9', () => {
    const hs = seed(NOW);
    expect(hs.map((h) => h.name)).toEqual(['Morning Run', 'Drink Water', 'Read 20 min', 'Meditate', 'No Sugar', 'Stretch']);
    const k = tk(NOW);
    expect(hs.map((h) => h.log[k] || 0)).toEqual([1, 2, 0, 0, 0, 1]);
  });
  it('fresh: 6 note, 3 folder, 7 reminder, profil kosong', () => {
    const d = fresh(NOW);
    expect(d.notes).toHaveLength(6);
    expect(d.folders.map((f) => f.name)).toEqual(['Personal', 'Work', 'Shared']);
    expect(d.rem.filter((r) => r.kind === 'event')).toHaveLength(3);
    expect(d.rem[0]).toMatchObject({ title: 'Team meeting', date: '2026-12-12', time: '09:11' });
    expect(d.mood[tk(NOW)]).toBeUndefined();
    expect(d.profile).toEqual({ name: '', img: '' });
    expect(d.set).toEqual({ reminder: true, time: '07:30', haptics: true });
  });
});

describe('bootstrap', () => {
  it('DB kosong → meta saja, tanpa sample data; reload tidak mengulang', async () => {
    expect(await bootstrap(db, NOW)).toEqual({ migrated: false, seeded: true });
    expect(await db.habits.count()).toBe(0);
    expect(await db.notes.count()).toBe(0);
    expect(await db.reminders.count()).toBe(0);
    const meta = await db.singletons.get('meta');
    expect(meta?.value).toMatchObject({ seededAt: NOW.getTime() });
    expect(await bootstrap(db, NOW)).toEqual({ migrated: false, seeded: false });
  });
  it('dua bootstrap bersamaan tetap satu meta', async () => {
    await Promise.all([bootstrap(db, NOW), bootstrap(db, NOW)]);
    expect(await db.habits.count()).toBe(0);
    const meta = await db.singletons.get('meta');
    const value = meta && meta.key === 'meta' ? (meta.value as Meta) : null;
    expect(value?.seededAt).toBeTruthy();
  });
});

describe('migrateLegacy', () => {
  const legacy = {
    habits: [{ id: 'h0', name: 'Old', icon: 'run', color: '#123456', target: 1, log: { '2026-12-10': 1 } }],
    set: { reminder: false, time: '06:00', haptics: false },
    rem: [{ id: 'x', label: 'Run time', time: '06:30', days: [0, 2], habit: 'h0', on: true }],
  };
  it('fillLegacy mengisi field hilang dan memigrasi reminder lama', () => {
    const d = fillLegacy(JSON.parse(JSON.stringify(legacy)), NOW);
    expect(d.rem[0]).toEqual({
      id: 'x',
      kind: 'routine',
      title: 'Run time',
      freq: 'weekly',
      time: '06:30',
      days: [0, 2],
      dom: 1,
      color: '#123456',
      on: true,
    });
    expect(d.rem.slice(1).map((r) => r.kind)).toEqual(['event', 'event', 'event']);
    expect(d.notes.find((x) => x.id === 'n1')?.folder).toBe('f0');
    expect(d.notes.find((x) => x.id === 'n5')?.folder).toBe('f1');
    expect(d.folders).toHaveLength(3);
    expect(d.profile).toEqual({ name: '', img: '' });
  });
  it('impor sekali, lalu tidak di-seed', async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(legacy));
    expect(await bootstrap(db, NOW)).toEqual({ migrated: true, seeded: false });
    expect((await db.habits.toArray()).map((h) => h.name)).toEqual(['Old']);
    expect(await db.logs.get(['h0', '2026-12-10'])).toMatchObject({ count: 1 });
    const s = await db.singletons.get('settings');
    expect(s?.value).toEqual(legacy.set);
    await db.habits.update('h0', { name: 'Renamed' });
    expect(await migrateLegacy(db, NOW)).toBe(false);
    expect((await db.habits.get('h0'))?.name).toBe('Renamed');
  });
  it('localStorage rusak → meta invalid, tanpa sample', async () => {
    localStorage.setItem(STORAGE_KEY, '{bad');
    expect(await bootstrap(db, NOW)).toEqual({ migrated: false, seeded: true });
    expect((await db.singletons.get('meta'))?.value).toMatchObject({ legacy: 'invalid' });
    expect(await db.habits.count()).toBe(0);
  });
});
