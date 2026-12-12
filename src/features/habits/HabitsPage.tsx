// Tab Habits (viewHabits mockup): WeekStrip + .grid 2 kolom, empty state, apill sort + add.
//
// Model render meniru mockup:
// - "render penuh" (render() mockup: ganti sort, ganti hari, check-in saat sort bukan default, habit
//   bertambah/berkurang, visibilitychange tanpa sheet) => strip dan semua kartu dipasang ulang (seq++),
//   class intro hilang.
// - check-in saat sort default => HANYA kartu itu dipasang ulang (el.outerHTML=cardHTML(h,0)), strip dipertahankan
//   supaya cincin bertransisi (updWeek). Kartu lain tidak dirender ulang.
import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import type { Habit, HabitSortMode } from '../../domain/types';
import { tk } from '../../domain/dates';
import { sortHabits } from '../../domain/habitSort';
import { TopBar, TopButton } from '../../components/TopBar';
import { useAppData } from '../../hooks/useAppData';
import { useToday } from '../../hooks/useToday';
import { useIntroOnce, useUi } from '../../store/uiStore';
import { toast } from '../../store/toastStore';
import { WeekStrip } from './WeekStrip';
import { HabitCard } from './HabitCard';
import { selDay, useHabitActions } from './useHabitActions';

const SORTS: [HabitSortMode, string][] = [
  ['default', 'Default order'],
  ['streak', 'Longest streak'],
  ['todo', 'Not done first'],
];

interface ViewState {
  seq: number;
  sort: HabitSortMode | null;
  back: boolean;
  today: string;
  vis: number;
  ids: string;
  refs: Map<string, Habit>;
  ver: Map<string, number>;
}

/**
 * Hitung versi tampilan (murni terhadap input; idempoten bila dipanggil ulang dengan input sama,
 * jadi aman untuk render ganda StrictMode). Mengembalikan state baru.
 */
export function nextView(prev: ViewState, habits: Habit[], sort: HabitSortMode, back: boolean, today: string, vis: number): ViewState {
  const ids = habits.map((h) => h.id).join(',');
  let full = prev.sort !== null && (prev.sort !== sort || prev.back !== back || prev.today !== today || prev.vis !== vis || prev.ids !== ids);
  const ver = new Map(prev.ver);
  if (!full && prev.sort !== null) {
    for (const h of habits) {
      const old = prev.refs.get(h.id);
      if (old && old !== h) {
        if (sort === 'default') ver.set(h.id, (ver.get(h.id) ?? 0) + 1);
        else full = true;
      }
    }
  }
  const refs = new Map(habits.map((h) => [h.id, h]));
  return {
    seq: full ? prev.seq + 1 : prev.seq,
    sort,
    back,
    today,
    vis,
    ids,
    refs,
    ver: full ? new Map() : ver,
  };
}

const initialView = (): ViewState => ({ seq: 0, sort: null, back: false, today: '', vis: 0, ids: '', refs: new Map(), ver: new Map() });

export function HabitsPage() {
  const intro = useIntroOnce();
  const data = useAppData();
  const today = useToday();
  const sort = useUi((s) => s.sort);
  const back = useUi((s) => s.back);
  const openAdd = useUi((s) => s.openAdd);
  const { checkIn } = useHabitActions(today);
  const [vis, setVis] = useState(0);

  // visibilitychange mockup: render ulang bila tidak ada sheet.
  useEffect(() => {
    const on = () => {
      if (!document.hidden && !useUi.getState().sheet) setVis((v) => v + 1);
    };
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, []);

  const view = useRef<ViewState>(initialView());
  const habits = data?.habits;
  if (habits) view.current = nextView(view.current, habits, sort, back, tk(today), vis);
  const v = view.current;

  const day = selDay(today, back);

  const onOpen = useCallback((id: string) => useUi.getState().openSheet({ type: 'detail', id }), []);
  const onCheck = useCallback((h: Habit) => void checkIn(h), [checkIn]);

  const pickDay = useCallback((di: number) => {
    if (di > 1) {
      toast('You can edit today and yesterday');
      return;
    }
    const ui = useUi.getState();
    if (ui.back !== (di === 1)) {
      ui.setBack(di === 1);
      toast(di === 1 ? 'Editing yesterday' : 'Back to today');
    }
  }, []);

  const sortMenu = (e: MouseEvent<HTMLButtonElement>) => {
    const ui = useUi.getState();
    ui.openMenu(
      e.currentTarget,
      SORTS.map(([k, label]) => ({ label, sel: ui.sort === k, fn: () => useUi.getState().setSort(k) })),
    );
  };

  let body = null;
  if (habits) {
    if (!habits.length)
      body = (
        <div className="empty">
          No habits yet.
          <br />
          Tap Add to create your first one.
        </div>
      );
    else {
      const list = sortHabits(habits, sort, day, today);
      body = (
        <>
          <WeekStrip key={'w' + v.seq} habits={habits} today={today} back={back} onPick={pickDay} />
          <div className="grid" key={'g' + v.seq}>
            {list.map((h, i) => {
              const ver = v.ver.get(h.id) ?? 0;
              return <HabitCard key={h.id + ':' + ver} habit={h} i={ver ? 0 : i} today={today} day={day} onOpen={onOpen} onCheck={onCheck} />;
            })}
          </div>
        </>
      );
    }
  }

  // class intro hanya pada render pertama; render penuh berikutnya membuat halaman tanpa intro (pageEl mockup).
  const showIntro = intro && v.seq === 0;

  return (
    <div className={'page' + (showIntro ? ' intro' : '')}>
      <TopBar
        title="Habits"
        actions={
          <>
            <TopButton id="b-more" icon="sort" label="Sort habits" onClick={sortMenu} />
            <TopButton id="b-add" icon="plus" label="Add habit" onClick={openAdd} />
          </>
        }
      />
      <section>{body}</section>
    </div>
  );
}
