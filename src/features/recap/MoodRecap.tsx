// moodRecap(y) mockup: h2 Mood, heatmap mood (#mg, warna MC per level), readout #mr saat sel diketuk,
// legend Awful..Great, tile Average mood (berwarna) + Days logged, "By mood" 5 baris (bar tumbuh, jumlah hari).
// Angka dari moodRecapYear (src/domain/mood.ts).
import { useState, type MouseEvent } from 'react';
import { Icon } from '../../components/Icon';
import { MC, MN } from '../../domain/constants';
import { fmtMD, parseK } from '../../domain/dates';
import { moodRecapYear } from '../../domain/mood';
import type { MoodMap } from '../../domain/types';

/** Isi readout #mr untuk hari key: tanggal · <b>Mood</b> · tag, atau "No entry". */
export function moodReadout(mood: MoodMap, key: string): { date: string; name: string | null; tags: string } {
  const m = mood[key];
  return {
    date: fmtMD.format(parseK(key)),
    name: m ? MN[m.v - 1] : null,
    tags: m && m.tags.length ? ' \u00b7 ' + m.tags.join(', ') : '',
  };
}

export interface MoodRecapProps {
  mood: MoodMap;
  year: number;
  today: Date;
}

export function MoodRecap({ mood, year, today }: MoodRecapProps) {
  const R = moodRecapYear(mood, year, today);
  const [pick, setPick] = useState<string | null>(null);
  const rd = pick ? moodReadout(mood, pick) : null;

  const onGrid = (e: MouseEvent<HTMLDivElement>) => {
    const b = (e.target as Element).closest('.c') as HTMLElement | null;
    if (b && b.dataset.md) setPick(b.dataset.md);
  };

  return (
    <>
      <h2>Mood</h2>
      <div className="dl">
        <span>Jan 01</span>
        <span id="mr" style={{ color: 'var(--muted)' }}>
          {rd &&
            (rd.name ? (
              <>
                {rd.date} · <b>{rd.name}</b>
                {rd.tags}
              </>
            ) : (
              rd.date + ' \u00b7 No entry'
            ))}
        </span>
      </div>
      <div className="recapgrid" id="mg" onClick={onGrid}>
        {R.cells.map((c) => (
          <i
            key={c.key}
            className={'c' + (c.fut ? ' fut' : '')}
            data-md={c.key}
            style={c.color ? { background: c.color } : undefined}
          ></i>
        ))}
      </div>
      <div className="dl">
        <span></span>
        <span>Dec 31</span>
      </div>
      <div className="legend">
        Awful{' '}
        {MC.map((c) => (
          <i key={c} style={{ background: c }}></i>
        ))}{' '}
        Great
      </div>
      <div className="tiles">
        <div className="tile">
          <div className="lb">
            <Icon name="half" size={16} /> Average mood
          </div>
          <div className="big" style={{ color: R.avgColor }}>
            {R.n ? R.avg.toFixed(1) : '\u2013'}
          </div>
          <div className="note">
            {R.n ? (
              <>
                Mostly <b>{R.avgName}</b>
              </>
            ) : (
              'No entries yet'
            )}
          </div>
        </div>
        <div className="tile">
          <div className="lb">
            <Icon name="cal" size={16} /> Days logged
          </div>
          <div className="big">{R.n}</div>
          <div className="note">mood entries in {year}</div>
        </div>
      </div>
      <h2>By mood</h2>
      <div>
        {R.rows.map((r) => (
          <div key={r.v} className="row" style={{ ['--c' as string]: r.color }}>
            <span className="ico">
              <Icon name={'m' + r.v} size={19} strokeWidth={2} />
            </span>
            <span className="nm">{r.name}</span>
            <div className="bar g">
              <i style={{ width: r.pct + '%' }}></i>
            </div>
            <span className="pc">{r.count}</span>
          </div>
        ))}
      </div>
    </>
  );
}
