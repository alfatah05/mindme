// Notes. Perilaku = mockup: editor (save) memperbarui ts; pin/move dari menu TIDAK memperbarui ts.
import { db } from '../db/db';
import type { NoteRecord } from '../db/schema';
import { scheduleBackup } from '../platform/backup';
import { newId } from './ids';

/** Draft editor (ui.draft di mockup). folder '' = root. */
export interface NoteDraft {
  id: string;
  title: string;
  body: string;
  folder: string;
  pin: boolean;
}

export const newNoteId = (): string => newId('n');

export function list(): Promise<NoteRecord[]> {
  return db.notes.toArray();
}

export function get(id: string): Promise<NoteRecord | undefined> {
  return db.notes.get(id);
}

/**
 * Autosave mockup: judul dan isi kosong (trim) → note tidak disimpan, note lama dihapus.
 * Selain itu upsert dengan updatedAt = sekarang. Warna seed lama dipertahankan.
 */
export async function save(d: NoteDraft): Promise<'saved' | 'deleted' | 'skipped'> {
  const result = await db.transaction('rw', db.notes, async () => {
    const cur = await db.notes.get(d.id);
    if (!d.title.trim() && !d.body.trim()) {
      if (!cur) return 'skipped' as const;
      await db.notes.delete(d.id);
      return 'deleted' as const;
    }
    const rec: NoteRecord = { id: d.id, title: d.title, body: d.body, pin: d.pin, folderId: d.folder || '', updatedAt: Date.now() };
    if (cur?.color) rec.color = cur.color;
    await db.notes.put(rec);
    return 'saved' as const;
  });
  if (result !== 'skipped') scheduleBackup();
  return result;
}

export async function remove(id: string): Promise<void> {
  await db.notes.delete(id);
  scheduleBackup();
}

/** Pin/unpin dari menu (ts tetap). */
export async function pin(id: string, pinned: boolean): Promise<void> {
  await db.notes.update(id, { pin: pinned });
  scheduleBackup();
}

/** Pindah folder dari menu ('' = root, ts tetap). */
export async function move(id: string, folderId: string): Promise<void> {
  await db.notes.update(id, { folderId: folderId || '' });
  scheduleBackup();
}
