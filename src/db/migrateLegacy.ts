// Migrasi data mockup lama: localStorage['habitgrid.v1'] → Dexie, sekali jalan (ditandai di singletons 'meta').
import type { AppData, Habit, LegacyReminder, Reminder } from '../domain/types';
import { STORAGE_KEY } from '../domain/constants';
import type { MindMeDB } from './db';
import type { Meta } from './schema';
import { DEFAULT_PROFILE, DEFAULT_SETTINGS } from './schema';
import { extras, writeAppData } from './seed';

/** Objek mentah dari localStorage (bisa tidak lengkap / reminder bentuk lama). */
export type LegacyData = Partial<Omit<AppData, 'rem'>> & { habits: Habit[]; rem?: (Reminder | LegacyReminder)[] };

const isLegacyRem = (r: Reminder | LegacyReminder): r is LegacyReminder => !(r as Reminder).kind;

/**
 * Lengkapi data lama, persis fill(o) di mockup:
 * field hilang diisi dari extras(); folder baru → n1,n2 ke f0 dan n5 ke f1;
 * reminder {label,time,days,habit} → routine mingguan (warna dari habit), lalu ditambah event contoh.
 * Tambahan (mockup juga mengisinya lewat fresh()/default): set yang hilang → default.
 */
export function fillLegacy(o: LegacyData, now: Date = new Date()): AppData {
  const x = extras(o.habits, now);
  const notes = o.notes ?? x.notes;
  const mood = o.mood ?? x.mood;
  const profile = o.profile ?? { ...DEFAULT_PROFILE };
  let rem: (Reminder | LegacyReminder)[] = o.rem ?? x.rem;
  let folders = o.folders;
  if (!folders) {
    folders = x.folders;
    notes.forEach((n) => {
      if (n.id === 'n1' || n.id === 'n2') n.folder = 'f0';
      if (n.id === 'n5') n.folder = 'f1';
    });
  }
  if (rem.some(isLegacyRem)) {
    rem = rem
      .map((r): Reminder => {
        if (!isLegacyRem(r)) return r;
        const h = r.habit ? o.habits.find((q) => q.id === r.habit) : undefined;
        return { id: r.id, kind: 'routine', title: r.label, freq: 'weekly', time: r.time, days: r.days, dom: 1, color: h ? h.color : '#7BE05A', on: r.on };
      })
      .concat(x.rem.filter((r) => r.kind === 'event'));
  }
  return {
    habits: o.habits,
    set: { ...DEFAULT_SETTINGS, ...(o.set || {}) },
    folders,
    notes,
    mood,
    rem: rem as Reminder[],
    profile,
  };
}

/** Baca localStorage lama. null = tidak ada; 'invalid' = ada tapi rusak/tidak punya habits. */
export function readLegacy(storage: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage): LegacyData | null | 'invalid' {
  let raw: string | null = null;
  try {
    raw = storage ? storage.getItem(STORAGE_KEY) : null;
  } catch {
    return null;
  }
  if (!raw) return null;
  try {
    const o = JSON.parse(raw);
    return o && Array.isArray(o.habits) ? (o as LegacyData) : 'invalid';
  } catch {
    return 'invalid';
  }
}

async function getMeta(db: MindMeDB): Promise<Meta> {
  const m = await db.singletons.get('meta');
  return m && m.key === 'meta' ? m.value : {};
}

/**
 * Impor data lama bila belum pernah dicek. Mengganti isi DB (dipanggil sebelum seed di bootstrap).
 * localStorage tidak dihapus (tidak merusak data asli). Mengembalikan true bila ada yang diimpor.
 */
export async function migrateLegacy(db: MindMeDB, now: Date = new Date(), storage?: Pick<Storage, 'getItem'>): Promise<boolean> {
  return db.transaction('rw', db.allTables, async () => {
    const meta = await getMeta(db);
    if (meta.legacy) return false;
    const found = readLegacy(storage ?? globalThis.localStorage);
    let status: Meta['legacy'] = 'none';
    if (found === 'invalid') status = 'invalid';
    else if (found) {
      await writeAppData(db, fillLegacy(found, now), now.getTime());
      status = 'imported';
    }
    await db.singletons.put({ key: 'meta', value: { ...meta, legacy: status } });
    return status === 'imported';
  });
}
