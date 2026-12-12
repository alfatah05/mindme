// Data aplikasi reaktif dalam bentuk objek S mockup: {habits(log map), set, notes, mood, rem, folders, profile}.
// Objek habit/note/folder/reminder yang tidak berubah dipertahankan identitasnya antar update,
// sehingga komponen ber-memo (mis. kartu habit) hanya render ulang bila datanya sendiri berubah.
import { useRef } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { assemble, readTables } from '../repo/dataRepo';
import type { AppData, Habit } from '../domain/types';

const sameHabit = (a: Habit, b: Habit): boolean => {
  if (a.id !== b.id || a.name !== b.name || a.icon !== b.icon || a.color !== b.color || a.target !== b.target) return false;
  const ka = Object.keys(a.log);
  const kb = Object.keys(b.log);
  if (ka.length !== kb.length) return false;
  for (const k of ka) if (a.log[k] !== b.log[k]) return false;
  return true;
};

const sameJSON = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

function reuseList<T extends { id: string }>(prev: T[] | undefined, next: T[], eq: (a: T, b: T) => boolean): T[] {
  if (!prev) return next;
  const map = new Map(prev.map((x) => [x.id, x]));
  let changed = prev.length !== next.length;
  const out = next.map((x, i) => {
    const p = map.get(x.id);
    const v = p && eq(p, x) ? p : x;
    if (v !== prev[i]) changed = true;
    return v;
  });
  return changed ? out : prev;
}

/** Gabungkan data baru dengan data lama: pertahankan referensi yang isinya sama (murni, dites). */
export function reuseAppData(prev: AppData | undefined, next: AppData): AppData {
  if (!prev) return next;
  const out: AppData = {
    habits: reuseList(prev.habits, next.habits, sameHabit),
    set: sameJSON(prev.set, next.set) ? prev.set : next.set,
    notes: reuseList(prev.notes, next.notes, sameJSON),
    mood: sameJSON(prev.mood, next.mood) ? prev.mood : next.mood,
    rem: reuseList(prev.rem, next.rem, sameJSON),
    folders: reuseList(prev.folders, next.folders, sameJSON),
    profile: sameJSON(prev.profile, next.profile) ? prev.profile : next.profile,
  };
  const same = (Object.keys(out) as (keyof AppData)[]).every((k) => out[k] === prev[k]);
  return same ? prev : out;
}

/** undefined hanya sesaat pada render pertama (sebelum query IndexedDB selesai). */
export function useAppData(): AppData | undefined {
  const prev = useRef<AppData | undefined>(undefined);
  const raw = useLiveQuery(async () => assemble(await readTables()), []);
  if (raw) prev.current = reuseAppData(prev.current, raw);
  return prev.current;
}
