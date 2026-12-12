// Notifikasi lokal untuk reminder + Daily check-in. No-op di web. Plugin lewat dynamic import.
import type { Reminder, Settings } from '../domain/types';
import { atOf } from '../domain/reminders';
import { list as listReminders } from '../repo/reminderRepo';
import { get as getSettings } from '../repo/settingsRepo';
import { isNative } from './platform';

/** Berapa kemunculan ke depan per routine yang dijadwalkan. */
const AHEAD = 8;
/** ID tetap untuk Daily check-in settings. */
const DAILY_ID = 900001;

let permissionAsked = false;

function hashId(s: string, salt = 0): number {
  let h = salt | 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
  const n = Math.abs(h % 1800000000) + 1;
  return n === DAILY_ID ? n + 1 : n;
}

/** N kemunculan berikutnya > now (routine / event). */
export function nextOccurrences(r: Reminder, now: Date, n: number): Date[] {
  const out: Date[] = [];
  let cursor = now;
  for (let i = 0; i < n * 14 && out.length < n; i++) {
    const at = atOf(r, cursor);
    if (!at) break;
    if (at.getTime() > now.getTime()) out.push(at);
    cursor = new Date(at.getTime() + 60_000);
  }
  return out;
}

async function ensurePermission(): Promise<boolean> {
  if (!isNative()) return false;
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    let perm = await LocalNotifications.checkPermissions();
    if (perm.display === 'granted') return true;
    if (permissionAsked && perm.display === 'denied') return false;
    permissionAsked = true;
    perm = await LocalNotifications.requestPermissions();
    return perm.display === 'granted';
  } catch {
    return false;
  }
}

/**
 * Batalkan semua lalu jadwalkan ulang dari data saat ini.
 * Dipanggil saat app dibuka dan setiap reminder/settings reminder berubah.
 * Di web: no-op.
 */
export async function rescheduleAll(now = new Date()): Promise<void> {
  if (!isNative()) return;
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length) {
      await LocalNotifications.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
    }

    const [rem, set] = await Promise.all([listReminders(), getSettings()]);
    const hasActive =
      rem.some((r) => (r.kind === 'event' ? true : r.on)) || !!(set.reminder && set.time);
    if (!hasActive) return;
    if (!(await ensurePermission())) return;

    type Entry = { id: number; title: string; body: string; at: Date };
    const list: Entry[] = [];

    for (const r of rem) {
      if (r.kind === 'event') {
        const at = atOf(r, now);
        if (at && at > now) {
          list.push({ id: hashId(r.id), title: r.title, body: 'Reminder', at });
        }
      } else if (r.on) {
        const times = nextOccurrences(r, now, AHEAD);
        times.forEach((at, i) => {
          list.push({ id: hashId(r.id, i + 1), title: r.title, body: 'Reminder', at });
        });
      }
    }

    if (set.reminder && set.time) {
      const daily = { kind: 'routine' as const, freq: 'daily' as const, time: set.time, days: [] as number[], dom: 1, title: 'Daily check-in', color: '#7BE05A', on: true, id: 'daily' };
      const times = nextOccurrences(daily as Reminder, now, AHEAD);
      times.forEach((at, i) => {
        list.push({
          id: i === 0 ? DAILY_ID : hashId('daily-checkin', i + 1),
          title: 'Daily check-in',
          body: 'Time to check in on your habits',
          at,
        });
      });
    }

    // Unik per id (jaga-jaga tabrakan hash)
    const seen = new Set<number>();
    const notifications = list
      .filter((e) => {
        if (seen.has(e.id)) return false;
        seen.add(e.id);
        return e.at.getTime() > Date.now();
      })
      .map((e) => ({
        id: e.id,
        title: e.title,
        body: e.body,
        schedule: { at: e.at },
        sound: undefined,
        smallIcon: 'ic_stat_icon',
        iconColor: '#000000',
      }));

    if (notifications.length) await LocalNotifications.schedule({ notifications });
  } catch (e) {
    console.warn('MindMe notifications reschedule failed', e);
  }
}
