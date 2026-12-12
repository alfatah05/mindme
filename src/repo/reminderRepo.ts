// Reminder (event + routine), bentuk record = mockup. Stage 12: reschedule notifikasi setelah ubah.
import { db } from '../db/db';
import type { Reminder } from '../domain/types';
import { newId } from './ids';

export type ReminderInput = (Omit<Extract<Reminder, { kind: 'event' }>, 'id'> | Omit<Extract<Reminder, { kind: 'routine' }>, 'id'>) & { id?: string };

function bumpNotifications(): void {
  void import('../platform/notifications')
    .then((m) => m.rescheduleAll())
    .catch(() => {
      /* web / plugin belum siap */
    });
}

export function list(): Promise<Reminder[]> {
  return db.reminders.toArray();
}

export function get(id: string): Promise<Reminder | undefined> {
  return db.reminders.get(id);
}

/** Tanpa id → reminder baru. Mengembalikan id. */
export async function save(r: ReminderInput): Promise<string> {
  const id = r.id || newId('r');
  await db.reminders.put({ ...r, id } as Reminder);
  bumpNotifications();
  return id;
}

export async function remove(id: string): Promise<void> {
  await db.reminders.delete(id);
  bumpNotifications();
}

/** Balik on/off. Mengembalikan nilai on baru (undefined bila tidak ada). */
export async function toggle(id: string): Promise<boolean | undefined> {
  const next = await db.transaction('rw', db.reminders, async () => {
    const r = await db.reminders.get(id);
    if (!r) return undefined;
    await db.reminders.update(id, { on: !r.on });
    return !r.on;
  });
  if (next !== undefined) bumpNotifications();
  return next;
}
