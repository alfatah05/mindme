// Dijalankan sekali sebelum render pertama: migrasi data lama, tandai DB siap.
// Install baru = kosong (tanpa data contoh). Restore lewat empty state / More + file picker.
import { db as defaultDb, type MindMeDB } from './db';
import { migrateLegacy } from './migrateLegacy';
import { isNative } from '../platform/platform';

export interface BootstrapResult {
  migrated: boolean;
  /** true bila meta pertama kali ditandai (DB masih kosong, tanpa seed). */
  seeded: boolean;
}

/**
 * Aman dipanggil berulang. Tidak mengisi habit/note/mood/reminder contoh.
 * Hanya set meta.seededAt agar tidak diulang, dan pastikan settings/profile default ada.
 */
export async function bootstrap(db: MindMeDB = defaultDb, now: Date = new Date()): Promise<BootstrapResult> {
  const migrated = await migrateLegacy(db, now);

  const seeded = await db.transaction('rw', db.singletons, async () => {
    const m = await db.singletons.get('meta');
    const meta = m && m.key === 'meta' ? m.value : {};
    if (meta.seededAt || meta.legacy === 'imported') return false;
    await db.singletons.put({ key: 'meta', value: { ...meta, seededAt: now.getTime() } });
    return true;
  });

  // Routine tanpa `since` (data lama / hasil impor) mulai dilacak dari sekarang.
  await db.transaction('rw', db.reminders, async () => {
    for (const r of await db.reminders.toArray()) {
      if (r.kind === 'routine' && r.since === undefined) await db.reminders.put({ ...r, since: now.getTime() });
    }
  });

  if (isNative()) {
    void import('../platform/backup')
      .then((b) => b.scheduleBackup())
      .catch(() => undefined);
  }

  return { migrated, seeded };
}
