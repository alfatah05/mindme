// folderHTML(f) mockup: .fld --c (tab berwarna lewat ::before), .fb0 > .pp (dua kertas intip),
// .fb (pita bawah: nama + jumlah note, titik tiga [data-fm]).
import { memo, type CSSProperties, type MouseEvent } from 'react';
import { Icon } from '../../components/Icon';
import type { Folder } from '../../domain/types';

export interface FolderCardProps {
  folder: Folder;
  count: number;
  onOpen: (id: string) => void;
  onMenu: (btn: HTMLButtonElement, f: Folder) => void;
}

export const FolderCard = memo(function FolderCard({ folder: f, count, onOpen, onMenu }: FolderCardProps) {
  const click = (e: MouseEvent<HTMLDivElement>) => {
    if ((e.target as Element).closest('[data-fm]')) return;
    onOpen(f.id);
  };
  return (
    <div className="fld" style={{ '--c': f.color } as CSSProperties} data-fld={f.id} role="button" tabIndex={0} onClick={click}>
      <div className="fb0">
        <div className="pp">
          <b>
            <i></i>
            <i></i>
            <i></i>
          </b>
          <b>
            <i></i>
            <i></i>
          </b>
        </div>
        <div className="fb">
          <div>
            <strong>{f.name}</strong>
            <small>{count}</small>
          </div>
          <button className="dots3" data-fm={f.id} aria-label="More" onClick={(e) => onMenu(e.currentTarget, f)}>
            <Icon name="dots" size={20} strokeWidth={2.4} />
          </button>
        </div>
      </div>
    </div>
  );
});
