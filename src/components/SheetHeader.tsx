// shd(t) mockup: .shead sticky dengan slot kiri (kosong atau tombol), judul h3, tombol X (.gbtn.round[data-close]).
import type { CSSProperties, ReactNode } from 'react';
import { Icon } from './Icon';
import { useUi } from '../store/uiStore';

export interface SheetHeaderProps {
  title: ReactNode;
  /** isi slot kiri; default <span></span> */
  left?: ReactNode;
  titleStyle?: CSSProperties;
}

export function SheetHeader({ title, left, titleStyle }: SheetHeaderProps) {
  const closeSheet = useUi((s) => s.closeSheet);
  return (
    <div className="shead">
      {left ?? <span></span>}
      <h3 style={titleStyle}>{title}</h3>
      <button className="gbtn round" data-close="" aria-label="Close" onClick={closeSheet}>
        <Icon name="close" size={20} strokeWidth={2.2} />
      </button>
    </div>
  );
}
