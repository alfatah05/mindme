// Kerangka mockup: .app > main.scroller#main > #stage, .dockfade, nav.tabbar > .tabs#tabs; .toast#toast di luar .app.
// Mengatur body.nodock, body.prof dan --pc (paintProfile mockup), sinkron haptics, scroll ke atas saat pindah halaman.
// 4 tab utama selalu di-mount (cache) supaya geser tidak pernah menampilkan panel hitam kosong.
// Timer reminder tetap jalan lewat useTick di komponen countdown (bukan bergantung mount/unmount halaman).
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

/** Slot halaman di #stage. */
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

/** Halaman tetangga / cache tab. Key stabil per indeks tab agar tidak me-remount. */
interface PeekSlot {
  key: string;
  side: 'l' | 'r' | 'c';
  loc: Location;
  top: number;
  tab: number;
}
const peekKey = (i: number) => 'peek-' + i;
const tabLoc = (i: number): Location => ({
  pathname: pathOf(TABS[i][0]),
  search: '',
  hash: '',
  state: null,
  key: 'tab-' + i,
});
const peekSlot = (i: number, side: 'l' | 'r' | 'c', top: number): PeekSlot | null =>
  i < 0 || i >= TABS.length
    ? null
    : {
        key: peekKey(i),
        side,
        top,
        tab: i,
        loc: tabLoc(i),
      };

/** Semua 4 tab utama — selalu di-cache saat di strip utama. */
const allMainPeeks = (active: number, top: number): PeekSlot[] =>
  TABS.map((_, i) => ({
    key: peekKey(i),
    side: (i < active ? 'l' : i > active ? 'r' : 'c') as 'l' | 'r' | 'c',
    top: i === active ? 0 : top,
    tab: i,
    loc: tabLoc(i),
  }));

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

  const info = routeInfo(pathname);
  const tabIdx = mainIndex(info);
  const onMain = tabIdx >= 0;

  // Pindah lewat gestur ATAU tab-bar (keduanya set swiped): promote / sinkron cache tab.
  if (cur.loc !== location && swiped.current) {
    if (onMain) {
      // Tetap pakai slot ringan; konten tab utama ada di cache peeks (key stabil).
      setSlots([{ key: peekKey(tabIdx), loc: location, cls: '', top: 0 }]);
      const top = peekTop(mainRef.current, stageRef.current);
      setPeeks(allMainPeeks(tabIdx, top));
    } else {
      const p = peeks.find((x) => x.loc.pathname === pathname);
      setSlots([p ? { key: p.key, loc: location, cls: '', top: 0 } : { ...cur, loc: location, cls: '' }]);
      setPeeks([]);
    }
    nearRef.current = -1;
  } else if (cur.loc !== location) {
    // Navigasi non-geser (sub halaman, dll.).
    setSlots([{ key: newKey(), loc: location, cls: '', top: 0 }]);
    if (onMain) {
      const top = peekTop(mainRef.current, stageRef.current);
      setPeeks(allMainPeeks(tabIdx, top));
    } else {
      setPeeks([]);
    }
    nearRef.current = -1;
  }

  const data = useAppData();
  const today = useToday();

  useLayoutEffect(() => {
    if (info.tab === 'notes') useUi.getState().set({ folder: info.folderId ?? null });
  }, [info.tab, info.folderId]);

  // Cache 4 tab utama selalu hidup saat di strip utama; update side/top saja.
  useLayoutEffect(() => {
    const ui = useUi.getState();
    if (tabIdx < 0 || ui.sheet || ui.menu || tabAnim.current) return;
    const top = peekTop(mainRef.current, stageRef.current);
    setPeeks((prev) => {
      const next = allMainPeeks(tabIdx, top);
      // Pertahankan instance (key sama) — hanya side/top yang boleh berubah.
      if (
        prev.length === next.length &&
        prev.every((p, i) => p.key === next[i].key && p.tab === next[i].tab)
      ) {
        if (prev.every((p, i) => p.side === next[i].side && p.top === next[i].top)) return prev;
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
      if (ui.sheet || ui.menu || tabAnim.current) return -1;
      return mainIndex(routeInfo(window.location.hash.slice(1) || '/'));
    },
    peek: (l, r) => {
      // Semua tab sudah di-cache; pastikan side mengikut indeks aktif.
      const idx = mainIndex(routeInfo(window.location.hash.slice(1) || '/'));
      if (idx < 0) return;
      const top = peekTop(mainRef.current, stageRef.current);
      setPeeks(allMainPeeks(idx, top));
      void l;
      void r;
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
      setHeaderSlot(peekKey(i));
    },
  });

  /** Klik tab bar: animasi panel sama seperti gestur, lalu promote. */
  const onTab = useCallback(
    (tab: TabName) => {
      const to = TABS.findIndex((t) => t[0] === tab);
      if (to < 0) return;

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
      // Pastikan semua tab ter-cache dengan side benar sebelum animasi.
      setPeeks(allMainPeeks(from, top));
      const targetKey = peekKey(to);

      tabAnim.current = true;

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (gen !== tabGen.current) return;
          const w = st.offsetWidth + PAGE_GAP;
          const p = panelEls(st);
          // Dengan 4 tab, panel target mungkin bukan tetangga langsung — cari by key.
          let inc: HTMLElement | null = dir > 0 ? p.right : p.left;
          const byKey = st.querySelector<HTMLElement>(':scope > .pslot[data-tab="' + to + '"]');
          if (byKey) inc = byKey;
          st.classList.add('swiping');

          setTx(p.active, 0);
          // Posisikan semua panel non-aktif relatif terhadap from.
          st.querySelectorAll<HTMLElement>(':scope > .pslot').forEach((el) => {
            const ti = Number(el.dataset.tab);
            if (Number.isNaN(ti)) return;
            if (ti === from) setTx(el, 0);
            else setTx(el, (ti - from) * w);
          });

          const ind = document.querySelector<HTMLElement>('#tabs .ind');
          if (ind) {
            ind.style.transition = 'transform ' + SNAP_MS + 'ms var(--ease)';
            ind.style.transform = 'translateX(' + to * 100 + '%)';
          }
          document.querySelectorAll('#tabs .tab').forEach((b, j) => b.classList.toggle('sel', j === to));

          void st.offsetWidth;
          const ease = 'transform ' + SNAP_MS + 'ms var(--ease)';
          st.querySelectorAll<HTMLElement>(':scope > .pslot').forEach((el) => {
            const ti = Number(el.dataset.tab);
            if (Number.isNaN(ti)) return;
            setTx(el, (ti - to) * w, ease);
          });
          void side;
          void inc;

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

  // Saat di strip utama: jangan duplikasi panel aktif — konten ada di cache peeks (side "c").
  // Saat sub-halaman: pakai slots biasa + tanpa cache tab.
  const stageNodes = onMain
    ? peeks.map((p) => ({
        key: p.key,
        loc: p.loc,
        cls: 'pslot' + (p.side === 'c' ? '' : ' peek ' + p.side),
        top: p.side === 'c' ? 0 : p.top,
        tab: p.tab,
        peek: p.side !== 'c',
      }))
    : [
        ...slots.map((s) => ({ key: s.key, loc: s.loc, cls: 'pslot' + s.cls, top: 0, tab: -1, peek: false })),
        ...peeks.map((p) => ({
          key: p.key,
          loc: p.loc,
          cls: 'pslot peek ' + p.side,
          top: p.top,
          tab: p.tab,
          peek: true,
        })),
      ];

  return (
    <>
      <div className="app">
        <main className="scroller" id="main" ref={mainRef}>
          <HeaderBar slot={hdr} />
          <div id="stage" ref={stageRef}>
            {stageNodes.map((s) => (
              <div
                key={s.key}
                className={s.cls}
                data-tab={s.tab >= 0 ? s.tab : undefined}
                aria-hidden={s.peek ? true : undefined}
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
