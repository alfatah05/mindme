// Kerangka mockup: .app > main.scroller#main > #stage, .dockfade, nav.tabbar > .tabs#tabs; .toast#toast di luar .app.
// Mengatur body.nodock, body.prof dan --pc (paintProfile mockup), sinkron haptics, scroll ke atas saat pindah halaman.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLocation, type Location } from 'react-router-dom';
import { AppRoutes } from './router';
import { isSub, routeInfo, scrollMainTop } from './routes';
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
import { canAnimate, slideDir, SLIDE_MS } from './motion';

/** Slot halaman di #stage. Saat geser antar 4 tab utama, halaman lama tetap dirender sebagai slot keluar. */
interface Slot {
  key: string;
  loc: Location;
  cls: string;
  top: number;
}

let slotSeq = 0;
const newKey = () => 's' + ++slotSeq;

export function AppShell() {
  const location = useLocation();
  const { pathname } = location;

  // Transisi geser (tambahan di luar mockup): hanya antar akar 4 tab utama, kurva var(--ease).
  const [slots, setSlots] = useState<Slot[]>(() => [{ key: newKey(), loc: location, cls: '', top: 0 }]);
  const cur = slots[0];
  if (cur.loc !== location) {
    const dir = cur.loc.pathname !== pathname && canAnimate() ? slideDir(cur.loc.pathname, pathname) : 0;
    if (dir) {
      const m = document.getElementById('main');
      const top = m ? m.scrollTop : 0;
      setSlots([
        { key: newKey(), loc: location, cls: dir > 0 ? ' enter-r' : ' enter-l', top: 0 },
        { ...cur, cls: ' out' + (dir > 0 ? ' exit-l' : ' exit-r'), top },
      ]);
    } else setSlots([{ ...cur, loc: location, cls: '' }, ...slots.slice(1)]);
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

  // Sinkron folder Notes dari route (ui.folder): editor tidak mengubahnya agar kembali ke folder yang sama.
  useLayoutEffect(() => {
    if (info.tab === 'notes') useUi.getState().set({ folder: info.folderId ?? null });
  }, [info.tab, info.folderId]);

  // Pindah halaman: scroll #main ke atas tanpa animasi; menu ditutup.
  useLayoutEffect(() => {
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

  return (
    <>
      <div className="app">
        <main className="scroller" id="main">
          <HeaderBar slot={cur.key} />
          <div id="stage">
            {slots.map((s, i) => (
              <div
                key={s.key}
                className={'pslot' + s.cls}
                ref={i > 0 ? outRef : undefined}
                aria-hidden={i > 0 ? true : undefined}
                style={i > 0 ? { top: -s.top } : undefined}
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
