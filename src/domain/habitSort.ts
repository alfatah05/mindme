// Urutan habit (menu sort Habits). Tidak disimpan. Sama dengan sorted() di mockup.
import type { Habit, HabitSortMode } from './types';
import { isDone, streak } from './metrics';

/**
 * @param day hari terpilih di strip (hari ini atau kemarin), untuk mode 'todo'.
 * @param today hari ini, untuk streak.
 * Array.prototype.sort stabil, jadi urutan asli dipertahankan untuk nilai sama.
 */
export function sortHabits(habits: Habit[], mode: HabitSortMode, day: Date, today: Date): Habit[] {
  const a = habits.slice();
  if (mode === 'streak') a.sort((x, y) => streak(y, today) - streak(x, today));
  if (mode === 'todo') a.sort((x, y) => (isDone(x, day) ? 1 : 0) - (isDone(y, day) ? 1 : 0));
  return a;
}
