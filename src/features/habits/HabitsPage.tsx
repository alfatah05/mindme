// Tab Habits (viewHabits mockup): WeekStrip + .grid 2 kolom, empty state, apill sort + add.
//
// Model render meniru mockup:
// - "render penuh" (render() mockup: ganti sort, ganti hari, check-in saat sort bukan default, habit
//   bertambah/berkurang, visibilitychange tanpa sheet) => strip dan semua kartu dipasang ulang (seq++),
//   class intro hilang.
// - check-in saat sort default => HANYA kartu itu dipasang ulang (el.outerHTML=cardHTML(h,0)), strip dipertahankan
//   supaya cincin bertransisi (updWeek). Kartu lain tidak dirender ulang.
// - Simpan edit habit => render penuh (save();render() mockup), lewat forceFull.
// - Sheet detail dipasang ulang setiap habit berubah (sh.innerHTML=detailHTML(h)), scrollTop dipertahankan.
import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import type { Habit, HabitSortMode } from '../../domain/types';
import { tk } from '../../domain/dates';
import { sortHabits } from '../../domain/habitSort';
import { TopBar, TopButton } from '../../components/TopBar';
import { Sheet } from '../../components/Sheet';
import { EmptyState } from '../../components/EmptyState';
import * as habitRepo from '../../repo/habitRepo';
import { useAppData } from '../../hooks/useAppData';
import { useToday } from '../../hooks/useToday';
import { useUi, type HabitDraft } from '../../store/uiStore';
import { toast } from '../../store/toastStore';
import { usePageIntro } from '../../app/pageIntro';
import { WeekStrip } from './WeekStrip';
import { HabitCard } from './HabitCard';
import { selDay, useHabitActions } from './useHabitActions';
import { HabitDetailSheet } from './HabitDetailSheet';
import { HabitFormSheet } from './HabitFormSheet';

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
export function nextView(prev: ViewState, habits: Habit[], sort: HabitSortMode, back: boolean, today: string, vis: number, forceFull = false): ViewState {
  const ids = habits.map((h) => h.id).join(',');
  let full = prev.sort !== null && (prev.sort !== sort || prev.back !== back || prev.today !== today || prev.vis !== vis || prev.ids !== ids);
  const ver = new Map(prev.ver);
  if (!full && prev.sort !== null) {
    for (const h of habits) {
      const old = prev.refs.get(h.id);
      if (old && old !== h) {
        if (sort === 'default' && !forceFull) ver.set(h.id, (ver.get(h.id) ?? 0) + 1);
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
  const intro = usePageIntro('main');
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
  const forceFull = useRef(false);
  const habits = data?.habits;
  if (habits) {
    const prev = view.current;
    view.current = nextView(prev, habits, sort, back, tk(today), vis, forceFull.current);
    if (forceFull.current && view.current.seq !== prev.seq) forceFull.current = false;
  }
  const v = view.current;

  // ---- sheet detail / form ----
  const sheet = useUi((s) => s.sheet);
  const draft = useUi((s) => s.draft);
  const sheetRef = useRef<HTMLDivElement>(null);
  const showSheet = sheet?.type === 'detail' || sheet?.type === 'add';
  const detail = sheet?.type === 'detail' ? habits?.find((h) => h.id === sheet.id) : undefined;
  // versi isi detail: naik setiap objek habit berubah -> isi dipasang ulang seperti renderSheet()
  const dver = useRef<{ h: Habit | undefined; v: number }>({ h: undefined, v: 0 });
  if (detail && dver.current.h !== detail) dver.current = { h: detail, v: dver.current.v + 1 };

  // renderSheet(): habit tidak ada lagi -> tutup.
  useEffect(() => {
    if (sheet?.type === 'detail' && habits && !detail) useUi.getState().closeSheet();
  }, [sheet, habits, detail]);

  // Ganti isi detail <-> form: $('.sheet').scrollTop=0 dilakukan <Sheet swapKey> saat isi baru tampil.
  // Check-in di detail tidak mengubah scrollTop.
  const sheetType = showSheet ? sheet!.type : null;

  const onDetailCheck = useCallback((h: Habit) => void checkIn(h, true), [checkIn]);

  const onEdit = useCallback((h: Habit) => {
    useUi.getState().swapSheet({ type: 'add' }, { id: h.id, name: h.name, icon: h.icon, color: h.color, target: h.target });
  }, []);

  const onDelete = useCallback(async (h: Habit) => {
    useUi.getState().closeSheet();
    await habitRepo.remove(h.id);
    toast('Habit deleted');
  }, []);

  const patch = useCallback((p: Partial<HabitDraft>) => useUi.getState().patchDraft(p), []);

  const submit = useCallback(async () => {
    const ui = useUi.getState();
    const d = ui.draft as HabitDraft | null;
    if (!d) return;
    const nm = d.name.trim();
    if (!nm) return;
    const input = { name: nm, icon: d.icon, color: d.color, target: d.target };
    if (d.id) {
      const old = habits?.find((x) => x.id === d.id);
      if (old && (old.name !== nm || old.icon !== d.icon || old.color !== d.color || old.target !== d.target)) forceFull.current = true;
      await habitRepo.update(d.id, input);
      useUi.getState().swapSheet({ type: 'detail', id: d.id });
      toast('Habit saved');
      return;
    }
    ui.closeSheet();
    ui.setSort('default');
    await habitRepo.create(input);
    toast('Added ' + nm);
    setTimeout(() => document.getElementById('main')?.scrollTo({ top: 99999, behavior: 'smooth' }), 150);
  }, [habits]);

  let sheetBody = null;
  if (sheet?.type === 'detail' && detail)
    sheetBody = <HabitDetailSheet key={dver.current.v} habit={detail} today={today} onCheck={onDetailCheck} onEdit={onEdit} onDelete={onDelete} />;
  else if (sheet?.type === 'add' && draft && 'icon' in draft) sheetBody = <HabitFormSheet draft={draft as HabitDraft} onChange={patch} onSubmit={submit} />;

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
        <EmptyState
          icon="grid"
          color="#7BE05A"
          title="Start your first habit"
          text="Pick something small, check in every day and watch your streak grow."
          action="New habit"
          onAction={openAdd}
        />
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

  // class intro hanya pada render pertama / kembali dari sub; render penuh berikutnya tanpa intro.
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
      <Sheet show={showSheet} sheetRef={sheetRef} swapKey={sheetType}>
        {sheetBody}
      </Sheet>
    </div>
  );
}
