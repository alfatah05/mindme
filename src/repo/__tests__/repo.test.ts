import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../db/db';
import { seedDatabase } from '../../db/seed';
import * as habitRepo from '../habitRepo';
import * as noteRepo from '../noteRepo';
import * as folderRepo from '../folderRepo';
import * as moodRepo from '../moodRepo';
import * as reminderRepo from '../reminderRepo';
import * as settingsRepo from '../settingsRepo';
import * as profileRepo from '../profileRepo';
import * as dataRepo from '../dataRepo';
import { reuseAppData } from '../../hooks/useAppData';

const NOW = new Date(2026, 11, 12, 8, 0);
const DAY = '2026-12-12';

beforeEach(async () => {
  await db.transaction('rw', db.allTables, async () => {
    await Promise.all(db.allTables.map((t) => t.clear()));
  });
  await seedDatabase(db, NOW);
});

describe('habitRepo', () => {
  it('list berurut position, create di akhir', async () => {
    const id = await habitRepo.create({ name: 'New', icon: 'star', color: '#FFC61A', target: 3 });
    const hs = await habitRepo.list();
    expect(hs.map((h) => h.id)).toEqual(['h0', 'h1', 'h2', 'h3', 'h4', 'h5', id]);
    expect(hs[6].position).toBe(6);
  });
  it('checkIn naik sampai target lalu reset', async () => {
    const id = await habitRepo.create({ name: 'Water', icon: 'drop', color: '#5FA8C8', target: 3 });
    expect(await habitRepo.checkIn(id, DAY)).toBe(1);
    expect(await habitRepo.checkIn(id, DAY)).toBe(2);
    expect(await habitRepo.checkIn(id, DAY)).toBe(3);
    expect(await db.logs.get([id, DAY])).toMatchObject({ count: 3 });
    expect(await habitRepo.checkIn(id, DAY)).toBe(0);
    expect(await db.logs.get([id, DAY])).toBeUndefined();
    expect(await habitRepo.checkIn('nope', DAY)).toBe(-1);
  });
  it('checkIn seed: Drink Water 2/2 → reset', async () => {
    expect(await habitRepo.checkIn('h1', DAY)).toBe(0);
  });
  it('update tidak menyentuh log', async () => {
    const before = (await habitRepo.getLogs('h2')).length;
    await habitRepo.update('h2', { name: 'Read 30 min', target: 2 });
    expect((await habitRepo.get('h2'))?.name).toBe('Read 30 min');
    expect((await habitRepo.getLogs('h2')).length).toBe(before);
  });
  it('hapus habit menghapus log', async () => {
    expect((await habitRepo.getLogs('h0')).length).toBeGreaterThan(0);
    await habitRepo.remove('h0');
    expect(await habitRepo.get('h0')).toBeUndefined();
    expect(await habitRepo.getLogs('h0')).toEqual([]);
    expect((await habitRepo.getLogs('h1')).length).toBeGreaterThan(0);
  });
  it('getLogs rentang tanggal', async () => {
    const rows = await habitRepo.getLogs(undefined, DAY, DAY);
    expect(rows.map((r) => r.habitId).sort()).toEqual(['h0', 'h1', 'h5']);
    expect((await habitRepo.getLogs('h1', DAY, DAY))[0].count).toBe(2);
  });
});

describe('noteRepo + folderRepo', () => {
  it('save memperbarui ts; kosong tidak disimpan; dikosongkan dihapus', async () => {
    const id = noteRepo.newNoteId();
    expect(await noteRepo.save({ id, title: '  ', body: '', folder: '', pin: false })).toBe('skipped');
    expect(await noteRepo.get(id)).toBeUndefined();
    const before = Date.now();
    expect(await noteRepo.save({ id, title: 'Hi', body: '', folder: 'f2', pin: false })).toBe('saved');
    expect((await noteRepo.get(id))!.updatedAt).toBeGreaterThanOrEqual(before);
    expect(await noteRepo.save({ id, title: '', body: ' ', folder: 'f2', pin: false })).toBe('deleted');
    expect(await noteRepo.get(id)).toBeUndefined();
  });
  it('save mempertahankan warna seed', async () => {
    await noteRepo.save({ id: 'n0', title: 'Morning', body: 'x', folder: '', pin: true });
    expect((await noteRepo.get('n0'))?.color).toBe('#FF7A1A');
  });
  it('pin dan move tidak mengubah ts', async () => {
    const t0 = (await noteRepo.get('n3'))!.updatedAt;
    await noteRepo.pin('n3', true);
    await noteRepo.move('n3', 'f1');
    expect(await noteRepo.get('n3')).toMatchObject({ pin: true, folderId: 'f1', updatedAt: t0 });
    await noteRepo.move('n3', '');
    expect((await noteRepo.get('n3'))?.folderId).toBe('');
  });
  it('hapus folder mengembalikan note ke root', async () => {
    await folderRepo.remove('f0');
    expect((await folderRepo.list()).map((f) => f.id)).toEqual(['f1', 'f2']);
    expect((await noteRepo.get('n1'))?.folderId).toBe('');
    expect((await noteRepo.get('n2'))?.folderId).toBe('');
    expect((await noteRepo.get('n5'))?.folderId).toBe('f1');
    expect(await db.notes.count()).toBe(6);
  });
  it('folder save baru dan rename', async () => {
    const id = await folderRepo.save({ name: 'Ideas', color: '#3DD6C6' });
    await folderRepo.save({ id, name: 'Ideas 2', color: '#3DD6C6' });
    expect((await folderRepo.list()).find((f) => f.id === id)?.name).toBe('Ideas 2');
  });
});

describe('moodRepo', () => {
  it('set mempertahankan tag; choose nilai sama menghapus', async () => {
    await moodRepo.set(DAY, 3);
    await moodRepo.toggleTag(DAY, 'Calm');
    await moodRepo.toggleTag(DAY, 'Tired');
    await moodRepo.set(DAY, 5);
    expect(await moodRepo.get(DAY)).toEqual({ date: DAY, v: 5, tags: ['Calm', 'Tired'] });
    expect(await moodRepo.choose(DAY, 4)).toBe('set');
    expect((await moodRepo.get(DAY))?.tags).toEqual(['Calm', 'Tired']);
    await moodRepo.toggleTag(DAY, 'Calm');
    expect((await moodRepo.get(DAY))?.tags).toEqual(['Tired']);
    expect(await moodRepo.choose(DAY, 4)).toBe('cleared');
    expect(await moodRepo.get(DAY)).toBeUndefined();
  });
  it('setTags dan clear', async () => {
    await moodRepo.set(DAY, 2);
    await moodRepo.setTags(DAY, ['Social']);
    expect((await moodRepo.get(DAY))?.tags).toEqual(['Social']);
    await moodRepo.clear(DAY);
    expect(await moodRepo.get(DAY)).toBeUndefined();
  });
});

describe('reminderRepo / settingsRepo / profileRepo', () => {
  it('save, toggle, remove', async () => {
    const id = await reminderRepo.save({ kind: 'routine', title: 'Walk', freq: 'daily', time: '08:00', days: [0, 1, 2, 3, 4], dom: 1, color: '#7BE05A', on: true });
    expect(await reminderRepo.toggle(id)).toBe(false);
    expect((await reminderRepo.get(id))?.on).toBe(false);
    await reminderRepo.save({ id: 'r1', kind: 'event', title: 'Dentist 2', date: '2026-12-15', time: '11:00', color: '#FF5C7C', on: true });
    expect((await reminderRepo.get('r1'))?.title).toBe('Dentist 2');
    await reminderRepo.remove(id);
    expect(await reminderRepo.list()).toHaveLength(7);
  });
  it('markDone: event simpan doneAt, routine catat per tanggal kemunculan', async () => {
    await reminderRepo.save({ id: 'ev1', kind: 'event', title: 'Call', date: '2026-12-12', time: '09:00', color: '#5FA8C8', on: true });
    await reminderRepo.markDone('ev1', +new Date(2026, 11, 12, 9, 0), 1234);
    const e = await reminderRepo.get('ev1');
    expect(e && e.kind === 'event' && e.doneAt).toBe(1234);

    await reminderRepo.save({ id: 'ro1', kind: 'routine', title: 'Water', freq: 'daily', time: '09:00', days: [], dom: 1, color: '#5FA8C8', on: true, since: 1 });
    const now = +new Date(2026, 11, 12, 9, 20);
    await reminderRepo.markDone('ro1', +new Date(2026, 11, 12, 9, 0), now);
    await reminderRepo.markDone('ro1', +new Date(2026, 11, 11, 9, 0), now);
    const r = await reminderRepo.get('ro1');
    expect(r && r.kind === 'routine' && r.done).toEqual({ '2026-12-12': now, '2026-12-11': now });
    // catatan yang lebih tua dari 800 hari dibuang saat ada Done baru
    await reminderRepo.markDone('ro1', +new Date(2024, 0, 1, 9, 0), now);
    await reminderRepo.markDone('ro1', +new Date(2026, 11, 12, 9, 0), now);
    const r2 = await reminderRepo.get('ro1');
    expect(r2 && r2.kind === 'routine' && Object.keys(r2.done || {}).sort()).toEqual(['2026-12-11', '2026-12-12']);
    await reminderRepo.remove('ev1');
    await reminderRepo.remove('ro1');
  });
  it('toggle routine ke on mengatur ulang since', async () => {
    const id = await reminderRepo.save({ kind: 'routine', title: 'Stretch', freq: 'daily', time: '08:00', days: [], dom: 1, color: '#7BE05A', on: false, since: 1 });
    expect(await reminderRepo.toggle(id)).toBe(true);
    const r = await reminderRepo.get(id);
    expect(r && r.kind === 'routine' && (r.since ?? 0) > 1).toBe(true);
    await reminderRepo.remove(id);
  });
  it('settings dan profile', async () => {
    expect(await settingsRepo.get()).toEqual({ reminder: true, time: '07:30', haptics: true });
    await settingsRepo.update({ haptics: false });
    expect((await settingsRepo.get()).haptics).toBe(false);
    await profileRepo.update({ name: 'Nabil' });
    expect(await profileRepo.get()).toEqual({ name: 'Nabil', img: '' });
  });
});

describe('dataRepo', () => {
  it('export → import menghasilkan data yang sama', async () => {
    await profileRepo.update({ name: 'A', img: 'data:image/jpeg;base64,xx' });
    await moodRepo.set(DAY, 4);
    await noteRepo.move('n1', '');
    const a = await dataRepo.exportData();
    const json = await dataRepo.exportJSON();
    expect(Object.keys(JSON.parse(json))).toEqual(['habits', 'set', 'notes', 'mood', 'rem', 'folders', 'profile']);
    await dataRepo.deleteAllHabits();
    await dataRepo.resetToSample(NOW);
    await dataRepo.importJSON(json);
    expect(await dataRepo.exportData()).toEqual(a);
  });
  it('format ekspor sama dengan mockup (fresh)', async () => {
    const { fresh } = await import('../../db/seed');
    const want = fresh(NOW);
    const got = await dataRepo.exportData();
    expect(got.habits).toEqual(want.habits);
    expect(got.mood).toEqual(want.mood);
    expect(got.rem).toEqual(want.rem);
    expect(got.folders).toEqual(want.folders);
    expect(got.notes).toEqual(want.notes);
  });
  it('import data tidak valid ditolak', async () => {
    await expect(dataRepo.importJSON('{bad')).rejects.toThrow('Invalid data');
    await expect(dataRepo.importJSON('{"x":1}')).rejects.toThrow('Invalid data');
    expect(await db.habits.count()).toBe(6);
  });
  it('deleteAllHabits tidak menyentuh note/mood/reminder/folder/settings', async () => {
    const counts = async () => [await db.notes.count(), await db.mood.count(), await db.reminders.count(), await db.folders.count()];
    const before = await counts();
    await settingsRepo.update({ time: '06:00' });
    await dataRepo.deleteAllHabits();
    expect(await db.habits.count()).toBe(0);
    expect(await db.logs.count()).toBe(0);
    expect(await counts()).toEqual(before);
    expect((await settingsRepo.get()).time).toBe('06:00');
  });
  it('resetToSample mengembalikan contoh dan mengosongkan profil', async () => {
    await profileRepo.update({ name: 'X', img: 'data:x' });
    await habitRepo.remove('h0');
    await settingsRepo.update({ haptics: false });
    await dataRepo.resetToSample(NOW);
    expect(await db.habits.count()).toBe(6);
    expect(await profileRepo.get()).toEqual({ name: '', img: '' });
    expect((await settingsRepo.get()).haptics).toBe(true);
  });
});

describe('reuseAppData', () => {
  it('mempertahankan objek habit yang tidak berubah', async () => {
    const a = await dataRepo.exportData();
    await habitRepo.checkIn('h2', DAY);
    const b = reuseAppData(a, await dataRepo.exportData());
    expect(b).not.toBe(a);
    expect(b.habits[0]).toBe(a.habits[0]);
    expect(b.habits[2]).not.toBe(a.habits[2]);
    expect(b.notes).toBe(a.notes);
    expect(reuseAppData(b, await dataRepo.exportData())).toBe(b);
  });
});
