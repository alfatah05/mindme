// Isi sheet detail habit (detailHTML mockup): header sticky (edit, ikon+nama berwarna, X), heatmap 17 minggu
// dengan label M/W/F, 4 tile, tombol check-in sticky (.stick, selalu hari ini), Delete dua ketukan.
import type { CSSProperties } from 'react';
import type { Habit } from '../../domain/types';
import { addD, tk } from '../../domain/dates';
import { bestStreak, cnt, monthGoal, rateRange, streak, total } from '../../domain/metrics';
import { Icon } from '../../components/Icon';
import { SheetHeader } from '../../components/SheetHeader';
import { ConfirmButton } from '../../components/ConfirmButton';
import { Heatmap, type HeatCell } from '../../components/Heatmap';

/** 17 kolom × 7 baris (Senin di atas); hari depan fut (disembunyikan CSS), hari ini today. */
export function detailCells(h: Habit, today: Date): HeatCell[] {
  const W = 17;
  const dow = (today.getDay() + 6) % 7;
  const first = addD(today, -dow - 7 * (W - 1));
  const tKey = tk(today);
  const cells: HeatCell[] = [];
  for (let c = 0; c < W; c++)
    for (let r = 0; r < 7; r++) {
      const d = addD(first, c * 7 + r);
      const n = cnt(h, d);
      let cl = 'c';
      if (d > today) cl += ' fut';
      else {
        if (n >= h.target) cl += ' on';
        else if (n > 0) cl += ' part';
        if (tk(d) === tKey) cl += ' today';
      }
      cells.push({ cls: cl });
    }
  return cells;
}

export interface HabitDetailSheetProps {
  habit: Habit;
  today: Date;
  onCheck: (h: Habit) => void;
  onEdit: (h: Habit) => void;
  onDelete: (h: Habit) => void;
}

const TILE: CSSProperties = { minHeight: '132px' };
/** Jarak Check in -> Delete 10px seperti sheet reminder (Save -> Delete): .stick punya padding bawah 14px + safe area,
 *  jadi Delete ditarik naik sebesar selisihnya (di atas lapisan .stick agar tidak tertutup gradien). */
const DEL: CSSProperties = { marginTop: 'calc(-4px - env(safe-area-inset-bottom, 0px))', height: '50px', position: 'relative', zIndex: 3 };

export function HabitDetailSheet({ habit: h, today, onCheck, onEdit, onDelete }: HabitDetailSheetProps) {
  const s = streak(h, today);
  const best = bestStreak(h, today);
  const tot = total(h);
  const r30 = Math.round(rateRange(h, 30, today) * 100);
  const g = monthGoal(h, today);
  const dn = cnt(h, today) >= h.target;
  const big: CSSProperties = { color: h.color };
  return (
    <>
      <SheetHeader
        left={
          <button className="gbtn round" data-edit={h.id} aria-label="Edit habit" onClick={() => onEdit(h)}>
            <Icon name="edit" size={19} strokeWidth={2.1} />
          </button>
        }
        titleStyle={{ color: h.color }}
        title={
          <>
            <Icon name={h.icon} size={18} strokeWidth={2.1} />
            <span style={{ color: '#fff' }}>{h.name}</span>
          </>
        }
      />
      <div style={{ ['--c' as string]: h.color }}>
        <div className="dwrap">
          <div className="dlab">
            <span>M</span>
            <span></span>
            <span>W</span>
            <span></span>
            <span>F</span>
            <span></span>
            <span></span>
          </div>
          <Heatmap className="dheat" cells={detailCells(h, today)} />
        </div>
        <div className="tiles">
          <div className="tile" style={TILE}>
            <div className="lb">
              <Icon name="flame" size={16} /> Streak
            </div>
            <div className="big" style={big}>
              {s}
            </div>
            <div className="note">
              Longest: <b>{best}</b>
            </div>
          </div>
          <div className="tile" style={TILE}>
            <div className="lb">
              <Icon name="list" size={16} /> Total check-ins
            </div>
            <div className="big" style={big}>
              {tot}
            </div>
            <div className="note">
              Target: <b>{h.target + '× a day'}</b>
            </div>
          </div>
          <div className="tile" style={TILE}>
            <div className="lb">
              <Icon name="half" size={16} /> Last 30 days
            </div>
            <div className="big" style={big}>
              {r30 + '%'}
            </div>
            <div className="note">of days completed</div>
          </div>
          <div className="tile" style={TILE}>
            <div className="lb">
              <Icon name="star" size={16} /> Month goal
            </div>
            <div className="big" style={big}>
              {g.pct + '%'}
            </div>
            <div>
              <div className="bar" style={{ marginTop: 0 }}>
                <i style={{ width: g.pct + '%' }}></i>
              </div>
              <div className="note" style={{ marginTop: '6px' }}>
                {g.done + ' of ' + g.days + ' days'}
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="stick">
        <button className="cta" data-chk={h.id} style={dn ? { background: '#2a2a2d', color: '#fff' } : undefined} onClick={() => onCheck(h)}>
          {dn ? 'Undo today' : 'Check in'}
        </button>
      </div>
      <ConfirmButton className="cta danger" data-del={h.id} style={DEL} confirmKey="del" onConfirm={() => onDelete(h)}>
        {(armed) => (armed ? 'Tap again to delete' : 'Delete habit')}
      </ConfirmButton>
    </>
  );
}
