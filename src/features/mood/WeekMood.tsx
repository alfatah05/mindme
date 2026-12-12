// Panel "This week" viewMood() mockup: 7 .wd Senin–Minggu; .wc.on --c warna mood + ikon m{v} 22/2,
// .wc.tdy (outline putih) untuk hari ini, .wd.fut (redup) untuk hari depan.
import type { CSSProperties } from 'react';
import { Icon } from '../../components/Icon';
import { DL, MC } from '../../domain/constants';
import { addD, dowMon } from '../../domain/dates';
import { moodOf } from '../../domain/mood';
import type { MoodMap } from '../../domain/types';

export function WeekMood({ mood, today }: { mood: MoodMap; today: Date }) {
  const dow = dowMon(today);
  return (
    <div className="panel">
      <div className="wk">
        {DL.map((l, i) => {
          const d = addD(today, i - dow);
          const v = moodOf(mood, d);
          return (
            <div className={'wd' + (d > today ? ' fut' : '')} key={i}>
              <span>{l}</span>
              <span className={'wc' + (v ? ' on' : '') + (i === dow ? ' tdy' : '')} style={v ? ({ '--c': MC[v - 1] } as CSSProperties) : undefined}>
                {v ? <Icon name={'m' + v} size={22} strokeWidth={2} /> : null}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
