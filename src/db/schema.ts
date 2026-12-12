// Tipe record Dexie (BUILD.md §6) + konversi dari/ke bentuk mockup (AppData).
import type { AppData, Folder, Habit, MoodEntry, Note, Profile, Reminder, Settings } from '../domain/types';

export interface HabitRecord {
  id: string;
  name: string;
  icon: string;
  color: string;
  /** target per hari 1–6 */
  target: number;
  /** urutan default */
  position: number;
  /** ms epoch */
  createdAt: number;
}

/** Satu baris per habit per hari yang punya check-in. Primary key [habitId+date]. */
export interface LogRecord {
  habitId: string;
  /** 'YYYY-MM-DD' lokal */
  date: string;
  /** ≥ 1; baris dihapus bila kembali ke 0 */
  count: number;
  updatedAt: number;
}

export interface NoteRecord {
  id: string;
  title: string;
  body: string;
  /** warna dari seed mockup; dipertahankan agar ekspor sama */
  color?: string;
  pin: boolean;
  /** = ts di mockup (ms epoch) */
  updatedAt: number;
  /** '' = root (IndexedDB tidak bisa mengindeks null) */
  folderId: string;
}

export type FolderRecord = Folder;

export interface MoodRecord extends MoodEntry {
  /** 'YYYY-MM-DD' */
  date: string;
}

/** Bentuk sama dengan mockup (S.rem[]). */
export type ReminderRecord = Reminder;

export interface Meta {
  /** Hasil cek localStorage['habitgrid.v1']: diimpor, tidak ada, atau rusak. */
  legacy?: 'imported' | 'none' | 'invalid';
  /** ms epoch saat data contoh ditulis. */
  seededAt?: number;
}

export type SingletonRecord =
  | { key: 'settings'; value: Settings }
  | { key: 'profile'; value: Profile }
  | { key: 'meta'; value: Meta };

export type SingletonKey = SingletonRecord['key'];

export const DEFAULT_SETTINGS: Settings = { reminder: true, time: '07:30', haptics: true };
export const DEFAULT_PROFILE: Profile = { name: '', img: '' };

export interface DbRecords {
  habits: HabitRecord[];
  logs: LogRecord[];
  notes: NoteRecord[];
  folders: FolderRecord[];
  mood: MoodRecord[];
  reminders: ReminderRecord[];
  settings: Settings;
  profile: Profile;
}

/** AppData (bentuk mockup) → record Dexie. `now` dipakai untuk createdAt/updatedAt. */
export function appDataToRecords(data: AppData, now: number = Date.now()): DbRecords {
  const habits: HabitRecord[] = [];
  const logs: LogRecord[] = [];
  data.habits.forEach((h: Habit, i) => {
    habits.push({ id: h.id, name: h.name, icon: h.icon, color: h.color, target: h.target, position: i, createdAt: now });
    for (const date in h.log) {
      const count = h.log[date];
      if (count > 0) logs.push({ habitId: h.id, date, count, updatedAt: now });
    }
  });
  const notes: NoteRecord[] = data.notes.map((n: Note) => {
    const r: NoteRecord = { id: n.id, title: n.title || '', body: n.body || '', pin: !!n.pin, updatedAt: n.ts, folderId: n.folder || '' };
    if (n.color) r.color = n.color;
    return r;
  });
  const mood: MoodRecord[] = Object.keys(data.mood).map((date) => ({ date, v: data.mood[date].v, tags: (data.mood[date].tags || []).slice() }));
  return {
    habits,
    logs,
    notes,
    folders: data.folders.map((f) => ({ id: f.id, name: f.name, color: f.color })),
    mood,
    reminders: data.rem.map((r) => ({ ...r })),
    settings: { ...DEFAULT_SETTINGS, ...data.set },
    profile: { ...DEFAULT_PROFILE, ...data.profile },
  };
}
