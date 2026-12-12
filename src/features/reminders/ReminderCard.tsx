// remCard(r) mockup. Event: ikon kalender, judul, whenTxt, countdown besar (.cd). Routine: ikon lonceng,
// freqTxt · jam, .cdw berisi .cd.sm ("in ..."/"Off") dan switch .rtog. Kartu redup (.off) bila event lewat / routine off.
// data-cd = waktu kemunculan (ms) atau 0; hanya .cd dengan data-cd ≠ 0 yang diperbarui tiap 15 dtk (setInterval mockup),
// lewat <Countdown> yang memakai useTick: hanya teks countdown itu yang render ulang.
import { memo, useMemo, type CSSProperties, type KeyboardEvent, type MouseEvent } from 'react';
import { Icon } from '../../components/Icon';
import { Switch } from '../../components/Switch';
import { useTick } from '../../hooks/useTick';
import { atOf, fmtCD, freqTxt, whenTxt } from '../../domain/reminders';
import type { Reminder } from '../../domain/types';

export interface CountdownProps {
  /** data-cd: ms kemunculan, 0 = statis */
  at: number;
  sm?: boolean;
  /** teks awal (dihitung saat kartu dirender) */
  text: string;
  /** waktu render kartu */
  now: Date;
}

/** .cd(.sm)[data-cd] — teks diperbarui setiap 15 dtk bila at ≠ 0, tanpa animasi. */
export function Countdown({ at, sm, text, now }: CountdownProps) {
  const tick = useTick(15000);
  const t = Math.max(tick.getTime(), now.getTime());
  const out = at && t > now.getTime() ? (sm ? 'in ' : '') + fmtCD(at - t) : text;
  return (
    <div className={'cd' + (sm ? ' sm' : '')} data-cd={String(at)}>
      {out}
    </div>
  );
}

export interface ReminderCardProps {
  r: Reminder;
  now: Date;
  /** --i untuk stagger intro */
  i?: number;
  onOpen: (id: string) => void;
  onToggle: (id: string) => void;
}

function ReminderCardInner({ r, now: pageNow, i = 0, onOpen, onToggle }: ReminderCardProps) {
  // Toggle mockup menghitung ulang atOf kartu itu dengan waktu saat itu: waktu baru setiap r berubah.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const now = useMemo(() => new Date(), [r, pageNow]);
  const at = atOf(r, now);
  const ev = r.kind === 'event';
  const past = ev && (!at || at <= now);
  const off = ev ? past : !r.on;
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onOpen(r.id);
    }
  };
  const tog = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    onToggle(r.id);
  };
  const style = { '--c': r.color || '#7BE05A', '--i': i } as CSSProperties;
  return (
    <div className={'rem' + (off ? ' off' : '')} style={style} data-rem={r.id} role="button" tabIndex={0} onClick={() => onOpen(r.id)} onKeyDown={key}>
      <span className="ico">
        <Icon name={ev ? 'cal' : 'bell'} size={19} strokeWidth={2} />
      </span>
      <div className="rb">
        <div className="rl2">{r.title}</div>
        <div className="rs">{r.kind === 'event' ? (at ? whenTxt(at, now) : '') : freqTxt(r) + ' \u00b7 ' + r.time}</div>
      </div>
      {ev ? (
        <Countdown at={at && !past ? +at : 0} text={at ? fmtCD(+at - +now) : ''} now={now} />
      ) : (
        <div className="cdw">
          <Countdown at={r.on && at ? +at : 0} sm text={r.on && at ? 'in ' + fmtCD(+at - +now) : 'Off'} now={now} />
          <button className="rtog" data-rt={r.id} aria-label="Toggle reminder" onClick={tog}>
            <Switch on={r.on} />
          </button>
        </div>
      )}
    </div>
  );
}

/** Kartu reminder (memo): hanya render ulang bila reminder-nya atau waktu render halaman berubah. */
export const ReminderCard = memo(ReminderCardInner);
