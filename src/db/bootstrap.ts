// Dijalankan sekali sebelum render pertama: migrasi data lama, lalu seed bila DB kosong.
// Restore data lama = manual di welcome card (file picker) — Android 11+ tidak bisa baca
// file backup milik instalasi app sebelumnya tanpa user memilih file.
import { db as defaultDb, type MindMeDB } from './db';
import { migrateLegacy } from './migrateLegacy';
import { seedDatabase } from './seed';
import { isNative } from '../platform/platform';

export interface BootstrapResult {
  migrated: boolean;
  seeded: boolean;
}

/**
 * Aman dipanggil berulang (reload tidak menduplikasi): seluruh cek + tulis berada dalam satu transaksi rw,
 * jadi dua tab yang terbuka bersamaan pun tidak menulis seed dua kali.
 * "DB kosong" = belum ada data contoh/impor (meta.seededAt dan meta.legacy!=='imported') DAN tabel habits kosong.
 * Pengguna yang menghapus semua habit (Delete all habits) tidak akan di-seed ulang.
 */
export async function bootstrap(db: MindMeDB = defaultDb, now: Date = new Date()): Promise<BootstrapResult> {
  const migrated = await migrateLegacy(db, now);

  const seeded = await db.transaction('rw', db.allTables, async () => {
    const m = await db.singletons.get('meta');
    const meta = m && m.key === 'meta' ? m.value : {};
    if (meta.seededAt || meta.legacy === 'imported') return false;
    if ((await db.habits.count()) > 0) return false;
    await seedDatabase(db, now);
    return true;
  });

  // Routine tanpa `since` (data lama / hasil impor) mulai dilacak dari sekarang.
  await db.transaction('rw', db.reminders, async () => {
    for (const r of await db.reminders.toArray()) {
      if (r.kind === 'routine' && r.since === undefined) await db.reminders.put({ ...r, since: now.getTime() });
    }
  });

  // Tulis / pastikan file backup (timpa path yang sama).
  if (isNative()) {
    void import('../platform/backup')
      .then((b) => b.scheduleBackup())
      .catch(() => undefined);
  }

  return { migrated, seeded };
}
