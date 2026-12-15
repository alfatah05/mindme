// Habit + log. Semua async, tanpa logika tampilan.
import { db } from '../db/db';
import type { HabitRecord, LogRecord } from '../db/schema';
import { scheduleBackup } from '../platform/backup';
import { newId } from './ids';

export type HabitInput = Pick<HabitRecord, 'name' | 'icon' | 'color' | 'target'>;

/** Habit berurut position. */
export function list(): Promise<HabitRecord[]> {
  return db.habits.orderBy('position').toArray();
}

export function get(id: string): Promise<HabitRecord | undefined> {
  return db.habits.get(id);
}

/** Buat habit di posisi terakhir (+1). Mengembalikan id baru. */
export async function create(input: HabitInput): Promise<string> {
  const id = await db.transaction('rw', db.habits, async () => {
    const lastH = await db.habits.orderBy('position').last();
    const nid = newId('h');
    await db.habits.add({ id: nid, ...input, position: lastH ? lastH.position + 1 : 0, createdAt: Date.now() });
    return nid;
  });
  scheduleBackup();
  return id;
}

/** Ubah nama/ikon/warna/target. Log tidak disentuh. */
export async function update(id: string, patch: Partial<HabitInput>): Promise<void> {
  await db.habits.update(id, patch);
  scheduleBackup();
}

/** Hapus habit beserta seluruh lognya (transaksi). */
export async function remove(id: string): Promise<void> {
  await db.transaction('rw', db.habits, db.logs, async () => {
    await db.logs.where('habitId').equals(id).delete();
    await db.habits.delete(id);
  });
  scheduleBackup();
}

/**
 * Check-in spec §5.2 untuk dayKey (hari ini atau kemarin), satu transaksi:
 * count ≥ target → hapus baris (kembali 0); selain itu count+1.
 * Mengembalikan count baru (0 bila di-reset). Habit tidak ada → -1.
 */
export async function checkIn(id: string, dayKey: string): Promise<number> {
  const n = await db.transaction('rw', db.habits, db.logs, async () => {
    const h = await db.habits.get(id);
    if (!h) return -1;
    const row = await db.logs.get([id, dayKey]);
    const c = row ? row.count : 0;
    if (c >= h.target) {
      await db.logs.delete([id, dayKey]);
      return 0;
    }
    await db.logs.put({ habitId: id, date: dayKey, count: c + 1, updatedAt: Date.now() });
    return c + 1;
  });
  if (n >= 0) scheduleBackup();
  return n;
}

/** Log, opsional difilter habit dan rentang tanggal inklusif ('YYYY-MM-DD'). */
export async function getLogs(habitId?: string, from?: string, to?: string): Promise<LogRecord[]> {
  const lo = from ?? '0000-00-00';
  const hi = to ?? '9999-99-99';
  if (habitId) return db.logs.where('[habitId+date]').between([habitId, lo], [habitId, hi], true, true).toArray();
  return db.logs.where('date').between(lo, hi, true, true).toArray();
}
