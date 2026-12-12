// Path route + pemetaan ke "tab" mockup + navigasi go()/back() yang meniru SUBT, ui.from, ui.editFrom, tabOf().
import { useCallback } from 'react';
import { matchPath, useLocation, useNavigate } from 'react-router-dom';
import { useUi, type TabName } from '../store/uiStore';

export const PATHS = {
  habits: '/',
  notes: '/notes',
  folder: '/notes/folder/:id',
  note: '/notes/edit/:id?',
  mood: '/mood',
  reminder: '/reminders',
  more: '/more',
  analyze: '/more/analyze',
  recap: '/more/recap',
  profile: '/profile',
  editprofile: '/more/edit-profile',
} as const;

export const folderPath = (id: string): string => '/notes/folder/' + encodeURIComponent(id);
export const notePath = (id?: string): string => '/notes/edit' + (id ? '/' + encodeURIComponent(id) : '');

/** Sub halaman (SUBT di mockup) dengan judulnya. */
export const SUBT: Partial<Record<TabName, string>> = {
  note: 'Notes',
  editprofile: 'Edit profile',
  more: 'More',
  analyze: 'Analyze',
  recap: 'Recap',
  profile: 'Profile',
};

export const isSub = (t: TabName): boolean => !!SUBT[t];

/** 4 tab utama: [tab, ikon, label]. */
export const TABS: [TabName, string, string][] = [
  ['habits', 'grid', 'Habits'],
  ['notes', 'note', 'Notes'],
  ['mood', 'm4', 'Mood'],
  ['reminder', 'bell', 'Reminders'],
];

export interface RouteInfo {
  tab: TabName;
  /** id folder bila di /notes/folder/:id */
  folderId?: string;
  /** id note bila di /notes/edit/:id */
  noteId?: string;
}

/** pathname → tab mockup. Path tidak dikenal → habits. */
export function routeInfo(pathname: string): RouteInfo {
  const f = matchPath(PATHS.folder, pathname);
  if (f) return { tab: 'notes', folderId: f.params.id };
  const n = matchPath(PATHS.note, pathname);
  if (n) return { tab: 'note', noteId: n.params.id };
  const order: TabName[] = ['notes', 'mood', 'reminder', 'more', 'analyze', 'recap', 'profile', 'editprofile'];
  for (const t of order) if (matchPath(PATHS[t], pathname)) return { tab: t };
  return { tab: 'habits' };
}

export function pathOf(t: TabName): string {
  return t === 'note' ? notePath() : PATHS[t];
}

/** tabOf() mockup: tab yang menyala di tab bar. Sub halaman → tab asal (ui.from) atau habits. */
export function tabOf(t: TabName, from: TabName | null): TabName {
  return isSub(t) ? from || 'habits' : t;
}

/** Scroll #main ke atas tanpa animasi (setiap pindah halaman). */
export function scrollMainTop(): void {
  const m = document.getElementById('main');
  if (m) m.scrollTo(0, 0);
}

/**
 * Tujuan tombol kembali (#b-back mockup), murni agar mudah dites:
 * - editor note → daftar Notes (folder yang sedang dibuka bila ada)
 * - editprofile yang dibuka dari Profile → Profile
 * - folder Notes → root Notes
 * - analyze / recap / editprofile → More
 * - lainnya (more, profile) → ui.from atau habits
 */
export function backTarget(info: RouteInfo, ui: { from: TabName | null; editFrom: 'profile' | null; folder: string | null }): { path: string; viaGo: boolean; tab: TabName } {
  const t = info.tab;
  if (t === 'note') return { path: ui.folder ? folderPath(ui.folder) : PATHS.notes, viaGo: false, tab: 'notes' };
  if (t === 'editprofile' && ui.editFrom) return { path: PATHS.profile, viaGo: true, tab: 'profile' };
  if (t === 'notes' && info.folderId) return { path: PATHS.notes, viaGo: false, tab: 'notes' };
  const to: TabName = t === 'analyze' || t === 'recap' || t === 'editprofile' ? 'more' : ui.from || 'habits';
  return { path: pathOf(to), viaGo: true, tab: to };
}

export interface Nav {
  info: RouteInfo;
  /** tab yang menyala di tab bar */
  active: TabName;
  /** go(tab) mockup: no-op bila sama; catat from saat masuk sub halaman dari tab utama; reset sel/back/mx. */
  go: (t: TabName) => void;
  back: () => void;
  openFolder: (id: string) => void;
  openNote: (id?: string) => void;
  /** Edit profile dari tombol edit di Profile (ui.editFrom='profile'). */
  editProfileFromProfile: () => void;
}

export function useNav(): Nav {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const info = routeInfo(pathname);
  const from = useUi((s) => s.from);

  const go = useCallback(
    (to: TabName) => {
      const cur = routeInfo(window.location.hash.slice(1) || '/');
      if (cur.tab === to) return;
      const ui = useUi.getState();
      const patch: Partial<typeof ui> = { sel: null, back: false, mx: null };
      if (!isSub(cur.tab) && isSub(to)) patch.from = cur.tab;
      if (to === 'notes') patch.folder = null;
      ui.set(patch);
      navigate(pathOf(to));
    },
    [navigate],
  );

  const back = useCallback(() => {
    const cur = routeInfo(window.location.hash.slice(1) || '/');
    const ui = useUi.getState();
    const b = backTarget(cur, ui);
    if (cur.tab === 'editprofile' && ui.editFrom) ui.set({ editFrom: null });
    if (b.viaGo) {
      go(b.tab);
      return;
    }
    if (cur.tab === 'notes') ui.set({ folder: null });
    navigate(b.path);
  }, [go, navigate]);

  const openFolder = useCallback(
    (id: string) => {
      useUi.getState().set({ folder: id });
      navigate(folderPath(id));
    },
    [navigate],
  );

  const openNote = useCallback(
    (id?: string) => {
      const cur = routeInfo(window.location.hash.slice(1) || '/');
      const ui = useUi.getState();
      const patch: Partial<typeof ui> = { sel: null, back: false, mx: null };
      if (!isSub(cur.tab)) patch.from = cur.tab;
      ui.set(patch);
      navigate(notePath(id));
    },
    [navigate],
  );

  const editProfileFromProfile = useCallback(() => {
    useUi.getState().set({ editFrom: 'profile' });
    go('editprofile');
  }, [go]);

  return { info, active: tabOf(info.tab, from), go, back, openFolder, openNote, editProfileFromProfile };
}
