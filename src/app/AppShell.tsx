// Kerangka mockup: .app > main.scroller#main > #stage, .dockfade, nav.tabbar > .tabs#tabs; .toast#toast di luar .app.
// Mengatur body.nodock, body.prof dan --pc (paintProfile mockup), sinkron haptics, scroll ke atas saat pindah halaman.
// 4 tab utama selalu di-mount (cache). Gesture geser dimatikan; animasi klik tab bar tetap.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLocation, type Location } from 'react-router-dom';
import { AppRoutes } from './router';
import { isSub, pathOf, routeInfo, scrollMainTop, TABS, useNav } from './routes';
import { TabBar, indTransform } from '../components/TabBar';
import { Toast } from '../components/Toast';
import { Menu } from '../components/Menu';
import { useAppData } from '../hooks/useAppData';
import { useToday } from '../hooks/useToday';
import { useUi, type TabName } from '../store/uiStore';
import { setHapticsEnabled } from '../platform/haptics';
import { streak } from '../domain/metrics';
import { HeaderBar } from '../components/HeaderBar';
import { SlotContext } from '../store/headerStore';
import { canAnimate, mainIndex, scrollToTopAnimated } from './motion';
import { PAGE_GAP, resetStage } from './useSwipeTabs';

/** Slot halaman di #stage. */
interface Slot {
  key: string;
  loc: Location;
  cls: string;
}

let slotSeq = 0;
const newKey = () => 's' + ++slotSeq;

/** Cache tab utama. Key stabil per indeks agar tidak me-remount. */
interface TabPane {
  key: string;
  side: 'l' | 'r' | 'c';
  loc: Location;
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
const allMainPanes = (active: number): TabPane[] =>
  TABS.map((_, i) => ({
    key: peekKey(i),
    side: (i < active ? 'l' : i > active ? 'r' : 'c') as 'l' | 'r' | 'c',
    tab: i,
    loc: tabLoc(i),
  }));

const SNAP_MS = 380;
/** Durasi gulir-ke-atas setelah geser tab selesai (ms). */
const SCROLL_MS = 420;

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
  const stageRef = useRef<HTMLDivElement>(null);
  const swiped = useRef(false);
  const tabAnim = useRef(false);
  const tabTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tabHdrTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tabGen = useRef(0);
  /** Pembatal animasi gulir-ke-atas yang berjalan bersama geser tab. */
  const scrollCancel = useRef<(() => void) | null>(null);
  useEffect(() => () => scrollCancel.current?.(), []);
  /** Indeks tab yang ditampilkan di navbar (segera, tanpa nunggu route). */
  const [displayTab, setDisplayTab] = useState(() => Math.max(0, mainIndex(routeInfo(pathname))));
  /** Ref mirror supaya onTab selalu baca nilai terbaru (hindari stale closure saat spam-klik). */
  const displayTabRef = useRef(displayTab);
  displayTabRef.current = displayTab;

  const info = routeInfo(pathname);
  const tabIdx = mainIndex(info);
  const onMain = tabIdx >= 0;

  const [panes, setPanes] = useState<TabPane[]>(() => (tabIdx >= 0 ? allMainPanes(tabIdx) : []));
  const [slots, setSlots] = useState<Slot[]>(() =>
    tabIdx >= 0
      ? [{ key: peekKey(tabIdx), loc: location, cls: '' }]
      : [{ key: newKey(), loc: location, cls: '' }],
  );
  const cur = slots[0];
  const [headerSlot, setHeaderSlot] = useState(() => (tabIdx >= 0 ? peekKey(tabIdx) : cur.key));

  // Sinkron slot / cache saat navigasi.
  if (cur.loc !== location) {
    if (swiped.current && onMain) {
      setSlots([{ key: peekKey(tabIdx), loc: location, cls: '' }]);
      setPanes(allMainPanes(tabIdx));
    } else if (onMain) {
      setSlots([{ key: peekKey(tabIdx), loc: location, cls: '' }]);
      setPanes(allMainPanes(tabIdx));
    } else {
      setSlots([{ key: newKey(), loc: location, cls: '' }]);
      setPanes([]);
    }
  }

  const data = useAppData();
  const today = useToday();

  useLayoutEffect(() => {
    if (info.tab === 'notes') useUi.getState().set({ folder: info.folderId ?? null });
  }, [info.tab, info.folderId]);

  // Header harus membaca slot yang sama dengan TopBar di panel aktif.
  useLayoutEffect(() => {
    if (onMain) setHeaderSlot(peekKey(tabIdx));
    else setHeaderSlot(cur.key);
  }, [onMain, tabIdx, cur.key]);

  // Jaga cache 4 tab saat di strip utama (jangan ganggu saat animasi tab).
  useLayoutEffect(() => {
    if (tabIdx < 0 || tabAnim.current) return;
    setPanes((prev) => {
      const next = allMainPanes(tabIdx);
      if (prev.length === next.length && prev.every((p, i) => p.key === next[i].key && p.side === next[i].side))
        return prev;
      return next;
    });
  }, [tabIdx, pathname]);

  // Sinkron displayTab ke route setelah animasi selesai / navigasi non-tab.
  useLayoutEffect(() => {
    if (onMain && !tabAnim.current) {
      setDisplayTab(tabIdx);
      displayTabRef.current = tabIdx;
    }
  }, [onMain, tabIdx, pathname]);

  /** Klik tab bar: animasi panel. Aman di-spam: always ikut target terakhir. */
  const onTab = useCallback(
    (tab: TabName) => {
      const to = TABS.findIndex((t) => t[0] === tab);
      if (to < 0) return;

      // Batalkan animasi/timer sebelumnya.
      scrollCancel.current?.();
      scrollCancel.current = null;
      if (tabTimer.current) {
        clearTimeout(tabTimer.current);
        tabTimer.current = null;
      }
      if (tabHdrTimer.current) {
        clearTimeout(tabHdrTimer.current);
        tabHdrTimer.current = null;
      }
      const gen = ++tabGen.current;

      const wasAnim = tabAnim.current;
      if (wasAnim) {
        tabAnim.current = false;
        resetStage(stageRef.current);
      }

      // from = posisi visual saat ini.
      // Saat interrupt animasi, pakai displayTab (target animasi sebelumnya),
      // bukan hash route yang mungkin belum pindah.
      const fromRoute = mainIndex(routeInfo(window.location.hash.slice(1) || '/'));
      const from = wasAnim ? displayTabRef.current : fromRoute;

      // Navbar langsung ikut klik — selalu.
      setDisplayTab(to);
      displayTabRef.current = to;

      // Sudah di tab yang sama secara visual → pastikan route + pane rapi, selesai.
      if (to === from) {
        setPanes(allMainPanes(to));
        setHeaderSlot(peekKey(to));
        if (fromRoute !== to) nav.go(tab);
        return;
      }

      if (from < 0 || !canAnimate()) {
        setPanes(allMainPanes(to));
        setHeaderSlot(peekKey(to));
        nav.go(tab);
        return;
      }

      const st = stageRef.current;
      if (!st) {
        nav.go(tab);
        return;
      }

      // Siapkan panel dari posisi visual `from`.
      setPanes(allMainPanes(from));
      const targetKey = peekKey(to);
      tabAnim.current = true;

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (gen !== tabGen.current) return;
          const w = st.offsetWidth + PAGE_GAP;
          st.classList.add('swiping');

          // Stage meng-clip (overflow:hidden) dan tingginya = halaman asal. Bila halaman asal pendek dan
          // tujuan lebih tinggi, bagian bawah tujuan terpotong (tampak kotak hitam diam) sampai animasi
          // selesai. Naikkan tinggi stage ke halaman tertinggi dari kedua halaman selama animasi.
          let hMax = st.offsetHeight;
          st.querySelectorAll<HTMLElement>(':scope > .pslot[data-tab]').forEach((el) => {
            const ti = Number(el.dataset.tab);
            if (ti === from || ti === to) hMax = Math.max(hMax, el.scrollHeight);
          });
          st.style.minHeight = hMax + 'px';

          st.querySelectorAll<HTMLElement>(':scope > .pslot[data-tab]').forEach((el) => {
            const ti = Number(el.dataset.tab);
            if (Number.isNaN(ti)) return;
            setTx(el, (ti - from) * w);
          });

          const ind = document.querySelector<HTMLElement>('#tabs .ind');
          if (ind) {
            ind.style.transition = 'transform ' + SNAP_MS + 'ms var(--ease)';
            ind.style.transform = indTransform(to);
          }

          void st.offsetWidth;
          const ease = 'transform ' + SNAP_MS + 'ms var(--ease)';
          st.querySelectorAll<HTMLElement>(':scope > .pslot[data-tab]').forEach((el) => {
            const ti = Number(el.dataset.tab);
            if (Number.isNaN(ti)) return;
            setTx(el, (ti - to) * w, ease);
          });

          tabHdrTimer.current = setTimeout(() => {
            if (gen !== tabGen.current) return;
            setHeaderSlot(targetKey);
          }, Math.round(SNAP_MS * 0.25));

          const commit = () => {
            swiped.current = true;
            tabAnim.current = false;
            // Pastikan pane & navbar selaras ke target akhir.
            setPanes(allMainPanes(to));
            setDisplayTab(to);
            displayTabRef.current = to;
            nav.go(tab);
          };

          // Urutan: geser panel dulu; bila halaman asal sedang digulir ke bawah, setelah geser selesai baru
          // posisi gulir meluncur ke atas (kurva sama), lalu route dipindah. Sebelumnya scroll melompat instan.
          tabTimer.current = setTimeout(() => {
            if (gen !== tabGen.current) return;
            tabTimer.current = null;
            if (ind) ind.style.transition = '';
            const mainEl = document.getElementById('main');
            if (mainEl && mainEl.scrollTop > 0) {
              scrollCancel.current = scrollToTopAnimated(mainEl, SCROLL_MS);
              tabTimer.current = setTimeout(() => {
                if (gen !== tabGen.current) return;
                tabTimer.current = null;
                scrollCancel.current?.();
                scrollCancel.current = null;
                commit();
              }, SCROLL_MS + 20);
              return;
            }
            commit();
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

  const hdr = headerSlot || (onMain ? peekKey(tabIdx) : cur.key);

  const stageNodes = onMain
    ? panes.map((p) => ({
        key: p.key,
        loc: p.loc,
        cls: 'pslot' + (p.side === 'c' ? '' : ' peek ' + p.side),
        tab: p.tab,
        peek: p.side !== 'c',
      }))
    : slots.map((s) => ({ key: s.key, loc: s.loc, cls: 'pslot' + s.cls, tab: -1, peek: false }));

  return (
    <>
      <div className="app">
        <main className="scroller" id="main">
          <HeaderBar slot={hdr} />
          <div id="stage" ref={stageRef}>
            {stageNodes.map((s) => (
              <div
                key={s.key}
                className={s.cls}
                data-tab={s.tab >= 0 ? s.tab : undefined}
                aria-hidden={s.peek ? true : undefined}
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
          <TabBar onTab={onTab} activeIndex={displayTab} />
        </nav>
      </div>
      <Toast />
      <Menu />
    </>
  );
}
