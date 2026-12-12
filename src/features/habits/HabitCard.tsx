// Kartu habit (cardHTML mockup): .card > .hd (ikon + nama), .heat 10 minggu (70 sel), tombol check-in.
import { memo, type CSSProperties, type KeyboardEvent } from 'react';
import type { Habit } from '../../domain/types';
import { addD, tk } from '../../domain/dates';
import { cnt, streak } from '../../domain/metrics';
import { Icon } from '../../components/Icon';
import { Heatmap, type HeatCell } from '../../components/Heatmap';
import { useUi } from '../../store/uiStore';
import { CheckInButton } from './CheckInButton';

/** 70 sel: mulai Senin 9 minggu sebelum minggu ini; hari depan fut, hari ini today, on/part, pop pada hari terpilih. */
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

export interface HabitCardProps {
  habit: Habit;
  /** --i (stagger intro); 0 bila kartu dipasang ulang sendirian, seperti cardHTML(h,0) */
  i: number;
  today: Date;
  /** hari terpilih (hari ini / kemarin) */
  day: Date;
  onOpen: (id: string) => void;
  onCheck: (h: Habit) => void;
}

function HabitCardInner({ habit: h, i, today, day, onOpen, onCheck }: HabitCardProps) {
  // ui.pop dibaca saat render tanpa berlangganan: pop=null 500 ms kemudian TIDAK merender ulang (sama mockup).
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
        <b>{h.name}</b>
      </div>
      <Heatmap className="heat" cells={cardCells(h, today, day, pop)} />
      <CheckInButton habitId={h.id} count={c0} target={h.target} streak={c0 >= h.target ? streak(h, today) : 0} fresh={pop} onCheck={() => onCheck(h)} />
    </div>
  );
}

export const HabitCard = memo(HabitCardInner);
