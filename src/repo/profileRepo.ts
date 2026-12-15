// Profile singleton: nama (maks 28) dan foto (data URL 192px JPEG .82, '' = tanpa foto).
import { db } from '../db/db';
import { DEFAULT_PROFILE } from '../db/schema';
import type { Profile } from '../domain/types';
import { scheduleBackup } from '../platform/backup';

export async function get(): Promise<Profile> {
  const r = await db.singletons.get('profile');
  return r && r.key === 'profile' ? { ...DEFAULT_PROFILE, ...r.value } : { ...DEFAULT_PROFILE };
}

export async function update(patch: Partial<Profile>): Promise<Profile> {
  const value = await db.transaction('rw', db.singletons, async () => {
    const next = { ...(await get()), ...patch };
    await db.singletons.put({ key: 'profile', value: next });
    return next;
  });
  scheduleBackup();
  return value;
}
