// remCard(r) mockup, diperluas dengan konfirmasi Done.
// Event & routine kini berbentuk sama: ikon, judul, keterangan, lalu countdown besar (.cd) di kanan.
// Setelah countdown habis, angka diganti tombol "Done" yang bertahan 1 jam. Dikonfirmasi → pindah ke Passed (Done);
// tidak dikonfirmasi → pindah ke Passed (Missed). Switch on/off routine ada di sheet edit, bukan di kartu.
// data-cd = waktu kemunculan (ms) atau 0; hanya .cd dengan data-cd ≠ 0 yang diperbarui tiap 15 dtk lewat <Countdown>.
import { memo, useMemo, type CSSProperties, type KeyboardEvent, type MouseEvent } from 'react';
import { Icon } from '../../components/Icon';
import { useTick } from '../../hooks/useTick';
import { atOf, eventPhase, fmtCD, freqTxt, openOccurrence, whenTxt, type PassedItem } from '../../domain/reminders';
import type { Reminder } from '../../domain/types';

export interface CountdownProps {
  /** data-cd: ms kemunculan, 0 = statis */
  at: number;
  /** teks awal (dihitung saat kartu dirender) */
  text: string;
  /** waktu render kartu */
  now: Date;
}

/** .cd[data-cd] — teks diperbarui setiap 15 dtk bila at ≠ 0, tanpa animasi. */
export function Countdown({ at, text, now }: CountdownProps) {
  const tick = useTick(15000);
  const t = Math.max(tick.getTime(), now.getTime());
  const out = at && t > now.getTime() ? fmtCD(at - t) : text;
  return (
    <div className="cd" data-cd={String(at)}>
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
  /** Konfirmasi Done. `atMs` = waktu kemunculan yang dikonfirmasi (dipakai routine). */
  onDone: (id: string, atMs: number) => void;
}

function ReminderCardInner({ r, now: pageNow, i = 0, onOpen, onDone }: ReminderCardProps) {
  // Waktu baru setiap r berubah (mis. setelah Done atau disimpan) atau halaman menyegarkan waktunya.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const now = useMemo(() => new Date(), [r, pageNow]);
  const ev = r.kind === 'event';
  // Kemunculan yang menunggu konfirmasi (tombol Done terbuka), kalau ada.
  const open = r.kind === 'event' ? (eventPhase(r, now) === 'confirm' ? atOf(r, now) : null) : openOccurrence(r, now);
  const at = atOf(r, now);
  const off = !ev && !r.on;
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onOpen(r.id);
    }
  };
  const done = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (open) onDone(r.id, +open);
  };
  const style = { '--c': r.color || '#7BE05A', '--i': i } as CSSProperties;
  const live = !off && !open && at ? +at : 0;
  return (
    <div className={'rem' + (off ? ' off' : '')} style={style} data-rem={r.id} role="button" tabIndex={0} onClick={() => onOpen(r.id)} onKeyDown={key}>
      <span className="ico">
        <Icon name={ev ? 'cal' : 'bell'} size={19} strokeWidth={2} />
      </span>
      <div className="rb">
        <div className="rl2">{r.title}</div>
        <div className="rs">{r.kind === 'event' ? (at ? whenTxt(at, now) : '') : freqTxt(r) + ' \u00b7 ' + r.time}</div>
      </div>
      {open ? (
        <button className="rdone" data-done={r.id} aria-label={'Mark ' + r.title + ' as done'} onClick={done}>
          Done
        </button>
      ) : off ? (
        <Countdown at={0} text="Off" now={now} />
      ) : (
        <Countdown at={live} text={at ? fmtCD(+at - +now) : ''} now={now} />
      )}
    </div>
  );
}

/** Kartu reminder (memo): hanya render ulang bila reminder-nya atau waktu render halaman berubah. */
export const ReminderCard = memo(ReminderCardInner);

export interface PassedCardProps {
  item: PassedItem;
  now: Date;
  i?: number;
  onOpen: (id: string) => void;
}

/** Kartu di section Passed: judul, kapan, dan status Done / Missed. Redup seperti kartu .off. */
function PassedCardInner({ item, now, i = 0, onOpen }: PassedCardProps) {
  const { r, at, status } = item;
  const style = { '--c': r.color || '#7BE05A', '--i': i } as CSSProperties;
  return (
    <div className="rem off" style={style} data-rem={r.id} data-passed={status} role="button" tabIndex={0} onClick={() => onOpen(r.id)} onKeyDown={(e) => {
      if (e.target !== e.currentTarget) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onOpen(r.id);
      }
    }}>
      <span className="ico">
        <Icon name={r.kind === 'event' ? 'cal' : 'bell'} size={19} strokeWidth={2} />
      </span>
      <div className="rb">
        <div className="rl2">{r.title}</div>
        <div className="rs">{whenTxt(at, now)}</div>
      </div>
      <div className={'rst ' + status}>{status === 'done' ? 'Done' : 'Missed'}</div>
    </div>
  );
}

export const PassedCard = memo(PassedCardInner);
