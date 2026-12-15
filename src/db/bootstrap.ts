// Dijalankan sekali sebelum render pertama: migrasi data lama, restore backup Documents (native), lalu seed bila DB kosong.
import { db as defaultDb, type MindMeDB } from './db';
import { migrateLegacy } from './migrateLegacy';
import { seedDatabase } from './seed';
import { isNative } from '../platform/platform';

export interface BootstrapResult {
  migrated: boolean;
  seeded: boolean;
  restored: boolean;
}

/**
 * Aman dipanggil berulang (reload tidak menduplikasi): seluruh cek + tulis berada dalam satu transaksi rw,
 * jadi dua tab yang terbuka bersamaan pun tidak menulis seed dua kali.
 * "DB kosong" = belum ada data contoh/impor (meta.seededAt dan meta.legacy!=='imported') DAN tabel habits kosong.
 * Pengguna yang menghapus semua habit (Delete all habits) tidak akan di-seed ulang.
 * Native: bila kosong, coba restore dari Documents/MindMe sebelum seed.
 */
export async function bootstrap(db: MindMeDB = defaultDb, now: Date = new Date()): Promise<BootstrapResult> {
  const migrated = await migrateLegacy(db, now);

  let restored = false;
  if (isNative()) {
    const empty = await db.transaction('r', db.allTables, async () => {
      const m = await db.singletons.get('meta');
      const meta = m && m.key === 'meta' ? m.value : {};
      if (meta.seededAt || meta.legacy === 'imported') return false;
      return (await db.habits.count()) === 0;
    });
    if (empty) {
      try {
        const { restoreFromBackupIfAny } = await import('../platform/backup');
        restored = await restoreFromBackupIfAny();
        if (restored) {
          await db.transaction('rw', db.singletons, async () => {
            const m = await db.singletons.get('meta');
            const value = m && m.key === 'meta' ? m.value : {};
            await db.singletons.put({
              key: 'meta',
              value: { ...value, seededAt: value.seededAt ?? now.getTime(), legacy: 'imported' as const },
            });
          });
        }
      } catch (e) {
        console.warn('MindMe backup restore step failed', e);
      }
    }
  }

  const seeded = restored
    ? false
    : await db.transaction('rw', db.allTables, async () => {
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

  // Setelah seed/restore, tulis / pastikan folder backup ada.
  if (isNative()) {
    void import('../platform/backup')
      .then((b) => b.scheduleBackup())
      .catch(() => undefined);
  }

  return { migrated, seeded, restored };
}
