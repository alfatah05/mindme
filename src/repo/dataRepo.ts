// Seluruh data: baca dalam bentuk mockup (objek S), ekspor/impor JSON, reset, hapus semua habit.
import { db } from '../db/db';
import type { DbRecords, FolderRecord, HabitRecord, LogRecord, Meta, MoodRecord, NoteRecord } from '../db/schema';
import { DEFAULT_PROFILE, DEFAULT_SETTINGS } from '../db/schema';
import { fresh, writeAppData } from '../db/seed';
import { fillLegacy, type LegacyData } from '../db/migrateLegacy';
import type { AppData, Habit, MoodMap, Note, Profile, Reminder, Settings } from '../domain/types';
import { scheduleBackup } from '../platform/backup';

/** Habit record + log → Habit mockup (log map berurut tanggal naik). */
export function toHabit(h: HabitRecord, logs: LogRecord[]): Habit {
  const log: Record<string, number> = {};
  logs
    .slice()
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
    .forEach((l) => {
      log[l.date] = l.count;
    });
  return { id: h.id, name: h.name, icon: h.icon, color: h.color, target: h.target, log };
}

/** NoteRecord → Note mockup ({id,title,body,color?,pin,ts,folder?}; folder hanya bila tidak kosong). */
export function toNote(n: NoteRecord): Note {
  const o: Note = { id: n.id, title: n.title, body: n.body, pin: n.pin, ts: n.updatedAt };
  if (n.color) o.color = n.color;
  if (n.folderId) o.folder = n.folderId;
  return o;
}

export function toMoodMap(rows: MoodRecord[]): MoodMap {
  const m: MoodMap = {};
  rows
    .slice()
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
    .forEach((r) => {
      m[r.date] = { v: r.v, tags: r.tags.slice() };
    });
  return m;
}

export interface RawTables {
  habits: HabitRecord[];
  logs: LogRecord[];
  notes: NoteRecord[];
  folders: FolderRecord[];
  mood: MoodRecord[];
  reminders: Reminder[];
  settings: Settings;
  profile: Profile;
}

/** Rakit objek S mockup dari isi tabel (murni). Habits berurut position. */
export function assemble(t: RawTables | DbRecords): AppData {
  const byHabit = new Map<string, LogRecord[]>();
  t.logs.forEach((l) => {
    const a = byHabit.get(l.habitId);
    if (a) a.push(l);
    else byHabit.set(l.habitId, [l]);
  });
  const habits = t.habits
    .slice()
    .sort((a, b) => a.position - b.position)
    .map((h) => toHabit(h, byHabit.get(h.id) || []));
  return {
    habits,
    set: { ...DEFAULT_SETTINGS, ...t.settings },
    notes: t.notes.map(toNote),
    mood: toMoodMap(t.mood),
    rem: t.reminders.map((r) => ({ ...r })),
    folders: t.folders.map((f) => ({ id: f.id, name: f.name, color: f.color })),
    profile: { ...DEFAULT_PROFILE, ...t.profile },
  };
}

/** Baca seluruh tabel (satu transaksi baca). */
export async function readTables(): Promise<RawTables> {
  return db.transaction('r', db.allTables, async () => {
    const [habits, logs, notes, folders, mood, reminders, s, p] = await Promise.all([
      db.habits.toArray(),
      db.logs.toArray(),
      db.notes.toArray(),
      db.folders.toArray(),
      db.mood.toArray(),
      db.reminders.toArray(),
      db.singletons.get('settings'),
      db.singletons.get('profile'),
    ]);
    return {
      habits,
      logs,
      notes,
      folders,
      mood,
      reminders,
      settings: s && s.key === 'settings' ? s.value : { ...DEFAULT_SETTINGS },
      profile: p && p.key === 'profile' ? p.value : { ...DEFAULT_PROFILE },
    };
  });
}

/** Seluruh data dalam bentuk objek S mockup. */
export async function exportData(): Promise<AppData> {
  return assemble(await readTables());
}

/** "Copy data as JSON": JSON.stringify(S, null, 1) seperti mockup (spec §4.1). */
export async function exportJSON(): Promise<string> {
  return JSON.stringify(await exportData(), null, 1);
}

/**
 * Impor JSON ekspor (atau data lama): field yang hilang diisi seperti fill() mockup.
 * Mengganti seluruh data. Melempar Error('Invalid data') bila bukan objek dengan array habits.
 */
export async function importJSON(text: string): Promise<void> {
  let o: unknown;
  try {
    o = JSON.parse(text);
  } catch {
    throw new Error('Invalid data');
  }
  if (!o || typeof o !== 'object' || !Array.isArray((o as LegacyData).habits)) throw new Error('Invalid data');
  await writeAppData(db, fillLegacy(o as LegacyData));
  scheduleBackup();
}

/** "Reset to sample data": S = fresh() (habit, note, mood, reminder, folder, settings) dan profil dikosongkan. */
export async function resetToSample(now: Date = new Date()): Promise<void> {
  await writeAppData(db, fresh(now), now.getTime());
  scheduleBackup();
}

/**
 * "Reset all data": kosongkan habit + log, note, folder, mood, dan reminder.
 * Profil dan settings dipertahankan. meta.seededAt dijaga supaya bootstrap tidak mengisi data contoh lagi
 * saat app dibuka ulang. Jadwal notifikasi native disegarkan (reminder sudah kosong).
 */
export async function resetAllData(now: Date = new Date()): Promise<void> {
  await db.transaction('rw', db.allTables, async () => {
    await Promise.all([db.habits.clear(), db.logs.clear(), db.notes.clear(), db.folders.clear(), db.mood.clear(), db.reminders.clear()]);
    const m = await db.singletons.get('meta');
    const value: Meta = m && m.key === 'meta' ? m.value : {};
    await db.singletons.put({ key: 'meta', value: { ...value, seededAt: value.seededAt ?? now.getTime() } });
  });
  void import('../platform/notifications')
    .then((mod) => mod.rescheduleAll())
    .catch(() => {
      /* web */
    });
  scheduleBackup();
}

/** "Delete all habits": hanya habit dan lognya. Note, mood, reminder, settings, profil tetap. */
export async function deleteAllHabits(): Promise<void> {
  await db.transaction('rw', db.habits, db.logs, async () => {
    await db.logs.clear();
    await db.habits.clear();
  });
  scheduleBackup();
}
