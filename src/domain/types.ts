// Tipe data. Bentuk mengikuti objek S di mockup (MindMe.html) agar ekspor/impor JSON identik (spec §4.1).

/** Kunci tanggal lokal 'YYYY-MM-DD'. */
export type DayKey = string;

export interface Habit {
  id: string;
  name: string;
  icon: string;
  color: string;
  /** Target check-in per hari, 1–6. */
  target: number;
  /** Peta tanggal → jumlah check-in (≥1). Tanggal tanpa check-in tidak ada di peta. */
  log: Record<DayKey, number>;
}

export interface Note {
  id: string;
  title: string;
  body: string;
  /** Warna dari seed mockup (tidak dipakai UI, dipertahankan agar format sama). */
  color?: string;
  pin: boolean;
  /** Waktu ubah terakhir (ms epoch). */
  ts: number;
  /** id folder; kosong/undefined = root. */
  folder?: string;
}

export interface Folder {
  id: string;
  name: string;
  color: string;
}

export interface MoodEntry {
  /** Nilai 1–5. */
  v: number;
  tags: string[];
}

export type MoodMap = Record<DayKey, MoodEntry>;

export type ReminderFreq = 'daily' | 'weekly' | 'monthly';

interface ReminderBase {
  id: string;
  title: string;
  /** 'HH:MM' */
  time: string;
  color: string;
  on: boolean;
}

export interface EventReminder extends ReminderBase {
  kind: 'event';
  /** 'YYYY-MM-DD' */
  date: string;
  /** ms epoch saat ditandai Done. Kosong = belum dikonfirmasi. */
  doneAt?: number;
}

export interface RoutineReminder extends ReminderBase {
  kind: 'routine';
  freq: ReminderFreq;
  /** 0 = Senin … 6 = Minggu (dipakai freq weekly). */
  days: number[];
  /** Tanggal 1–31 (dipakai freq monthly). */
  dom: number;
  /** ms epoch awal pelacakan. Kemunculan sebelum ini tidak dihitung Missed. */
  since?: number;
  /** Kemunculan yang sudah dikonfirmasi: 'YYYY-MM-DD' → ms epoch saat ditandai Done. */
  done?: Record<DayKey, number>;
}

export type Reminder = EventReminder | RoutineReminder;

/** Reminder bentuk lama (sebelum kind), dimigrasi di Stage 3A. */
export interface LegacyReminder {
  id: string;
  label: string;
  time: string;
  days: number[];
  habit?: string;
  on: boolean;
}

/** Input minimum untuk atOf(): cukup field yang dibaca. */
export interface ReminderLike {
  kind?: 'event' | 'routine';
  time?: string;
  date?: string;
  freq?: ReminderFreq;
  days?: number[];
  dom?: number;
}

export interface Profile {
  name: string;
  /** data URL atau URL; '' = tanpa foto. */
  img: string;
}

export interface Settings {
  /** Daily check-in aktif. */
  reminder: boolean;
  /** 'HH:MM' */
  time: string;
  haptics: boolean;
}

/** Bentuk objek S di mockup = format "Copy data as JSON". */
export interface AppData {
  habits: Habit[];
  set: Settings;
  folders: Folder[];
  notes: Note[];
  mood: MoodMap;
  rem: Reminder[];
  profile: Profile;
}

export type AnalyzeRange = 'week' | 'month' | 'year';
export type HabitSortMode = 'default' | 'streak' | 'todo';
