// Reminder (event + routine), bentuk record = mockup. Stage 12: reschedule notifikasi setelah ubah.
import { db } from '../db/db';
import type { Reminder } from '../domain/types';
import { tk } from '../domain/dates';
import { DONE_KEEP_DAYS } from '../domain/reminders';
import { scheduleBackup } from '../platform/backup';
import { newId } from './ids';

export type ReminderInput = (Omit<Extract<Reminder, { kind: 'event' }>, 'id'> | Omit<Extract<Reminder, { kind: 'routine' }>, 'id'>) & { id?: string };

/** Jadwal ulang setelah commit IndexedDB selesai (microtask + frame) supaya data baru terbaca. */
function bumpNotifications(): void {
  window.setTimeout(() => {
    void import('../platform/notifications')
      .then((m) => m.rescheduleAll())
      .catch(() => {
        /* web / plugin belum siap */
      });
  }, 80);
}

function bump(): void {
  bumpNotifications();
  scheduleBackup();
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
  bump();
  return id;
}

export async function remove(id: string): Promise<void> {
  await db.reminders.delete(id);
  bump();
}

/**
 * Balik on/off. Mengembalikan nilai on baru (undefined bila tidak ada).
 * Routine yang dinyalakan lagi mulai dilacak dari saat itu (tidak ada Missed untuk masa off).
 */
export async function toggle(id: string): Promise<boolean | undefined> {
  const next = await db.transaction('rw', db.reminders, async () => {
    const r = await db.reminders.get(id);
    if (!r) return undefined;
    const on = !r.on;
    if (r.kind === 'routine' && on) await db.reminders.put({ ...r, on, since: Date.now() });
    else await db.reminders.put({ ...r, on });
    return on;
  });
  if (next !== undefined) bump();
  return next;
}

/**
 * Tandai Done. Event: simpan waktu konfirmasi. Routine: catat kemunculan `atMs` (tanggalnya jadi kunci).
 */
export async function markDone(id: string, atMs: number, now: number = Date.now()): Promise<void> {
  await db.transaction('rw', db.reminders, async () => {
    const r = await db.reminders.get(id);
    if (!r) return;
    if (r.kind === 'event') {
      await db.reminders.put({ ...r, doneAt: now });
      return;
    }
    const done = { ...(r.done || {}) };
    done[tk(new Date(atMs))] = now;
    const cut = tk(new Date(now - DONE_KEEP_DAYS * 864e5));
    for (const k of Object.keys(done)) if (k < cut) delete done[k];
    await db.reminders.put({ ...r, done });
  });
  bump();
}
