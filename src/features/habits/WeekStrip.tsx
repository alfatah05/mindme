// Strip 7 hari (weekHTML mockup): cincin progres ratioDay, hari ini/kemarin bisa dipilih, sisanya .lock.
// Elemen dipertahankan antar check-in sehingga stroke-dashoffset bertransisi (updWeek mockup).
import type { Habit } from '../../domain/types';
import { addD, fmtLong } from '../../domain/dates';
import { ratioDay } from '../../domain/metrics';

const L = 'SMTWTFS';

export interface WeekStripProps {
  habits: Habit[];
  today: Date;
  back: boolean;
  /** i = 0 (hari ini) … 6 (enam hari lalu) */
  onPick: (i: number) => void;
}

export function WeekStrip({ habits, today, back, onPick }: WeekStripProps) {
  const out = [];
  for (let i = 6; i >= 0; i--) {
    const d = addD(today, -i);
    const r = ratioDay(habits, d);
    const sel = i === (back ? 1 : 0);
    out.push(
      <button
        key={i}
        className={'dy' + (sel ? ' sel' : '') + (i > 1 ? ' lock' : '')}
        data-day={i}
        aria-pressed={sel}
        aria-label={fmtLong.format(d) + ', ' + Math.round(r * 100) + '% done'}
        onClick={() => onPick(i)}
      >
        {L[d.getDay()]}
        <span className="rg">
          <svg viewBox="0 0 36 36">
            <circle className="tr0" cx="18" cy="18" r="16" />
            <circle className="pr" cx="18" cy="18" r="16" pathLength="100" strokeDasharray="100" style={{ strokeDashoffset: 100 - r * 100, opacity: r ? 1 : 0 }} />
          </svg>
          <b>{d.getDate()}</b>
        </span>
      </button>,
    );
  }
  return <div className="week">{out}</div>;
}
