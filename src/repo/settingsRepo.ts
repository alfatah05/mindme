// Settings singleton (Daily check-in, jam, haptic). Stage 12: reschedule bila reminder/time berubah.
import { db } from '../db/db';
import { DEFAULT_SETTINGS } from '../db/schema';
import type { Settings } from '../domain/types';
import { scheduleBackup } from '../platform/backup';

export async function get(): Promise<Settings> {
  const r = await db.singletons.get('settings');
  return r && r.key === 'settings' ? { ...DEFAULT_SETTINGS, ...r.value } : { ...DEFAULT_SETTINGS };
}

export async function update(patch: Partial<Settings>): Promise<Settings> {
  const value = await db.transaction('rw', db.singletons, async () => {
    const next = { ...(await get()), ...patch };
    await db.singletons.put({ key: 'settings', value: next });
    return next;
  });
  if ('reminder' in patch || 'time' in patch) {
    void import('../platform/notifications')
      .then((m) => m.rescheduleAll())
      .catch(() => {
        /* web */
      });
  }
  scheduleBackup();
  return value;
}
