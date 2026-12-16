// State UI sementara = objek ui di mockup. Tab aktif TIDAK di sini (itu route).
import { create } from 'zustand';
import { useState } from 'react';
import type { AnalyzeRange, HabitSortMode, ReminderFreq } from '../domain/types';
import { COLORS } from '../domain/constants';
import { today } from '../domain/dates';

/** Nama "tab" mockup (ui.tab). */
export type TabName = 'habits' | 'notes' | 'mood' | 'reminder' | 'note' | 'more' | 'analyze' | 'recap' | 'profile' | 'editprofile';

export type NoteSort = 'new' | 'old' | 'az';

export interface HabitDraft {
  id?: string;
  name: string;
  icon: string;
  color: string;
  target: number;
}

export interface FolderDraft {
  id?: string;
  name: string;
  color: string;
}

export interface ReminderDraft {
  id?: string;
  kind: 'event' | 'routine';
  title: string;
  date: string;
  time: string;
  freq: ReminderFreq;
  days: number[];
  dom: number;
  color: string;
  on: boolean;
}

export interface NoteEditDraft {
  id: string;
  title: string;
  body: string;
  folder: string;
  pin: boolean;
  ts: number;
}

export type Draft = HabitDraft | FolderDraft | ReminderDraft | NoteEditDraft;

export type SheetState =
  | { type: 'detail'; id: string }
  | { type: 'add' }
  | { type: 'rem' }
  | { type: 'fld' }
  | { type: 'restore' };

export interface MenuItem {
  label: string;
  danger?: boolean;
  sel?: boolean;
  fn: () => void;
}

export interface MenuState {
  anchor: { top: number; bottom: number; left: number; right: number };
  items: MenuItem[];
  seq: number;
}

export type ConfirmKey = 'del' | 'rdel' | 'reset' | 'wipe' | 'erase' | null;

export interface UiState {
  intro: boolean;
  sort: HabitSortMode;
  range: AnalyzeRange;
  off: number;
  year: number;
  sel: number | null;
  nsort: NoteSort;
  folder: string | null;
  back: boolean;
  confirm: ConfirmKey;
  pop: string | null;
  mx: number | null;
  from: TabName | null;
  editFrom: 'profile' | null;
  sheet: SheetState | null;
  draft: Draft | null;
  menu: MenuState | null;
}

export interface UiActions {
  set: (patch: Partial<UiState>) => void;
  setSort: (s: HabitSortMode) => void;
  setNoteSort: (s: NoteSort) => void;
  setRange: (r: AnalyzeRange) => void;
  setOff: (o: number) => void;
  setSel: (i: number | null) => void;
  setYear: (y: number) => void;
  setBack: (b: boolean) => void;
  setPop: (id: string | null) => void;
  setMx: (x: number | null) => void;
  askConfirm: (k: Exclude<ConfirmKey, null>) => void;
  clearConfirm: () => void;
  openSheet: (s: SheetState, draft?: Draft | null) => void;
  swapSheet: (s: SheetState, draft?: Draft | null) => void;
  closeSheet: () => void;
  setDraft: (d: Draft | null) => void;
  patchDraft: (p: Partial<Draft>) => void;
  openAdd: () => void;
  openMenu: (anchor: Element, items: MenuItem[]) => void;
  closeMenu: () => void;
  resetForNav: () => void;
}

export type UiStore = UiState & UiActions;

let confirmTimer: ReturnType<typeof setTimeout> | undefined;

export const randomColor = (): string => COLORS[Math.floor(Math.random() * COLORS.length)];

export const useUi = create<UiStore>((set, get) => ({
  intro: true,
  sort: 'default',
  range: 'week',
  off: 0,
  year: today().getFullYear(),
  sel: null,
  nsort: 'new',
  folder: null,
  back: false,
  confirm: null,
  pop: null,
  mx: null,
  from: null,
  editFrom: null,
  sheet: null,
  draft: null,
  menu: null,

  set: (patch) => set(patch),
  setSort: (sort) => set({ sort }),
  setNoteSort: (nsort) => set({ nsort }),
  setRange: (range) => set({ range, off: 0, sel: null }),
  setOff: (off) => set({ off, sel: null }),
  setSel: (sel) => set({ sel }),
  setYear: (year) => set({ year }),
  setBack: (back) => set({ back }),
  setPop: (pop) => set({ pop }),
  setMx: (mx) => set({ mx }),
  askConfirm: (k) => {
    set({ confirm: k });
    clearTimeout(confirmTimer);
    confirmTimer = setTimeout(() => {
      if (get().confirm === k) set({ confirm: null });
    }, 3000);
  },
  clearConfirm: () => {
    clearTimeout(confirmTimer);
    set({ confirm: null });
  },
  openSheet: (sheet, draft) => set(draft === undefined ? { sheet } : { sheet, draft }),
  swapSheet: (sheet, draft) => set(draft === undefined ? { sheet, confirm: null } : { sheet, draft, confirm: null }),
  closeSheet: () => {
    clearTimeout(confirmTimer);
    set({ sheet: null, confirm: null });
  },
  setDraft: (draft) => set({ draft }),
  patchDraft: (p) => {
    const d = get().draft;
    if (d) set({ draft: { ...d, ...p } as Draft });
  },
  openAdd: () => set({ draft: { name: '', icon: 'star', color: randomColor(), target: 1 }, sheet: { type: 'add' } }),
  openMenu: (anchor, items) => {
    const r = anchor.getBoundingClientRect();
    set((s) => ({ menu: { anchor: { top: r.top, bottom: r.bottom, left: r.left, right: r.right }, items, seq: (s.menu?.seq ?? 0) + 1 } }));
  },
  closeMenu: () => set({ menu: null }),
  resetForNav: () => set({ sel: null, back: false, mx: null }),
}));

export function useIntroOnce(): boolean {
  const [v] = useState(() => useUi.getState().intro);
  return v;
}
