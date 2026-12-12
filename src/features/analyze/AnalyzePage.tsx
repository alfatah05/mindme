// viewAnalyze() mockup: chip periode, grafik "Completion over time" + readout, tile Average rate dan
// Total check-ins, lalu "By habit" dengan bar tumbuh (.bar.g). Semua angka dari src/domain/analyze.ts.
//
// Model render sama dengan mockup:
// - render() (buka halaman, ganti rentang/periode, data berubah, visibilitychange tanpa sheet) = isi halaman
//   dipasang ulang: garis digambar (draw), bar tumbuh, readout kembali "Tap a point for details".
// - Ketuk titik = hanya grafik + readout yang berubah (titik membesar), tanpa animasi draw.
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { TopBar, TopButton } from '../../components/TopBar';
import { Icon } from '../../components/Icon';
import { Ring } from '../../components/Ring';
import { useUi } from '../../store/uiStore';
import { useAppData } from '../../hooks/useAppData';
import { useToday } from '../../hooks/useToday';
import { addD, fmtMD } from '../../domain/dates';
import { avgRange, byHabit, periodFor, points, rateNote, sumRange, type Period } from '../../domain/analyze';
import type { AnalyzeRange, Habit } from '../../domain/types';
import { usePageIntro } from '../../app/pageIntro';
import { CompletionChart } from './CompletionChart';

/** rangeLabel mockup, urutan menu #b-range. */
export const RANGES: [AnalyzeRange, string][] = [
  ['week', 'Week'],
  ['month', 'Month'],
  ['year', 'Year'],
];

const MONTHS_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/** Offset chip (kiri → kanan, terbaru di kanan): week/month 4, year 2. */
export const chipOffsets = (r: AnalyzeRange): number[] => (r === 'year' ? [1, 0] : [3, 2, 1, 0]);

/** Label readout untuk titik i: nama bulan penuh (year) atau "Dec 9" (week/month). */
export function pointLabel(i: number, p: Period, r: AnalyzeRange): string {
  return r === 'year' ? MONTHS_LONG[i] : fmtMD.format(addD(p.s, i));
}

interface BodyProps {
  habits: Habit[];
  today: Date;
  r: AnalyzeRange;
  off: number;
  /** ketuk chip = render() penuh walau periode sama */
  onChip: (o: number) => void;
}

/** Isi <section> satu kali render() mockup. Dipasang ulang (key) setiap render penuh. */
function AnalyzeBody({ habits, today, r, off, onChip }: BodyProps) {
  const sel = useUi((s) => s.sel);
  const [anim, setAnim] = useState(true);
  const [readSel, setReadSel] = useState<number | null>(null);

  const p = periodFor(r, off, today);
  const pp = periodFor(r, off + 1, today);
  const pts = points(habits, p, r, today);
  const avg = avgRange(habits, p, today) * 100;
  const tot = sumRange(habits, p, today);
  const last = sumRange(habits, pp, today);
  const rows = byHabit(habits, p, today);

  const pick = (i: number) => {
    useUi.getState().setSel(i);
    setAnim(false);
    setReadSel(i);
  };

  const rv = readSel !== null ? pts[readSel] : null;

  return (
    <div>
      <div className="chips" id="chips" style={{ ['--i' as string]: 0 }}>
        {chipOffsets(r).map((o) => (
          <button
            key={o}
            className={'chip' + (o === off ? ' sel' : '')}
            data-off={o}
            onClick={() => onChip(o)}
          >
            {periodFor(r, o, today).label}
          </button>
        ))}
      </div>
      <h2 style={{ marginTop: 20, ['--i' as string]: 1 }}>Completion over time</h2>
      <div className="readout" id="readout" style={{ ['--i' as string]: 1 }}>
        {readSel === null ? (
          'Tap a point for details'
        ) : (
          <>
            {pointLabel(readSel, p, r)} · <b>{Math.round(rv ?? 0)}%</b> of habits done
          </>
        )}
      </div>
      <div className="chartwrap" id="chart" style={{ ['--i' as string]: 2 }}>
        <CompletionChart pts={pts} p={p} r={r} sel={sel} anim={anim} onPick={pick} />
      </div>
      <div className="tiles" style={{ ['--i' as string]: 3 }}>
        <div className="tile">
          <div className="lb">
            <Icon name="half" size={16} /> Average rate
          </div>
          <Ring pct={avg} />
          <div className="note">{rateNote(avg)}</div>
        </div>
        <div className="tile">
          <div className="lb">
            <Icon name="list" size={16} /> Total check-ins
          </div>
          <div className="big">{tot}</div>
          <div className="note">
            Last period: <b>{last}</b>
          </div>
        </div>
      </div>
      <h2 style={{ ['--i' as string]: 4 }}>By habit</h2>
      <div style={{ ['--i' as string]: 5 }}>
        {rows.length ? (
          rows.map(({ habit: h, pc }) => (
            <div key={h.id} className="row" style={{ ['--c' as string]: h.color }}>
              <span className="ico">
                <Icon name={h.icon} size={17} strokeWidth={2.1} />
              </span>
              <span className="nm">{h.name}</span>
              <div className="bar g">
                <i style={{ width: pc + '%' }}></i>
              </div>
              <span className="pc">{pc}%</span>
            </div>
          ))
        ) : (
          <div className="empty">No habits yet.</div>
        )}
      </div>
    </div>
  );
}

export function AnalyzePage() {
  const intro = usePageIntro('sub');
  const data = useAppData();
  const today = useToday();
  const range = useUi((s) => s.range);
  const off = useUi((s) => s.off);
  const habits = data?.habits;

  // render() mockup karena visibilitychange (tanpa sheet) → pasang ulang isi.
  // vis juga dinaikkan saat chip/menu dipilih walau nilainya sama (mockup selalu render()).
  const [vis, setVis] = useState(0);
  const bump = () => setVis((x) => x + 1);
  useEffect(() => {
    const on = () => {
      if (!document.hidden && !useUi.getState().sheet) setVis((x) => x + 1);
    };
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, []);

  // Data habit berubah = render penuh (nomor urut naik hanya saat referensi berubah).
  const seq = useRef({ habits: undefined as Habit[] | undefined, n: 0 });
  if (habits && habits !== seq.current.habits) {
    seq.current = { habits, n: seq.current.n + 1 };
  }

  const rangeMenu = (e: MouseEvent<HTMLButtonElement>) => {
    const ui = useUi.getState();
    ui.openMenu(
      e.currentTarget,
      RANGES.map(([k, label]) => ({
        label,
        sel: ui.range === k,
        fn: () => {
          useUi.getState().setRange(k);
          bump();
        },
      })),
    );
  };

  return (
    <div className={'page' + (intro ? ' intro' : '')}>
      <TopBar
        title="Analyze"
        sub
        actions={<TopButton id="b-range" icon="sliders" label="Range" onClick={rangeMenu} />}
      />
      <section>
        {habits && (
          <AnalyzeBody
            key={range + ':' + off + ':' + seq.current.n + ':' + vis + ':' + today.getTime()}
            habits={habits}
            today={today}
            r={range}
            off={off}
            onChip={(o) => {
              useUi.getState().setOff(o);
              bump();
            }}
          />
        )}
      </section>
    </div>
  );
}
