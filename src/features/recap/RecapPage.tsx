// viewRecap() mockup: tombol tahun ‹ › di apill (› nonaktif di tahun berjalan, opacity .35), heatmap 19 kolom
// (#rg, hari depan class fut, warna recapColor), label Jan 01 / Dec 31, readout #rr saat sel diketuk,
// legend Less..More, 4 tile, MoodRecap, ReminderRecap (kegiatan tepat waktu), tombol "Share summary" (share native / web / salin teks).
//
// render() mockup (ganti tahun, data berubah, ganti hari, visibilitychange tanpa sheet) = isi dipasang ulang:
// readout dikosongkan dan bar "By mood" tumbuh lagi.
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { TopBar, TopButton } from '../../components/TopBar';
import { Icon } from '../../components/Icon';
import { Ring } from '../../components/Ring';
import { useUi } from '../../store/uiStore';
import { useAppData } from '../../hooks/useAppData';
import { useToday } from '../../hooks/useToday';
import { fmtMD, parseK } from '../../domain/dates';
import { isDone } from '../../domain/metrics';
import { LV, recapSummaryText, recapYear } from '../../domain/recap';
import type { AppData, Habit } from '../../domain/types';
import { shareText } from '../../platform/share';
import { usePageIntro } from '../../app/pageIntro';
import { MoodRecap } from './MoodRecap';
import { ReminderRecap } from './ReminderRecap';

/** Teks readout #rr untuk hari key: "Dec 9 · n of N habits"; '' untuk hari depan. */
export function recapReadout(habits: Habit[], key: string, today: Date): string {
  const d = parseK(key);
  if (d > today) return '';
  let n = 0;
  habits.forEach((h) => {
    if (isDone(h, d)) n++;
  });
  return fmtMD.format(d) + ' · ' + n + ' of ' + habits.length + ' habits';
}

interface BodyProps {
  data: AppData;
  year: number;
  today: Date;
}

function RecapBody({ data, year, today }: BodyProps) {
  const habits = data.habits;
  const R = recapYear(habits, year, today);
  const [rr, setRr] = useState('');

  const onGrid = (e: MouseEvent<HTMLDivElement>) => {
    const b = (e.target as Element).closest('.c') as HTMLElement | null;
    if (b && b.dataset.d) setRr(recapReadout(habits, b.dataset.d, today));
  };

  return (
    <div>
      <div className="dl" style={{ ['--i' as string]: 0 }}>
        <span>Jan 01</span>
        <span id="rr" style={{ color: 'var(--muted)' }}>
          {rr}
        </span>
      </div>
      <div className="recapgrid" id="rg" style={{ ['--i' as string]: 1 }} onClick={onGrid}>
        {R.cells.map((c) => (
          <i
            key={c.key}
            className={'c' + (c.fut ? ' fut' : '')}
            data-d={c.key}
            style={{ background: c.color }}
          ></i>
        ))}
      </div>
      <div className="dl" style={{ ['--i' as string]: 1 }}>
        <span></span>
        <span>Dec 31</span>
      </div>
      <div className="legend" style={{ ['--i' as string]: 2 }}>
        Less{' '}
        {LV.map((c) => (
          <i key={c} style={{ background: c }}></i>
        ))}{' '}
        More
      </div>
      <div className="tiles" style={{ ['--i' as string]: 3 }}>
        <div className="tile">
          <div className="lb">
            <Icon name="half" size={16} /> Year average
          </div>
          <Ring pct={R.avg} />
          <div className="note">of habits done per day</div>
        </div>
        <div className="tile">
          <div className="lb">
            <Icon name="list" size={16} /> Total check-ins
          </div>
          <div className="big">{R.total}</div>
          <div className="note">across {habits.length} habits</div>
        </div>
        <div className="tile">
          <div className="lb">
            <Icon name="star" size={16} /> Perfect days
          </div>
          <div className="big">{R.perfect}</div>
          <div className="note">every habit done</div>
        </div>
        <div className="tile">
          <div className="lb">
            <Icon name="flame" size={16} /> Best streak
          </div>
          <div className="big">{R.best}</div>
          <div className="note">days in a row</div>
        </div>
      </div>
      <div style={{ ['--i' as string]: 4 }}>
        <MoodRecap mood={data.mood} year={year} today={today} />
      </div>
      <div style={{ ['--i' as string]: 5 }}>
        <ReminderRecap rem={data.rem} year={year} now={new Date()} />
      </div>
      <button
        className="cta"
        id="b-share"
        style={{ ['--i' as string]: 6 }}
        onClick={() => void shareText(recapSummaryText(year, R.total, R.avg, R.perfect), 'Summary copied')}
      >
        Share summary
      </button>
    </div>
  );
}

export function RecapPage() {
  const intro = usePageIntro('sub');
  const data = useAppData();
  const today = useToday();
  const year = useUi((s) => s.year);
  const setYear = useUi((s) => s.setYear);
  const atNow = year >= today.getFullYear();

  const [vis, setVis] = useState(0);
  useEffect(() => {
    const on = () => {
      if (!document.hidden && !useUi.getState().sheet) setVis((x) => x + 1);
    };
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, []);

  // Data habit/mood berubah = render penuh.
  const seq = useRef({ habits: undefined as unknown, mood: undefined as unknown, n: 0 });
  if (data && (data.habits !== seq.current.habits || data.mood !== seq.current.mood)) {
    seq.current = { habits: data.habits, mood: data.mood, n: seq.current.n + 1 };
  }

  return (
    <div className={'page' + (intro ? ' intro' : '')}>
      <TopBar
        title="Recap"
        sub
        actions={
          <>
            <TopButton id="b-yp" icon="left" label="Previous year" onClick={() => setYear(year - 1)} />
            <TopButton
              id="b-yn"
              icon="right"
              label="Next year"
              disabled={atNow}
              style={atNow ? { opacity: 0.35 } : undefined}
              onClick={() => {
                if (year < today.getFullYear()) setYear(year + 1);
              }}
            />
          </>
        }
      />
      <section>
        {data && (
          <RecapBody
            key={year + ':' + seq.current.n + ':' + vis + ':' + today.getTime()}
            data={data}
            year={year}
            today={today}
          />
        )}
      </section>
    </div>
  );
}
