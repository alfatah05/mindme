// Pengingat mood harian (tanpa welcome/onboarding).
// Nama kosong tidak memicu kartu khusus — restore lewat empty state / More.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '../../components/Icon';
import { useAppData } from '../../hooks/useAppData';
import { useToday } from '../../hooks/useToday';
import { useEscape } from '../../hooks/useEscape';
import { useUi } from '../../store/uiStore';
import { buzz } from '../../platform/haptics';
import { MN } from '../../domain/constants';
import { mix } from '../../domain/mood';
import { pickMoodMessage } from '../../domain/moodMessages';
import { tk } from '../../domain/dates';
import * as moodRepo from '../../repo/moodRepo';
import { MoodFace, type MoodFaceHandle } from './MoodFace';
import { MoodDial, type MoodDialHandle } from './MoodDial';
import { chooseMood, moodDate } from './MoodPage';

const SHOW_DELAY = 900;
const DONE_MS = 3600;
const LEAVE_MS = 700;

type Phase = 'off' | 'pre' | 'open' | 'leave';

function greeting(h: number): string {
  if (h < 5) return 'Still up?';
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

function Col({ grow, bleed, children }: { grow?: boolean; bleed?: boolean; children: ReactNode }) {
  return (
    <div className={'mr-col' + (grow ? ' grow' : '') + (bleed ? ' bleed' : '')}>
      <div className="mr-in">{children}</div>
    </div>
  );
}

export function MoodReminder() {
  const data = useAppData();
  const today = useToday();
  const key = tk(today);

  const [phase, setPhase] = useState<Phase>('off');
  const [chosen, setChosen] = useState(false);
  const [msg, setMsg] = useState('');
  const [offered, setOffered] = useState(false);

  useEffect(() => {
    if (!data || offered || phase !== 'off') return;
    if (data.mood[key]) return;

    let cancelled = false;
    const t = window.setTimeout(() => {
      if (cancelled) return;
      setOffered(true);
      if (!data.mood[key]) setPhase('pre');
    }, SHOW_DELAY);

    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [data, key, offered, phase]);

  useEffect(() => {
    if (phase !== 'pre') return;
    let r2 = 0;
    const r1 = requestAnimationFrame(() => {
      r2 = requestAnimationFrame(() => setPhase('open'));
    });
    return () => {
      cancelAnimationFrame(r1);
      cancelAnimationFrame(r2);
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== 'leave') return;
    const t = setTimeout(() => setPhase('off'), LEAVE_MS);
    return () => clearTimeout(t);
  }, [phase]);

  useEffect(() => {
    if (!chosen) return;
    const t = setTimeout(() => setPhase((p) => (p === 'open' ? 'leave' : p)), DONE_MS);
    return () => clearTimeout(t);
  }, [chosen]);

  const close = () => setPhase((p) => (p === 'open' ? 'leave' : p));
  useEscape(close, phase === 'open');

  const card = useRef<HTMLDivElement>(null);
  const face = useRef<MoodFaceHandle>(null);
  const nameEl = useRef<HTMLDivElement>(null);
  const dial = useRef<MoodDialHandle>(null);
  const x = useRef(3);

  const paint = () => {
    const c = card.current;
    if (!c) return;
    const v = Math.round(x.current);
    c.style.setProperty('--c', mix(x.current));
    face.current?.paint(x.current);
    if (nameEl.current) nameEl.current.textContent = MN[v - 1];
    dial.current?.paint(x.current);
  };
  const getX = () => x.current;
  const setX = (nx: number) => {
    const o = Math.round(x.current);
    x.current = Math.max(1, Math.min(5, nx));
    if (Math.round(x.current) !== o) buzz();
    paint();
  };

  const mounted = phase !== 'off';
  useLayoutEffect(() => {
    if (mounted) paint();
  }, [mounted]); // eslint-disable-line react-hooks/exhaustive-deps

  const onGo = () => {
    if (chosen) return;
    dial.current?.stop();
    const gv = Math.round(x.current);
    x.current = gv;
    paint();
    setMsg(pickMoodMessage(gv));
    requestAnimationFrame(() => setChosen(true));
    useUi.setState({ mx: gv });
    void chooseMood(key, gv);
  };

  const [now] = useState(() => new Date());
  if (!mounted) return null;

  const cls = 'mr-overlay' + (phase === 'open' ? ' open' : '') + (chosen ? ' done' : '');

  return createPortal(
    <div className={cls} role="presentation">
      <div className="mr-scrim"></div>
      <div className="mr-wrap" role="dialog" aria-modal="true" aria-labelledby="mr-title">
        <div className="mp mr-card mr-mood-in" ref={card} style={{ ['--c' as string]: mix(3) }}>
          <button className="gbtn round mr-x" aria-label="Close" tabIndex={chosen ? -1 : 0} onClick={close}>
            <Icon name="close" size={20} strokeWidth={2.2} />
          </button>
          <Col>
            <div className="mr-hi">{greeting(now.getHours())}</div>
            <h3 className="mr-t" id="mr-title">
              How are you feeling today?
            </h3>
            <p className="mr-p">Take a moment to check in with yourself. It only takes a few seconds.</p>
          </Col>
          <Col>
            <div className="mdate">{moodDate(now)}</div>
          </Col>
          <MoodFace ref={face} pop={false} />
          <div className="mname" aria-live="polite" ref={nameEl}></div>
          <Col grow>
            <p className="mr-msg">{msg}</p>
          </Col>
          <Col bleed>
            <MoodDial ref={dial} getX={getX} setX={setX} />
          </Col>
          <Col>
            <button className="mgo" tabIndex={chosen ? -1 : 0} onClick={onGo}>
              Continue
            </button>
          </Col>
        </div>
      </div>
    </div>,
    document.body,
  );
}
