// Settings singleton (Daily check-in, jam, haptic).
import { db } from '../db/db';
import { DEFAULT_SETTINGS } from '../db/schema';
import type { Settings } from '../domain/types';

export async function get(): Promise<Settings> {
  const r = await db.singletons.get('settings');
  return r && r.key === 'settings' ? { ...DEFAULT_SETTINGS, ...r.value } : { ...DEFAULT_SETTINGS };
}

export async function update(patch: Partial<Settings>): Promise<Settings> {
  return db.transaction('rw', db.singletons, async () => {
    const value = { ...(await get()), ...patch };
    await db.singletons.put({ key: 'settings', value });
    return value;
  });
}
