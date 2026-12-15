// Mood: maksimal satu entri per hari.
import { db } from '../db/db';
import type { MoodRecord } from '../db/schema';
import { scheduleBackup } from '../platform/backup';

export function get(date: string): Promise<MoodRecord | undefined> {
  return db.mood.get(date);
}

export function list(): Promise<MoodRecord[]> {
  return db.mood.toArray();
}

/** Set nilai; tag entri yang sudah ada dipertahankan. */
export async function set(date: string, v: number): Promise<void> {
  await db.transaction('rw', db.mood, async () => {
    const cur = await db.mood.get(date);
    await db.mood.put({ date, v, tags: cur ? cur.tags : [] });
  });
  scheduleBackup();
}

/** Hapus entri (beserta tag). */
export async function clear(date: string): Promise<void> {
  await db.mood.delete(date);
  scheduleBackup();
}

/**
 * Tombol Continue/Clear di mockup: nilai sama dengan tersimpan → hapus; selain itu set (tag tetap).
 */
export async function choose(date: string, v: number): Promise<'set' | 'cleared'> {
  const result = await db.transaction('rw', db.mood, async () => {
    const cur = await db.mood.get(date);
    if (cur && cur.v === v) {
      await db.mood.delete(date);
      return 'cleared' as const;
    }
    await db.mood.put({ date, v, tags: cur ? cur.tags : [] });
    return 'set' as const;
  });
  scheduleBackup();
  return result;
}

/** Ganti daftar tag (entri harus ada; bila tidak ada, diabaikan). */
export async function setTags(date: string, tags: string[]): Promise<void> {
  await db.mood.update(date, { tags: tags.slice() });
  scheduleBackup();
}

/** Tambah/hapus satu tag (chip tag di mockup). */
export async function toggleTag(date: string, tag: string): Promise<void> {
  await db.transaction('rw', db.mood, async () => {
    const cur = await db.mood.get(date);
    if (!cur) return;
    const i = cur.tags.indexOf(tag);
    const tags = cur.tags.slice();
    if (i < 0) tags.push(tag);
    else tags.splice(i, 1);
    await db.mood.update(date, { tags });
  });
  scheduleBackup();
}
