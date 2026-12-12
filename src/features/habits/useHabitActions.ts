// checkIn() mockup (spec §5.2) untuk hari terpilih di strip (atau hari ini dari sheet):
// toast "{name} done" (+ " · N day streak" bila streak > 1) / "Undone: {name}", buzz, ui.pop selama 500 ms.
// Kartu yang berubah dipasang ulang sendirian oleh HabitsPage (seperti el.outerHTML=cardHTML(h,0)).
import { useCallback } from 'react';
import type { Habit } from '../../domain/types';
import { addD, tk } from '../../domain/dates';
import { cnt, streak } from '../../domain/metrics';
import * as habitRepo from '../../repo/habitRepo';
import { useUi } from '../../store/uiStore';
import { toast } from '../../store/toastStore';
import { buzz } from '../../platform/haptics';

/** selDay() mockup: kemarin bila ui.back, selain itu hari ini. */
export const selDay = (today: Date, back: boolean): Date => (back ? addD(today, -1) : today);

let popTimer: ReturnType<typeof setTimeout> | undefined;

/**
 * Toast setelah check-in, dihitung dari count baru (n) yang dikembalikan repo.
 * Murni (dites): null bila tidak ada toast (naik tetapi belum mencapai target).
 */
export function checkInToast(h: Habit, dayKey: string, n: number, today: Date): string | null {
  if (n === 0) return 'Undone: ' + h.name;
  if (n < h.target) return null;
  const s = streak({ ...h, log: { ...h.log, [dayKey]: n } }, today);
  return h.name + ' done' + (s > 1 ? ' · ' + s + ' day streak' : '');
}

export function useHabitActions(today: Date) {
  const checkIn = useCallback(
    async (h: Habit, fromSheet = false): Promise<void> => {
      const ui = useUi.getState();
      const day = fromSheet ? today : selDay(today, ui.back);
      const k = tk(day);
      const c = cnt(h, k);
      // ui.pop diset SEBELUM data baru tiba, supaya kartu yang dipasang ulang mendapat class fresh/pop.
      clearTimeout(popTimer);
      if (c >= h.target) ui.setPop(null);
      else {
        ui.setPop(h.id);
        buzz();
      }
      let n: number;
      try {
        n = await habitRepo.checkIn(h.id, k);
      } catch (e) {
        console.error(e);
        return;
      }
      if (n < 0) return;
      const msg = checkInToast(h, k, n, today);
      if (msg) toast(msg);
      // setTimeout(function(){ui.pop=null},500): tanpa render ulang (kartu membaca pop saat dirender).
      popTimer = setTimeout(() => useUi.getState().setPop(null), 500);
    },
    [today],
  );
  return { checkIn };
}
