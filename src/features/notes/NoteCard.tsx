// noteHTML(n) mockup: .nc (flat) atau .nc.tinted --c warna folder (hanya di dalam folder),
// h4 judul/"Untitled", p isi (bila ada), .nf: tanggal, ikon pin, tombol titik tiga [data-nm].
import { memo, type CSSProperties, type MouseEvent } from 'react';
import { Icon } from '../../components/Icon';
import { noteDate } from '../../domain/notes';
import type { Note } from '../../domain/types';

export interface NoteCardProps {
  note: Note;
  /** warna folder bila sedang di dalam folder (kartu tinted) */
  tint?: string;
  /** --i untuk stagger intro */
  i?: number;
  today: Date;
  onOpen: (id: string) => void;
  onMenu: (btn: HTMLButtonElement, n: Note) => void;
}

export const NoteCard = memo(function NoteCard({ note: n, tint, i = 0, today, onOpen, onMenu }: NoteCardProps) {
  const click = (e: MouseEvent<HTMLDivElement>) => {
    // [data-nm] diperiksa lebih dulu di mockup: titik tiga tidak membuka editor.
    if ((e.target as Element).closest('[data-nm]')) return;
    onOpen(n.id);
  };
  const style = { ...(tint ? { '--c': tint } : {}), '--i': i } as CSSProperties;
  return (
    <div className={'nc' + (tint ? ' tinted' : '')} style={style} data-note={n.id} role="button" tabIndex={0} onClick={click}>
      <h4>{n.title || 'Untitled'}</h4>
      {n.body ? <p>{n.body}</p> : null}
      <div className="nf">
        <span>{noteDate(n.ts, today)}</span>
        {n.pin ? <Icon name="pin" size={14} strokeWidth={2.1} /> : null}
        <button className="dots3" data-nm={n.id} aria-label="More" onClick={(e) => onMenu(e.currentTarget, n)}>
          <Icon name="dots" size={20} strokeWidth={2.4} />
        </button>
      </div>
    </div>
  );
});
