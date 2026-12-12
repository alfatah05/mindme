// Kerangka mockup: .app > main.scroller#main > #stage, .dockfade, nav.tabbar > .tabs#tabs; .toast#toast di luar .app.
// Mengatur body.nodock, body.prof dan --pc (paintProfile mockup), sinkron haptics, scroll ke atas saat pindah halaman.
// Pindah antar 4 tab utama (gestur ATAU tab bar) memakai animasi panel yang sama: halaman lama tetap terlihat,
// halaman tujuan sudah di-preload dan ikut bergeser — tanpa kedip hitam.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLocation, type Location } from 'react-router-dom';
import { AppRoutes } from './router';
import { isSub, pathOf, routeInfo, scrollMainTop, TABS, useNav } from './routes';
import { TabBar } from '../components/TabBar';
import { Toast } from '../components/Toast';
import { Menu } from '../components/Menu';
import { useAppData } from '../hooks/useAppData';
import { useToday } from '../hooks/useToday';
import { useUi, type TabName } from '../store/uiStore';
import { setHapticsEnabled } from '../platform/haptics';
import { streak } from '../domain/metrics';
import { HeaderBar } from '../components/HeaderBar';
import { SlotContext } from '../store/headerStore';
import { canAnimate, mainIndex } from './motion';
import { PAGE_GAP, resetStage, useSwipeTabs } from './useSwipeTabs';

/** Slot halaman di #stage. Saat geser antar 4 tab utama, halaman lama tetap dirender sebagai slot keluar. */
interface Slot {
  key: string;
  loc: Location;
  cls: string;
  top: number;
}

let slotSeq = 0;
const newKey = () => 's' + ++slotSeq;

/** Posisi atas halaman tetangga di #stage: sejajar tepi atas layar bila sudah di-scroll. */
const peekTop = (m: HTMLElement | null, st: HTMLElement | null): number =>
  m && st ? Math.max(0, m.getBoundingClientRect().top - st.getBoundingClientRect().top) : 0;

/** Halaman tetangga (lokasi sintetis). Key stabil per indeks tab agar preload tidak me-remount. */
interface PeekSlot {
  key: string;
  side: 'l' | 'r';
  loc: Location;
  top: number;
  tab: number;
}
const peekKey = (i: number) => 'peek-' + i;
const peekSlot = (i: number, side: 'l' | 'r', top: number): PeekSlot | null =>
  i < 0 || i >= TABS.length
    ? null
    : {
        key: peekKey(i),
        side,
        top,
        tab: i,
        loc: { pathname: pathOf(TABS[i][0]), search: '', hash: '', state: null, key: 'peek' },
      };

const SNAP_MS = 420;

function panelEls(stage: HTMLElement) {
  let active: HTMLElement | null = null;
  let left: HTMLElement | null = null;
  let right: HTMLElement | null = null;
  stage.querySelectorAll<HTMLElement>(':scope > .pslot').forEach((el) => {
    if (el.classList.contains('out')) return;
    if (el.classList.contains('peek')) {
      if (el.classList.contains('l')) left = el;
      else if (el.classList.contains('r')) right = el;
      return;
    }
    if (!active) active = el;
  });
  return { active, left, right };
}

function setTx(el: HTMLElement | null, x: number | null, transition = '') {
  if (!el) return;
  el.style.transition = transition;
  if (x === null) {
    el.style.transform = '';
    el.style.willChange = '';
  } else {
    el.style.willChange = 'transform';
    el.style.transform = 'translate3d(' + x + 'px,0,0)';
  }
}

export function AppShell() {
  const location = useLocation();
  const { pathname } = location;

  const nav = useNav();
  const mainRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const swiped = useRef(false);
  /** true selama animasi tab-bar (blok gestur & klik ganda) */
  const tabAnim = useRef(false);
  /** Batalkan commit animasi lama saat user klik tab lain lebih cepat */
  const tabTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tabHdrTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tabGen = useRef(0);
  const [peeks, setPeeks] = useState<PeekSlot[]>([]);
  const [headerSlot, setHeaderSlot] = useState('');
  const nearRef = useRef(-1);

  const [slots, setSlots] = useState<Slot[]>(() => [{ key: newKey(), loc: location, cls: '', top: 0 }]);
  const cur = slots[0];

  // Pindah lewat gestur ATAU tab-bar (keduanya set swiped): promote peek → aktif, tanpa remount.
  if (cur.loc !== location && swiped.current) {
    const p = peeks.find((x) => x.loc.pathname === pathname);
    setSlots([p ? { key: p.key, loc: location, cls: '', top: 0 } : { ...cur, loc: location, cls: '' }]);
    setPeeks([]);
    nearRef.current = -1;
  } else if (cur.loc !== location) {
    // Navigasi non-tab-utama (sub halaman, dll.): ganti slot tanpa animasi geser panel.
    // (Animasi enter/exit CSS sengaja tidak dipakai antar tab utama — itu sumber kedip hitam.)
    setSlots([{ key: newKey(), loc: location, cls: '', top: 0 }]);
    setPeeks([]);
    nearRef.current = -1;
  }

  const info = routeInfo(pathname);
  const data = useAppData();
  const today = useToday();
  const tabIdx = mainIndex(info);

  useLayoutEffect(() => {
    if (info.tab === 'notes') useUi.getState().set({ folder: info.folderId ?? null });
  }, [info.tab, info.folderId]);

  // Preload tetangga kiri/kanan di akar tab utama.
  useLayoutEffect(() => {
    const ui = useUi.getState();
    if (tabIdx < 0 || ui.sheet || ui.menu || tabAnim.current || swiped.current) return;
    const top = peekTop(mainRef.current, stageRef.current);
    const next = [peekSlot(tabIdx - 1, 'l', top), peekSlot(tabIdx + 1, 'r', top)].filter((x): x is PeekSlot => !!x);
    setPeeks((prev) => {
      if (prev.length === next.length && prev.every((p, i) => p.tab === next[i].tab && p.key === next[i].key)) {
        if (prev.every((p, i) => p.top === next[i].top)) return prev;
        return next.map((n, i) => ({ ...n, key: prev[i].key }));
      }
      return next;
    });
  }, [tabIdx, pathname]);

  useLayoutEffect(() => {
    setHeaderSlot(cur.key);
  }, [cur.key]);

  const slotsRef = useRef(slots);
  slotsRef.current = slots;
  const peeksRef = useRef(peeks);
  peeksRef.current = peeks;
  const curKeyRef = useRef(cur.key);
  curKeyRef.current = cur.key;

  useSwipeTabs({
    main: mainRef,
    stage: stageRef,
    canStart: () => {
      const ui = useUi.getState();
      if (ui.sheet || ui.menu || tabAnim.current || slotsRef.current.length > 1) return -1;
      return mainIndex(routeInfo(window.location.hash.slice(1) || '/'));
    },
    peek: (l, r) => {
      const top = peekTop(mainRef.current, stageRef.current);
      const next = [peekSlot(l, 'l', top), peekSlot(r, 'r', top)].filter((x): x is PeekSlot => !!x);
      setPeeks((prev) => {
        if (prev.length === next.length && prev.every((p, i) => p.tab === next[i].tab)) {
          return next.map((n, i) => ({ ...n, key: prev[i]?.key ?? n.key, top: n.top }));
        }
        return next;
      });
    },
    commit: (i) => {
      swiped.current = true;
      nearRef.current = -1;
      nav.go(TABS[i][0]);
    },
    cancel: () => {
      nearRef.current = -1;
      setHeaderSlot(curKeyRef.current);
    },
    onNear: (i) => {
      if (i < 0) {
        nearRef.current = -1;
        setHeaderSlot(curKeyRef.current);
        return;
      }
      nearRef.current = i;
      const p = peeksRef.current.find((x) => x.tab === i);
      setHeaderSlot(p ? p.key : curKeyRef.current);
    },
  });

  /** Klik tab bar: animasi panel sama seperti gestur, lalu promote. */
  const onTab = useCallback(
    (tab: TabName) => {
      const to = TABS.findIndex((t) => t[0] === tab);
      if (to < 0) return;

      // Batalkan commit animasi sebelumnya (klik cepat tidak boleh "balik" ke tab lama).
      if (tabTimer.current) {
        clearTimeout(tabTimer.current);
        tabTimer.current = null;
      }
      if (tabHdrTimer.current) {
        clearTimeout(tabHdrTimer.current);
        tabHdrTimer.current = null;
      }
      const gen = ++tabGen.current;

      if (tabAnim.current) {
        tabAnim.current = false;
        resetStage(stageRef.current);
      }

      const from = mainIndex(routeInfo(window.location.hash.slice(1) || '/'));
      if (to === from) return;

      if (from < 0 || !canAnimate()) {
        nav.go(tab);
        return;
      }

      const st = stageRef.current;
      if (!st) {
        nav.go(tab);
        return;
      }

      const dir = to > from ? 1 : -1;
      const side: 'l' | 'r' = dir > 0 ? 'r' : 'l';
      const top = peekTop(mainRef.current, st);
      const incoming = peekSlot(to, side, top);
      if (!incoming) {
        nav.go(tab);
        return;
      }

      tabAnim.current = true;
      setPeeks([incoming]);
      const targetKey = incoming.key;

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (gen !== tabGen.current) return;
          const w = st.offsetWidth + PAGE_GAP;
          const p = panelEls(st);
          const inc = dir > 0 ? p.right : p.left;
          st.classList.add('swiping');

          setTx(p.active, 0);
          setTx(inc, dir * w);

          const ind = document.querySelector<HTMLElement>('#tabs .ind');
          if (ind) {
            ind.style.transition = 'transform ' + SNAP_MS + 'ms var(--ease)';
            ind.style.transform = 'translateX(' + to * 100 + '%)';
          }
          document.querySelectorAll('#tabs .tab').forEach((b, j) => b.classList.toggle('sel', j === to));

          void st.offsetWidth;
          const ease = 'transform ' + SNAP_MS + 'ms var(--ease)';
          setTx(p.active, -dir * w, ease);
          setTx(inc, 0, ease);

          tabHdrTimer.current = setTimeout(() => {
            if (gen !== tabGen.current) return;
            setHeaderSlot(targetKey);
          }, Math.round(SNAP_MS * 0.45));

          tabTimer.current = setTimeout(() => {
            if (gen !== tabGen.current) return;
            tabTimer.current = null;
            if (ind) ind.style.transition = '';
            swiped.current = true;
            tabAnim.current = false;
            nearRef.current = -1;
            nav.go(tab);
          }, SNAP_MS + 20);
        });
      });
    },
    [nav],
  );

  useLayoutEffect(() => {
    if (swiped.current) {
      swiped.current = false;
      resetStage(stageRef.current);
    }
    scrollMainTop();
    useUi.getState().closeMenu();
  }, [pathname]);

  useEffect(() => {
    useUi.getState().set({ intro: false });
  }, []);

  useEffect(() => {
    if (data) setHapticsEnabled(data.set.haptics);
  }, [data?.set.haptics]); // eslint-disable-line react-hooks/exhaustive-deps

  const nodock = isSub(info.tab) || (info.tab === 'notes' && !!info.folderId);
  const prof = info.tab === 'profile';
  const pc = useMemo(() => {
    if (!prof || !data || !data.habits.length) return null;
    return data.habits.slice().sort((a, b) => streak(b, today) - streak(a, today))[0].color;
  }, [prof, data, today]);

  useLayoutEffect(() => {
    const b = document.body;
    b.classList.toggle('nodock', nodock);
    b.classList.toggle('prof', prof);
    if (pc) b.style.setProperty('--pc', pc);
    else b.style.removeProperty('--pc');
  }, [nodock, prof, pc]);

  const hdr = headerSlot || cur.key;

  return (
    <>
      <div className="app">
        <main className="scroller" id="main" ref={mainRef}>
          <HeaderBar slot={hdr} />
          <div id="stage" ref={stageRef}>
            {[
              ...slots.map((s) => ({ key: s.key, loc: s.loc, cls: 'pslot' + s.cls, out: false, top: 0 })),
              ...peeks.map((p) => ({
                key: p.key,
                loc: p.loc,
                cls: 'pslot peek ' + p.side,
                out: false,
                top: p.top,
                peek: true as const,
              })),
            ].map((s) => (
              <div
                key={s.key}
                className={s.cls}
                aria-hidden={'peek' in s ? true : undefined}
                style={s.top ? { top: s.top } : undefined}
              >
                <SlotContext.Provider value={s.key}>
                  <AppRoutes location={s.loc} />
                </SlotContext.Provider>
              </div>
            ))}
          </div>
        </main>
        <div className="dockfade"></div>
        <nav className="tabbar" aria-label="Main">
          <TabBar onTab={onTab} />
        </nav>
      </div>
      <Toast />
      <Menu />
    </>
  );
}
