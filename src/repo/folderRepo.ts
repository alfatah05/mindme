// Folder. Hapus folder → note di dalamnya kembali ke root (tidak ikut terhapus).
import { db } from '../db/db';
import type { FolderRecord } from '../db/schema';
import { scheduleBackup } from '../platform/backup';
import { newId } from './ids';

export function list(): Promise<FolderRecord[]> {
  return db.folders.toArray();
}

/** Tanpa id → folder baru di akhir. Mengembalikan id. */
export async function save(f: { id?: string; name: string; color: string }): Promise<string> {
  const id = f.id || newId('f');
  await db.folders.put({ id, name: f.name, color: f.color });
  scheduleBackup();
  return id;
}

export async function remove(id: string): Promise<void> {
  await db.transaction('rw', db.folders, db.notes, async () => {
    await db.notes.where('folderId').equals(id).modify({ folderId: '' });
    await db.folders.delete(id);
  });
  scheduleBackup();
}
