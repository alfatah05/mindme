// Kartu habit: .card > .hd (ikon + nama marquee bila panjang), .heat, check-in.
import { memo, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import type { Habit } from '../../domain/types';
import { addD, tk } from '../../domain/dates';
import { cnt, streak } from '../../domain/metrics';
import { Icon } from '../../components/Icon';
import { Heatmap, type HeatCell } from '../../components/Heatmap';
import { useUi } from '../../store/uiStore';
import { CheckInButton } from './CheckInButton';

export function cardCells(h: Habit, today: Date, day: Date, pop: boolean): HeatCell[] {
  const start = addD(today, -((today.getDay() + 6) % 7) - 63);
  const tKey = tk(today);
  const dKey = tk(day);
  const cells: HeatCell[] = [];
  for (let k = 0; k < 70; k++) {
    const d = addD(start, k);
    if (d > today) {
      cells.push({ cls: 'c fut' });
      continue;
    }
    const c = cnt(h, d);
    let cl = 'c';
    if (c >= h.target) cl += ' on';
    else if (c > 0) cl += ' part';
    const key = tk(d);
    if (key === tKey) cl += ' today';
    if (key === dKey && pop) cl += ' pop';
    cells.push({ cls: cl });
  }
  return cells;
}

/** Nama panjang: jeda → geser ke akhir → jeda → fade → muncul lagi dari awal. */
function HabitName({ name }: { name: string }) {
  const wrap = useRef<HTMLSpanElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  const [overflow, setOverflow] = useState(false);

  useEffect(() => {
    const w = wrap.current;
    const t = text.current;
    if (!w || !t) return;
    const measure = () => {
      const dx = Math.min(0, w.clientWidth - t.scrollWidth);
      t.style.setProperty('--dx', dx + 'px');
      setOverflow(dx < -1);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(w);
    return () => ro.disconnect();
  }, [name]);

  return (
    <span className="hn" ref={wrap}>
      <span className={'hn-t' + (overflow ? ' scroll' : '')} ref={text}>
        {name}
      </span>
    </span>
  );
}

export interface HabitCardProps {
  habit: Habit;
  i: number;
  today: Date;
  day: Date;
  onOpen: (id: string) => void;
  onCheck: (h: Habit) => void;
}

function HabitCardInner({ habit: h, i, today, day, onOpen, onCheck }: HabitCardProps) {
  const pop = useUi.getState().pop === h.id;
  const c0 = cnt(h, day);
  const style = { '--c': h.color, '--i': i } as CSSProperties;
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onOpen(h.id);
    }
  };
  return (
    <div className="card" style={style} data-open={h.id} role="button" tabIndex={0} aria-label={h.name + ' details'} onClick={() => onOpen(h.id)} onKeyDown={key}>
      <div className="hd">
        <Icon name={h.icon} size={16} strokeWidth={2.1} />
        <b>
          <HabitName name={h.name} />
        </b>
      </div>
      <Heatmap className="heat" cells={cardCells(h, today, day, pop)} />
      <CheckInButton habitId={h.id} count={c0} target={h.target} streak={c0 >= h.target ? streak(h, today) : 0} fresh={pop} onCheck={() => onCheck(h)} />
    </div>
  );
}

export const HabitCard = memo(HabitCardInner);
