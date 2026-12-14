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
/** iOS hanya menyimpan 64 notifikasi tertunda; sisakan ruang. */
const MAX_SCHEDULED = 60;
/** Channel Android: importance tinggi (heads-up). */
const CHANNEL_ID = 'mindme-reminders';
/** Drawable di android/app/src/main/res/drawable (tanpa ekstensi). */
const SMALL_ICON = 'ic_stat_notify';

let permissionAsked = false;

function hashId(s: string, salt = 0): number {
  let h = salt | 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
  // Android notification id = int 32-bit positif (hindari 0).
  const n = (Math.abs(h) % 2_000_000_000) + 1;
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

async function loadPlugin() {
  return import('@capacitor/local-notifications');
}

async function ensurePermission(): Promise<boolean> {
  if (!isNative()) return false;
  try {
    const { LocalNotifications } = await loadPlugin();
    let perm = await LocalNotifications.checkPermissions();
    if (perm.display === 'granted') return true;
    // Minta ulang selama belum granted (kecuali sudah denied permanen setelah user tolak).
    if (perm.display === 'denied' && permissionAsked) return false;
    permissionAsked = true;
    perm = await LocalNotifications.requestPermissions();
    return perm.display === 'granted';
  } catch (e) {
    console.warn('MindMe notification permission failed', e);
    return false;
  }
}

async function ensureChannel(): Promise<void> {
  try {
    const { LocalNotifications } = await loadPlugin();
    await LocalNotifications.createChannel({
      id: CHANNEL_ID,
      name: 'Reminders',
      description: 'MindMe reminders and daily check-in',
      importance: 5, // IMPORTANCE_HIGH — heads-up
      visibility: 1, // public
      vibration: true,
      lights: true,
      lightColor: '#FFFFFF',
    });
  } catch (e) {
    console.warn('MindMe notification channel failed', e);
  }
}

/** Pastikan exact alarm diizinkan (Android 12+); tanpa ini jadwal bisa diabaikan. */
async function ensureExactAlarm(): Promise<void> {
  try {
    const { LocalNotifications } = await loadPlugin();
    const ex = await LocalNotifications.checkExactNotificationSetting();
    if (ex.exact_alarm === 'granted') return;
    if (ex.exact_alarm === 'prompt' || ex.exact_alarm === 'prompt-with-rationale') {
      await LocalNotifications.changeExactNotificationSetting();
    }
  } catch {
    /* iOS / Android lama / API tidak ada */
  }
}

/** Antrean: satu penjadwalan pada satu waktu. */
let chain: Promise<void> = Promise.resolve();

/**
 * Batalkan semua lalu jadwalkan ulang dari data saat ini.
 * Dipanggil saat app dibuka dan setiap reminder/settings reminder berubah.
 */
export function rescheduleAll(now?: Date): Promise<void> {
  const run = chain.then(() => doReschedule(now ?? new Date()));
  chain = run.catch(() => undefined);
  return run;
}

async function doReschedule(now: Date): Promise<void> {
  if (!isNative()) return;
  try {
    const { LocalNotifications } = await loadPlugin();

    // 1) Izin dulu — tanpa ini schedule diam-diam gagal di Android 13+.
    if (!(await ensurePermission())) {
      console.warn('MindMe notifications: permission not granted');
      return;
    }
    await ensureChannel();
    await ensureExactAlarm();

    // 2) Bersihkan jadwal lama.
    try {
      const pending = await LocalNotifications.getPending();
      if (pending.notifications.length) {
        await LocalNotifications.cancel({
          notifications: pending.notifications.map((n) => ({ id: n.id })),
        });
      }
    } catch (e) {
      console.warn('MindMe notifications: cancel pending failed', e);
    }

    const [rem, set] = await Promise.all([listReminders(), getSettings()]);
    const hasActive =
      rem.some((r) => (r.kind === 'event' ? !r.doneAt : r.on)) || !!(set.reminder && set.time);
    if (!hasActive) {
      console.info('MindMe notifications: nothing to schedule');
      return;
    }

    type Entry = { key: string; id: number; title: string; body: string; at: Date };
    const list: Entry[] = [];
    // Buffer 3 detik: hindari jadwal yang dianggap "sudah lewat" saat bridge lambat.
    const minAt = Date.now() + 3000;

    for (const r of rem) {
      if (r.kind === 'event') {
        const at = atOf(r, now);
        if (at && at.getTime() > minAt && !r.doneAt) {
          list.push({ key: r.id, id: hashId(r.id), title: r.title, body: 'Reminder', at });
        }
      } else if (r.on) {
        const times = nextOccurrences(r, now, AHEAD);
        times.forEach((at, i) => {
          if (at.getTime() > minAt) {
            list.push({ key: r.id + ':' + i, id: hashId(r.id, i + 1), title: r.title, body: 'Reminder', at });
          }
        });
      }
    }

    if (set.reminder && set.time) {
      const daily = {
        kind: 'routine' as const,
        freq: 'daily' as const,
        time: set.time,
        days: [] as number[],
        dom: 1,
        title: 'Daily check-in',
        color: '#7BE05A',
        on: true,
        id: 'daily',
      };
      const times = nextOccurrences(daily as Reminder, now, AHEAD);
      times.forEach((at, i) => {
        if (at.getTime() > minAt) {
          list.push({
            key: 'daily:' + i,
            id: i === 0 ? DAILY_ID : hashId('daily-checkin', i + 1),
            title: 'Daily check-in',
            body: 'Time to check in on your habits',
            at,
          });
        }
      });
    }

    const used = new Set<number>();
    const notifications = list
      .sort((a, b) => a.at.getTime() - b.at.getTime())
      .slice(0, MAX_SCHEDULED)
      .map((e) => {
        let id = e.id;
        while (used.has(id)) id = (id % 1_999_999_999) + 1;
        used.add(id);
        // Date baru dari ms — pastikan objek Date valid melewati bridge.
        const at = new Date(e.at.getTime());
        return {
          id,
          title: e.title,
          body: e.body,
          schedule: { at, allowWhileIdle: true },
          channelId: CHANNEL_ID,
          smallIcon: SMALL_ICON,
          iconColor: '#5FA8C8',
          extra: { key: e.key },
        };
      });

    if (!notifications.length) {
      console.info('MindMe notifications: no future occurrences');
      return;
    }

    const res = await LocalNotifications.schedule({ notifications });
    if ((res as { warning?: string }).warning) {
      console.warn('MindMe notifications schedule warning:', (res as { warning?: string }).warning);
    }

    // Verifikasi: berapa yang benar-benar tertunda di OS.
    try {
      const after = await LocalNotifications.getPending();
      console.info(
        'MindMe notifications scheduled:',
        notifications.length,
        'pending:',
        after.notifications.length,
        'next:',
        notifications[0] && new Date(notifications[0].schedule.at).toISOString(),
      );
    } catch {
      console.info('MindMe notifications scheduled:', notifications.length);
    }
  } catch (e) {
    console.warn('MindMe notifications reschedule failed', e);
  }
}
