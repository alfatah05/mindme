// Instance Dexie. Skema versi 1 sesuai BUILD.md §6. Versi berikutnya = version(2).stores(...).upgrade(...).
import Dexie, { type Table } from 'dexie';
import type { FolderRecord, HabitRecord, LogRecord, MoodRecord, NoteRecord, ReminderRecord, SingletonRecord, SingletonKey } from './schema';

export const DB_NAME = 'mindme';

export class MindMeDB extends Dexie {
  habits!: Table<HabitRecord, string>;
  logs!: Table<LogRecord, [string, string]>;
  notes!: Table<NoteRecord, string>;
  folders!: Table<FolderRecord, string>;
  mood!: Table<MoodRecord, string>;
  reminders!: Table<ReminderRecord, string>;
  singletons!: Table<SingletonRecord, SingletonKey>;

  constructor(name: string = DB_NAME) {
    super(name);
    this.version(1).stores({
      habits: 'id, position',
      logs: '[habitId+date], habitId, date',
      notes: 'id, folderId, updatedAt',
      folders: 'id',
      mood: 'date',
      reminders: 'id, kind',
      singletons: 'key',
    });
  }

  /** Semua tabel, untuk transaksi yang menyentuh seluruh data. */
  get allTables() {
    return [this.habits, this.logs, this.notes, this.folders, this.mood, this.reminders, this.singletons];
  }
}

/** Instance tunggal yang dipakai aplikasi (repo mengimpor ini). */
export const db = new MindMeDB();
