// Kerangka mockup: .app > main.scroller#main > #stage, .dockfade, nav.tabbar > .tabs#tabs; .toast#toast di luar .app.
// Mengatur body.nodock, body.prof dan --pc (paintProfile mockup), sinkron haptics, scroll ke atas saat pindah halaman.
import { useEffect, useLayoutEffect, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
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

export function AppShell() {
  const { pathname } = useLocation();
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
          <div id="stage">
            <AppRoutes />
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
