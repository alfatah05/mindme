// Kerangka mockup: .app > main.scroller#main > #stage, .dockfade, nav.tabbar > .tabs#tabs; .toast#toast di luar .app.
// Mengatur body.nodock, body.prof dan --pc (paintProfile mockup), sinkron haptics, scroll ke atas saat pindah halaman.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLocation, type Location } from 'react-router-dom';
import { AppRoutes } from './router';
import { isSub, pathOf, routeInfo, scrollMainTop, TABS, useNav } from './routes';
import { TabBar } from '../components/TabBar';
import { Toast } from '../components/Toast';
import { Menu } from '../components/Menu';
import { useAppData } from '../hooks/useAppData';
import { useToday } from '../hooks/useToday';
import { useUi } from '../store/uiStore';
import { setHapticsEnabled } from '../platform/haptics';
import { streak } from '../domain/metrics';
import { HeaderBar } from '../components/HeaderBar';
import { SlotContext } from '../store/headerStore';
import { canAnimate, mainIndex, slideDir, SLIDE_MS } from './motion';
import { resetStage, useSwipeTabs } from './useSwipeTabs';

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

/** Halaman tetangga saat geser (lokasi sintetis untuk <Routes location>). Setelah pindah lewat geser,
 *  slot tetangga ini dipromosikan jadi slot aktif (key sama) sehingga halamannya tidak dipasang ulang (tanpa kedip).
 *  Key stabil per indeks tab agar preload tidak me-remount saat di-refresh. */
interface PeekSlot {
  key: string;
  side: 'l' | 'r';
  loc: Location;
  top: number;
  /** indeks tab utama 0..3 */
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

export function AppShell() {
  const location = useLocation();
  const { pathname } = location;

  // Transisi geser (tambahan di luar mockup): hanya antar akar 4 tab utama, kurva var(--ease).
  const nav = useNav();
  const mainRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const swiped = useRef(false);
  const [peeks, setPeeks] = useState<PeekSlot[]>([]);
  /** Slot yang dipakai HeaderBar: aktif, atau tetangga saat geser lewat 50%. */
  const [headerSlot, setHeaderSlot] = useState('');
  const nearRef = useRef(-1);

  const [slots, setSlots] = useState<Slot[]>(() => [{ key: newKey(), loc: location, cls: '', top: 0 }]);
  const cur = slots[0];
  if (cur.loc !== location && swiped.current) {
    // pindah lewat geser: halaman tetangga yang sudah tampil menjadi halaman aktif (key sama = tanpa kedip)
    const p = peeks.find((x) => x.loc.pathname === pathname);
    setSlots([p ? { key: p.key, loc: location, cls: '', top: 0 } : { ...cur, loc: location, cls: '' }]);
    setPeeks([]);
    nearRef.current = -1;
  } else if (cur.loc !== location) {
    const dir = cur.loc.pathname !== pathname && canAnimate() ? slideDir(cur.loc.pathname, pathname) : 0;
    if (dir) {
      const m = document.getElementById('main');
      const top = m ? m.scrollTop : 0;
      setSlots([
        { key: newKey(), loc: location, cls: dir > 0 ? ' enter-r' : ' enter-l', top: 0 },
        { ...cur, cls: ' out' + (dir > 0 ? ' exit-l' : ' exit-r'), top },
      ]);
    } else setSlots([{ ...cur, loc: location, cls: '' }, ...slots.slice(1)]);
    setPeeks([]);
    nearRef.current = -1;
  }
  const outKey = slots.length > 1 ? slots[slots.length - 1].key : '';
  useEffect(() => {
    if (!outKey) return;
    const t = setTimeout(() => setSlots((x) => x.filter((s) => s.key !== outKey)), SLIDE_MS + 30);
    return () => clearTimeout(t);
  }, [outKey]);
  // Slot keluar tidak bisa difokus/diklik.
  const outRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    outRef.current?.setAttribute('inert', '');
  }, [outKey]);

  const info = routeInfo(pathname);
  const data = useAppData();
  const today = useToday();
  const tabIdx = mainIndex(info);

  // Sinkron folder Notes dari route (ui.folder): editor tidak mengubahnya agar kembali ke folder yang sama.
  useLayoutEffect(() => {
    if (info.tab === 'notes') useUi.getState().set({ folder: info.folderId ?? null });
  }, [info.tab, info.folderId]);

  // Preload tetangga kiri/kanan selama di akar tab utama (siap sebelum jari bergerak).
  // Dilepas di sub halaman, saat sheet/menu, atau saat transisi slot.
  useLayoutEffect(() => {
    const ui = useUi.getState();
    if (tabIdx < 0 || ui.sheet || ui.menu || slots.length > 1 || swiped.current) return;
    const top = peekTop(mainRef.current, stageRef.current);
    const next = [peekSlot(tabIdx - 1, 'l', top), peekSlot(tabIdx + 1, 'r', top)].filter((x): x is PeekSlot => !!x);
    setPeeks((prev) => {
      // Pertahankan key yang sama bila indeks tab sama → tidak me-remount
      if (prev.length === next.length && prev.every((p, i) => p.tab === next[i].tab && p.key === next[i].key)) {
        // update top saja bila perlu
        if (prev.every((p, i) => p.top === next[i].top)) return prev;
        return next.map((n, i) => ({ ...n, key: prev[i].key }));
      }
      return next;
    });
  }, [tabIdx, pathname, slots.length]);

  // Header mengikuti slot aktif; selama geser mengikuti tab terdekat (lewat 50%).
  const activeHeader = nearRef.current >= 0
    ? peeks.find((p) => p.tab === nearRef.current)?.key ?? cur.key
    : cur.key;
  if (headerSlot !== activeHeader && nearRef.current >= 0) {
    // hanya update dari jalur geser; setState di render dihindari dengan ref + effect
  }
  useLayoutEffect(() => {
    setHeaderSlot(cur.key);
  }, [cur.key]);

  // Geser jari antar 4 tab utama (lihat useSwipeTabs).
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
      if (ui.sheet || ui.menu || slotsRef.current.length > 1) return -1;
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
      // tetangga tetap di-preload (effect di atas akan menyesuaikan)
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

  // Pindah halaman: scroll #main ke atas tanpa animasi; menu ditutup. Setelah geser: #stage kembali ke posisi 0.
  useLayoutEffect(() => {
    if (swiped.current) {
      swiped.current = false;
      resetStage(stageRef.current);
    }
    scrollMainTop();
    useUi.getState().closeMenu();
  }, [pathname]);

  // ui.intro hanya untuk render halaman pertama.
  useEffect(() => {
    useUi.getState().set({ intro: false });
  }, []);

  useEffect(() => {
    if (data) setHapticsEnabled(data.set.haptics);
  }, [data?.set.haptics]); // eslint-disable-line react-hooks/exhaustive-deps

  // paintProfile(): nodock di sub halaman dan folder Notes; prof + --pc (warna habit streak tertinggi) di Profile.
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
            {/* satu daftar ber-key: slot aktif, slot keluar, lalu halaman tetangga (agar tetangga bisa dipromosikan tanpa dipasang ulang) */}
            {[
              ...slots.map((s, i) => ({ key: s.key, loc: s.loc, cls: 'pslot' + s.cls, out: i > 0, top: i > 0 ? -s.top : 0 })),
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
                ref={s.out ? outRef : undefined}
                aria-hidden={s.out || 'peek' in s ? true : undefined}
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
          <TabBar />
        </nav>
      </div>
      <Toast />
      <Menu />
    </>
  );
}
