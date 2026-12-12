// Tombol .chk di kartu (cardHTML mockup): "Check In" / "Check In n/target" / selesai (centang + ×n + api streak).
import type { MouseEvent } from 'react';
import { Flame } from '../../components/Flame';

export interface CheckInButtonProps {
  habitId: string;
  /** count pada hari terpilih */
  count: number;
  target: number;
  /** streak(h) hari ini (dipakai hanya saat selesai) */
  streak: number;
  /** ui.pop === habit.id saat kartu dirender */
  fresh: boolean;
  onCheck: () => void;
}

export function CheckInButton({ habitId, count, target, streak, fresh, onCheck }: CheckInButtonProps) {
  const done = count >= target;
  const click = (e: MouseEvent) => {
    e.stopPropagation(); // jangan membuka detail
    onCheck();
  };
  return (
    <button className={'chk' + (done ? ' done' : '') + (done && fresh ? ' fresh' : '')} data-chk={habitId} onClick={click}>
      {done ? (
        <span className="dn">
          <span className="okc">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
              <path pathLength="1" d="M5 12.500l4.500 4.500L19 7.500" />
            </svg>
          </span>
          {target > 1 && <small>{'×' + count}</small>}
          {streak > 0 && (
            <span className="stk">
              <Flame n={streak} />
              <b>{streak}</b>
            </span>
          )}
        </span>
      ) : (
        <>
          {'Check In' + (target > 1 && count > 0 ? ' ' : '')}
          {target > 1 && count > 0 && <small>{count + '/' + target}</small>}
        </>
      )}
    </button>
  );
}
