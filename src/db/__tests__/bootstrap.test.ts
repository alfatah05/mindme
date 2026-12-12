import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import Dexie from 'dexie';
import { MindMeDB } from '../db';
import { bootstrap } from '../bootstrap';
import { fillLegacy, migrateLegacy } from '../migrateLegacy';
import { fresh, mulberry, seed } from '../seed';
import { tk } from '../../domain/dates';
import { STORAGE_KEY } from '../../domain/constants';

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

describe('seed', () => {
  it('mulberry deterministik', () => {
    const a = mulberry(11), b = mulberry(11);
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
  it('DB kosong → seed; reload tidak menduplikasi', async () => {
    expect(await bootstrap(db, NOW)).toEqual({ migrated: false, seeded: true });
    const logs = await db.logs.count();
    expect(await db.habits.count()).toBe(6);
    expect(logs).toBeGreaterThan(300);
    expect(await bootstrap(db, NOW)).toEqual({ migrated: false, seeded: false });
    expect(await db.habits.count()).toBe(6);
    expect(await db.logs.count()).toBe(logs);
    expect(await db.notes.count()).toBe(6);
  });
  it('dua bootstrap bersamaan tetap satu seed', async () => {
    await Promise.all([bootstrap(db, NOW), bootstrap(db, NOW)]);
    expect(await db.habits.count()).toBe(6);
    expect(await db.reminders.count()).toBe(7);
  });
  it('habit dihapus semua tidak di-seed ulang', async () => {
    await bootstrap(db, NOW);
    await db.habits.clear();
    await bootstrap(db, NOW);
    expect(await db.habits.count()).toBe(0);
  });
  it('position urut dan folderId root = ""', async () => {
    await bootstrap(db, NOW);
    expect((await db.habits.orderBy('position').toArray()).map((h) => h.id)).toEqual(['h0', 'h1', 'h2', 'h3', 'h4', 'h5']);
    expect((await db.notes.where('folderId').equals('').toArray()).map((x) => x.id).sort()).toEqual(['n0', 'n3', 'n4']);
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
    expect(d.rem[0]).toEqual({ id: 'x', kind: 'routine', title: 'Run time', freq: 'weekly', time: '06:30', days: [0, 2], dom: 1, color: '#123456', on: true });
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
  it('localStorage rusak → seed biasa', async () => {
    localStorage.setItem(STORAGE_KEY, '{bad');
    expect(await bootstrap(db, NOW)).toEqual({ migrated: false, seeded: true });
    expect((await db.singletons.get('meta'))?.value).toMatchObject({ legacy: 'invalid' });
  });
});
