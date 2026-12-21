// Kerangka mockup: .app > main.scroller#main > #stage, .dockfade, nav.tabbar; toast/menu/sheet di luar.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLocation, type Location } from 'react-router-dom';
import { AppRoutes } from './router';
import { isSub, pathOf, routeInfo, scrollMainTop, TABS, useNav } from './routes';
import { TabBar } from '../components/TabBar';
import { Toast } from '../components/Toast';
import { Menu } from '../components/Menu';
import { Sheet } from '../components/Sheet';
import { useAppData } from '../hooks/useAppData';
import { useToday } from '../hooks/useToday';
import { useUi, type TabName } from '../store/uiStore';
import { setHapticsEnabled } from '../platform/haptics';
import { attachBackButton } from '../platform/backButton';
import { streak } from '../domain/metrics';
import { HeaderBar } from '../components/HeaderBar';
import { SlotContext } from '../store/headerStore';
import { canAnimate, mainIndex } from './motion';
import { RestoreSheet } from '../features/more/RestoreSheet';
import { newNoteId } from '../repo/noteRepo';
import { openReminderSheet } from '../features/reminders/RemindersPage';

interface Slot {
  key: string;
  loc: Location;
  cls: string;
}

let slotSeq = 0;
const newKey = () => 's' + ++slotSeq;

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

const INTRO_MS = 900;

export function AppShell() {
  const location = useLocation();
  const { pathname } = location;

  const nav = useNav();
  const [enterTab, setEnterTab] = useState<number | null>(null);
  const enterTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (enterTimer.current) clearTimeout(enterTimer.current);
    },
    [],
  );
  const [displayTab, setDisplayTab] = useState(() => Math.max(0, mainIndex(routeInfo(pathname))));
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

  if (cur.loc !== location) {
    if (onMain) {
      setSlots([{ key: peekKey(tabIdx), loc: location, cls: '' }]);
      setPanes(allMainPanes(tabIdx));
    } else {
      setSlots([{ key: newKey(), loc: location, cls: '' }]);
      setPanes([]);
    }
  }

  const data = useAppData();
  const today = useToday();
  const restoreOpen = useUi((s) => s.sheet?.type === 'restore');

  // Shortcut widget Android → buka tab + sheet/editor.
  useEffect(() => {
    const onWidget = (ev: Event) => {
      const action = (ev as CustomEvent<{ action?: string }>).detail?.action;
      if (!action) return;
      // Sedikit jeda setelah hash route agar halaman tujuan siap.
      window.setTimeout(() => {
        if (action === 'new_note') {
          nav.openNote(newNoteId());
          return;
        }
        if (action === 'new_habit') {
          useUi.getState().openAdd();
          return;
        }
        if (action === 'new_reminder') {
          openReminderSheet();
        }
      }, 80);
    };
    window.addEventListener('mindme-widget', onWidget);
    return () => window.removeEventListener('mindme-widget', onWidget);
  }, [nav]);

  useLayoutEffect(() => {
    if (info.tab === 'notes') useUi.getState().set({ folder: info.folderId ?? null });
  }, [info.tab, info.folderId]);

  useLayoutEffect(() => {
    if (onMain) setHeaderSlot(peekKey(tabIdx));
    else setHeaderSlot(cur.key);
  }, [onMain, tabIdx, cur.key]);

  useLayoutEffect(() => {
    if (tabIdx < 0) return;
    setPanes((prev) => {
      const next = allMainPanes(tabIdx);
      if (prev.length === next.length && prev.every((p, i) => p.key === next[i].key && p.side === next[i].side))
        return prev;
      return next;
    });
  }, [tabIdx, pathname]);

  useLayoutEffect(() => {
    if (onMain) {
      setDisplayTab(tabIdx);
      displayTabRef.current = tabIdx;
    }
  }, [onMain, tabIdx, pathname]);

  const onTab = useCallback(
    (tab: TabName) => {
      const to = TABS.findIndex((t) => t[0] === tab);
      if (to < 0) return;
      const fromRoute = mainIndex(routeInfo(window.location.hash.slice(1) || '/'));

      setDisplayTab(to);
      displayTabRef.current = to;
      setPanes(allMainPanes(to));
      setHeaderSlot(peekKey(to));
      if (fromRoute === to) return;

      if (fromRoute >= 0 && canAnimate()) {
        if (enterTimer.current) clearTimeout(enterTimer.current);
        setEnterTab(to);
        enterTimer.current = setTimeout(() => {
          enterTimer.current = null;
          setEnterTab(null);
        }, INTRO_MS);
      }
      nav.go(tab);
    },
    [nav],
  );

  const backRef = useRef({ nav, onTab });
  backRef.current = { nav, onTab };
  useEffect(
    () =>
      attachBackButton(() => ({
        closeOverlay: () => {
          const ui = useUi.getState();
          if (ui.menu) {
            ui.closeMenu();
            return true;
          }
          if (ui.sheet) {
            ui.closeSheet();
            return true;
          }
          if (document.querySelector('.mr-wrap')) {
            document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
            return true;
          }
          return false;
        },
        goBack: () => {
          const cur = routeInfo(window.location.hash.slice(1) || '/');
          if (isSub(cur.tab) || (cur.tab === 'notes' && !!cur.folderId)) {
            backRef.current.nav.back();
            return true;
          }
          if (cur.tab !== 'habits') {
            backRef.current.onTab('habits');
            return true;
          }
          return false;
        },
      })),
    [],
  );

  useLayoutEffect(() => {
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
        cls: 'pslot' + (p.side === 'c' ? '' : ' peek ' + p.side) + (enterTab === p.tab ? ' intro' : ''),
        tab: p.tab,
        peek: p.side !== 'c',
      }))
    : slots.map((s) => ({ key: s.key, loc: s.loc, cls: 'pslot' + s.cls, tab: -1, peek: false }));

  return (
    <>
      <div className="app">
        <main className="scroller" id="main">
          <HeaderBar slot={hdr} />
          <div id="stage">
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
      <Sheet show={restoreOpen} swapKey="restore">
        {restoreOpen ? <RestoreSheet /> : null}
      </Sheet>
    </>
  );
}
