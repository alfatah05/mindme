// viewMood() + paintMood() mockup. Panel .mp: pill tanggal+jam, wajah, nama mood, dial, tombol #m-go, chip tag (bila tersimpan);
// lalu "This week". Posisi dial = ui.mx (dibaca tanpa berlangganan): geser dial hanya menggambar ulang imperatif,
// tidak me-render React. "render()" mockup (data mood berubah, visibilitychange) = isi section dipasang ulang (seq++),
// sehingga animasi .mface.pop dan .mtags.rv diputar ulang selama ui.pop === 'm'.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { TopBar } from '../../components/TopBar';
import { useUi } from '../../store/uiStore';
import { toast } from '../../store/toastStore';
import { useAppData } from '../../hooks/useAppData';
import { useToday } from '../../hooks/useToday';
import { buzz } from '../../platform/haptics';
import { MN, TAGS } from '../../domain/constants';
import { fmtMD, pad, tk } from '../../domain/dates';
import { mix } from '../../domain/mood';
import type { MoodMap } from '../../domain/types';
import * as moodRepo from '../../repo/moodRepo';
import { usePageIntro } from '../../app/pageIntro';
import { MoodFace, type MoodFaceHandle } from './MoodFace';
import { MoodDial, type MoodDialHandle } from './MoodDial';
import { WeekMood } from './WeekMood';

/** Teks pill tanggal: fmtMD + ", HH:MM" saat render. */
export const moodDate = (now: Date): string => fmtMD.format(now) + ', ' + pad(now.getHours()) + ':' + pad(now.getMinutes());

/** #m-go: nilai sama dengan tersimpan → hapus (toast "Mood cleared"), selain itu simpan (tag tetap) + pop + haptic. */
export async function chooseMood(day: string, v: number): Promise<void> {
  const ui = useUi.getState();
  const cur = await moodRepo.get(day);
  if (cur && cur.v === v) {
    ui.setPop(null);
    toast('Mood cleared');
  } else {
    ui.setPop('m');
    buzz();
    toast('Feeling ' + MN[v - 1].toLowerCase() + ' today');
    setTimeout(() => {
      if (useUi.getState().pop === 'm') useUi.setState({ pop: null });
    }, 500);
  }
  await moodRepo.choose(day, v);
}

export function MoodPage() {
  const introOnce = usePageIntro('main');
  const data = useAppData();
  const today = useToday();
  const key = tk(today);

  // render() mockup: data mood berubah, hari berganti, atau visibilitychange.
  const [vis, setVis] = useState(0);
  useEffect(() => {
    const on = () => {
      if (!document.hidden && !useUi.getState().sheet) setVis((x) => x + 1);
    };
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, []);
  const seqRef = useRef<{ mood?: MoodMap; key: string; vis: number; seq: number }>({ key, vis, seq: -1 });
  const sr = seqRef.current;
  if (data && (sr.seq < 0 || sr.mood !== data.mood || sr.key !== key || sr.vis !== vis)) {
    seqRef.current = { mood: data.mood, key, vis, seq: sr.seq + 1 };
  }
  const seq = seqRef.current.seq;

  const cur = data ? data.mood[key] : undefined;
  const v0 = cur ? cur.v : 0;
  if (data && useUi.getState().mx == null) useUi.setState({ mx: v0 || 3 });
  const pop = useUi.getState().pop === 'm';
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const now = useMemo(() => new Date(), [seq]);

  const mp = useRef<HTMLDivElement>(null);
  const face = useRef<MoodFaceHandle>(null);
  const name = useRef<HTMLDivElement>(null);
  const dial = useRef<MoodDialHandle>(null);
  const go = useRef<HTMLButtonElement>(null);
  const moodRef = useRef<MoodMap | undefined>(undefined);
  moodRef.current = data?.mood;
  const keyRef = useRef(key);
  keyRef.current = key;

  const getX = () => useUi.getState().mx ?? 3;
  const paint = () => {
    const p = mp.current;
    if (!p) return;
    const x = getX();
    const c = mix(x);
    const v = Math.round(x);
    const saved = moodRef.current?.[keyRef.current];
    p.style.setProperty('--c', c);
    face.current?.paint(x);
    if (name.current) name.current.textContent = MN[v - 1];
    dial.current?.paint(x);
    const g = go.current;
    if (g) {
      const s = !!saved && saved.v === v;
      g.textContent = s ? 'Clear mood' : 'Continue';
      g.classList.toggle('clr', s);
    }
  };
  const setX = (x: number) => {
    const o = Math.round(getX());
    const nx = Math.max(1, Math.min(5, x));
    useUi.setState({ mx: nx });
    if (Math.round(nx) !== o) buzz();
    paint();
  };

  // paintMood() setelah setiap render.
  useLayoutEffect(() => {
    if (seq >= 0) paint();
  }); // eslint-disable-line react-hooks/exhaustive-deps

  const onGo = () => {
    if (!data) return;
    dial.current?.stop();
    const gv = Math.round(getX());
    useUi.setState({ mx: gv });
    paint();
    void chooseMood(key, gv);
  };
  const onTag = (g: string) => void moodRepo.toggleTag(key, g);

  const intro = introOnce && seq <= 0;

  return (
    <div className={'page' + (intro ? ' intro' : '')}>
      <TopBar title="Mood" />
      <section key={seq}>
        {data ? (
          <>
            <div className="mp" ref={mp} style={{ ['--i' as string]: 0 }}>
              <div className="mdate">{moodDate(now)}</div>
              <MoodFace ref={face} pop={pop} />
              <div className="mname" aria-live="polite" ref={name}></div>
              <MoodDial ref={dial} getX={getX} setX={setX} />
              <button className="mgo" id="m-go" ref={go} onClick={onGo}></button>
              {v0 ? (
                <div className={'mtags' + (pop ? ' rv' : '')}>
                  {TAGS.map((g) => (
                    <button key={g} className={'mtag' + (cur!.tags.indexOf(g) >= 0 ? ' sel' : '')} data-tag={g} onClick={() => onTag(g)}>
                      {g}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
            <h2 style={{ ['--i' as string]: 1 }}>This week</h2>
            <div style={{ ['--i' as string]: 2 }}>
              <WeekMood mood={data.mood} today={today} />
            </div>
          </>
        ) : null}
      </section>
    </div>
  );
}
