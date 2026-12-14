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
/** iOS hanya menyimpan 64 notifikasi tertunda; sisakan ruang. Yang paling dekat waktunya diprioritaskan. */
const MAX_SCHEDULED = 60;
/** Channel Android: importance tinggi supaya muncul sebagai heads-up (channel bawaan bisa diam). */
const CHANNEL_ID = 'mindme-reminders';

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

async function ensureChannel(): Promise<void> {
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    await LocalNotifications.createChannel({
      id: CHANNEL_ID,
      name: 'Reminders',
      description: 'MindMe reminders and daily check-in',
      importance: 5,
      visibility: 1,
      vibration: true,
    });
  } catch {
    /* iOS / web: tidak ada channel */
  }
}

/** Antrean: satu penjadwalan pada satu waktu, supaya jadwal lama tidak menimpa yang baru. */
let chain: Promise<void> = Promise.resolve();

/**
 * Batalkan semua lalu jadwalkan ulang dari data saat ini.
 * Dipanggil saat app dibuka dan setiap reminder/settings reminder berubah.
 * Panggilan beruntun dijalankan berurutan dan masing-masing membaca data terbaru saat gilirannya tiba.
 * Di web: no-op.
 */
export function rescheduleAll(now?: Date): Promise<void> {
  const run = chain.then(() => doReschedule(now ?? new Date()));
  chain = run.catch(() => undefined);
  return run;
}

async function doReschedule(now: Date): Promise<void> {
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
    await ensureChannel();

    type Entry = { key: string; id: number; title: string; body: string; at: Date };
    const list: Entry[] = [];

    for (const r of rem) {
      if (r.kind === 'event') {
        const at = atOf(r, now);
        // Event yang sudah Done tidak dijadwalkan lagi.
        if (at && at > now && !r.doneAt) {
          list.push({ key: r.id, id: hashId(r.id), title: r.title, body: 'Reminder', at });
        }
      } else if (r.on) {
        const times = nextOccurrences(r, now, AHEAD);
        times.forEach((at, i) => {
          list.push({ key: r.id + ':' + i, id: hashId(r.id, i + 1), title: r.title, body: 'Reminder', at });
        });
      }
    }

    if (set.reminder && set.time) {
      const daily = { kind: 'routine' as const, freq: 'daily' as const, time: set.time, days: [] as number[], dom: 1, title: 'Daily check-in', color: '#7BE05A', on: true, id: 'daily' };
      const times = nextOccurrences(daily as Reminder, now, AHEAD);
      times.forEach((at, i) => {
        list.push({
          key: 'daily:' + i,
          id: i === 0 ? DAILY_ID : hashId('daily-checkin', i + 1),
          title: 'Daily check-in',
          body: 'Time to check in on your habits',
          at,
        });
      });
    }

    // Paling dekat dulu, batasi jumlahnya, dan pastikan setiap id unik (tabrakan hash digeser, bukan dibuang).
    const used = new Set<number>();
    const notifications = list
      .filter((e) => e.at.getTime() > Date.now())
      .sort((a, b) => a.at.getTime() - b.at.getTime())
      .slice(0, MAX_SCHEDULED)
      .map((e) => {
        let id = e.id;
        while (used.has(id)) id = (id % 1_999_999_999) + 1;
        used.add(id);
        return {
          id,
          title: e.title,
          body: e.body,
          schedule: { at: e.at, allowWhileIdle: true },
          channelId: CHANNEL_ID,
          sound: undefined,
          smallIcon: 'ic_stat_icon',
          iconColor: '#000000',
          extra: { key: e.key },
        };
      });

    if (notifications.length) {
      // Android 12+: tanpa izin "Alarms & reminders" alarm jatuh ke inexact dan bisa telat berpuluh menit saat Doze.
      try {
        const ex = await LocalNotifications.checkExactNotificationSetting();
        if (ex.exact_alarm === 'prompt' || ex.exact_alarm === 'prompt-with-rationale') {
          await LocalNotifications.changeExactNotificationSetting();
        }
      } catch {
        /* iOS / Android < 12 */
      }
      const res = await LocalNotifications.schedule({ notifications });
      if ((res as { warning?: string }).warning) console.warn('MindMe notifications:', (res as { warning?: string }).warning);
    }
  } catch (e) {
    console.warn('MindMe notifications reschedule failed', e);
  }
}
