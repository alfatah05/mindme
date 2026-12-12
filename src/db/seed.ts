// Data contoh, disalin PERSIS dari mockup (mulberry, seed, extras, fresh).
// Satu-satunya beda: "sekarang" lewat parameter `now` (mockup memakai T() dan Date.now()).
import type { AppData, Folder, Habit, MoodMap, Note, Reminder } from '../domain/types';
import { addD, mid, pad, tk } from '../domain/dates';
import type { MindMeDB } from './db';
import { appDataToRecords, DEFAULT_PROFILE, DEFAULT_SETTINGS } from './schema';

/** RNG deterministik (sama dengan mockup). */
export function mulberry(a: number): () => number {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 6 habit dengan riwayat ±400 hari. Hari ini: Morning Run 1, Drink Water 2, Stretch 1. */
export function seed(now: Date = new Date()): Habit[] {
  const r = mulberry(11);
  const t = mid(now);
  const defs: [string, string, string, number, number][] = [
    ['Morning Run', 'run', '#FF7A1A', 1, 0.5],
    ['Drink Water', 'drop', '#5FA8C8', 2, 0.8],
    ['Read 20 min', 'book', '#8A86E8', 1, 0.42],
    ['Meditate', 'lotus', '#FF5C7C', 1, 0.72],
    ['No Sugar', 'leaf', '#7BE05A', 1, 0.52],
    ['Stretch', 'stretch', '#FFC61A', 1, 0.58],
  ];
  const hs = defs.map((d, i) => {
    const h: Habit = { id: 'h' + i, name: d[0], icon: d[1], color: d[2], target: d[3], log: {} };
    for (let k = 400; k >= 1; k--) {
      const wave = 0.12 * Math.sin((k + i * 9) / 11);
      if (r() < d[4] + wave) {
        h.log[tk(addD(t, -k))] = d[3] > 1 ? (r() < 0.78 ? d[3] : 1) : 1;
      }
    }
    return h;
  });
  const today: Record<string, number> = { h0: 1, h1: 2, h5: 1 };
  hs.forEach((h) => {
    if (today[h.id]) h.log[tk(t)] = today[h.id];
  });
  return hs;
}

export interface Extras {
  notes: Note[];
  mood: MoodMap;
  rem: Reminder[];
  folders: Folder[];
}

/** Note, mood 90 hari, reminder, folder contoh. */
export function extras(hs: Habit[], now: Date = new Date()): Extras {
  const r = mulberry(23);
  const t = mid(now);
  const mood: MoodMap = {};
  const tg = ['Calm', 'Energized', 'Focused', 'Grateful', 'Tired', 'Stressed'];
  for (let k = 1; k <= 90; k++) {
    if (r() < 0.22) continue;
    const d = addD(t, -k);
    let n = 0;
    const tags: string[] = [];
    hs.forEach((h) => {
      if ((h.log[tk(d)] || 0) >= h.target) n++;
    });
    const v = Math.max(1, Math.min(5, Math.round(2 + (hs.length ? n / hs.length : 0.5) * 2.2 + (r() - 0.5) * 1.8)));
    if (r() < 0.5) tags.push(tg[Math.floor(r() * tg.length)]);
    mood[tk(d)] = { v, tags };
  }
  const N: [string, string, string, number][] = [
    ['Morning routine', 'Wake 6:30, water, then a 20 min run. Put the shoes by the door the night before.', '#FF7A1A', 1],
    ['Books to read', 'Atomic Habits\nDeep Work\nThe Pragmatic Programmer\nOne chapter before bed.', '#8A86E8', 0],
    ['Why I started', 'More energy, better focus. Small steps every day. Do not break the chain.', '#7BE05A', 0],
    ['Sleep experiment', 'Phone off at 22:00 for two weeks. Notice the mood in the morning.', '#5FA8C8', 0],
    ['Meditation tips', 'Start with 5 minutes. Count breaths. When the mind wanders, just come back.', '#FF5C7C', 0],
    ['Weekly review', 'What worked? What got skipped? One thing to change next week.', '#FFC61A', 0],
  ];
  const notes: Note[] = N.map((x, i) => ({ id: 'n' + i, title: x[0], body: x[1], color: x[2], pin: !!x[3], ts: t.getTime() + 9 * 36e5 - i * 864e5 * 1.6 }));
  const n1 = new Date(now.getTime() + 71 * 6e4);
  const n2 = addD(t, 2);
  const n3 = addD(t, 5);
  notes[1].folder = 'f0';
  notes[2].folder = 'f0';
  notes[5].folder = 'f1';
  const folders: Folder[] = [
    { id: 'f0', name: 'Personal', color: '#B06CF0' },
    { id: 'f1', name: 'Work', color: '#FF7A1A' },
    { id: 'f2', name: 'Shared', color: '#FF5C7C' },
  ];
  const rem: Reminder[] = [
    { id: 'r0', kind: 'event', title: 'Team meeting', date: tk(n1), time: pad(n1.getHours()) + ':' + pad(n1.getMinutes()), color: '#5FA8C8', on: true },
    { id: 'r1', kind: 'event', title: 'Dentist', date: tk(n2), time: '10:00', color: '#FF5C7C', on: true },
    { id: 'r2', kind: 'event', title: 'Family dinner', date: tk(n3), time: '19:00', color: '#FFC61A', on: true },
    { id: 'r3', kind: 'routine', title: 'Drink water', freq: 'daily', time: '12:30', days: [0, 1, 2, 3, 4, 5, 6], dom: 1, color: '#5FA8C8', on: true },
    { id: 'r4', kind: 'routine', title: 'Morning run', freq: 'weekly', time: '07:30', days: [0, 1, 2, 3, 4, 5], dom: 1, color: '#FF7A1A', on: true },
    { id: 'r5', kind: 'routine', title: 'Weekly review', freq: 'weekly', time: '18:00', days: [6], dom: 1, color: '#8A86E8', on: true },
    { id: 'r6', kind: 'routine', title: 'Pay rent', freq: 'monthly', time: '09:00', days: [0], dom: 1, color: '#7BE05A', on: true },
  ];
  return { notes, mood, rem, folders };
}

/** Seluruh data contoh dalam bentuk mockup (fresh()). Profil kosong, settings default. */
export function fresh(now: Date = new Date()): AppData {
  const h = seed(now);
  const x = extras(h, now);
  return { habits: h, set: { ...DEFAULT_SETTINGS }, notes: x.notes, mood: x.mood, rem: x.rem, folders: x.folders, profile: { ...DEFAULT_PROFILE } };
}

/**
 * Tulis seluruh AppData ke DB (mengganti isi semua tabel data) dalam satu transaksi bulk.
 * Bila dipanggil di dalam transaksi rw yang mencakup semua tabel, Dexie memakai transaksi itu.
 */
export async function writeAppData(db: MindMeDB, data: AppData, now: number = Date.now()): Promise<void> {
  const rec = appDataToRecords(data, now);
  await db.transaction('rw', db.allTables, async () => {
    await Promise.all([db.habits.clear(), db.logs.clear(), db.notes.clear(), db.folders.clear(), db.mood.clear(), db.reminders.clear()]);
    await db.habits.bulkAdd(rec.habits);
    await db.logs.bulkAdd(rec.logs);
    await db.notes.bulkAdd(rec.notes);
    await db.folders.bulkAdd(rec.folders);
    await db.mood.bulkAdd(rec.mood);
    await db.reminders.bulkAdd(rec.reminders);
    await db.singletons.put({ key: 'settings', value: rec.settings });
    await db.singletons.put({ key: 'profile', value: rec.profile });
  });
}

/** Isi DB dengan data contoh dan catat seededAt di meta. */
export async function seedDatabase(db: MindMeDB, now: Date = new Date()): Promise<void> {
  await db.transaction('rw', db.allTables, async () => {
    await writeAppData(db, fresh(now), now.getTime());
    const meta = await db.singletons.get('meta');
    const value = meta && meta.key === 'meta' ? meta.value : {};
    await db.singletons.put({ key: 'meta', value: { ...value, seededAt: now.getTime() } });
  });
}
