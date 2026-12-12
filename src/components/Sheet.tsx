// Overlay sheet mockup: .overlay > .scrim + .sheet[role=dialog][aria-modal=true] di body.
// Buka: class open ditambah setelah dua requestAnimationFrame (naik 0,55 dtk lewat CSS).
// Tutup (show=false): class open dilepas, elemen dibuang setelah 420 ms; isi terakhir tetap tampil selama animasi.
// Scrim dan Esc memanggil closeSheet() store; tombol X ada di SheetHeader.
import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { useUi } from '../store/uiStore';
import { useEscape } from '../hooks/useEscape';

export interface SheetProps {
  show: boolean;
  children: ReactNode;
  /** akses elemen .sheet (mis. scrollTop = 0 saat ganti isi) */
  sheetRef?: RefObject<HTMLDivElement>;
}

export function Sheet({ show, children, sheetRef }: SheetProps) {
  const closeSheet = useUi((s) => s.closeSheet);
  const [mounted, setMounted] = useState(show);
  const [open, setOpen] = useState(false);
  const last = useRef<ReactNode>(children);
  if (show) last.current = children;

  useEscape(closeSheet, show);

  useLayoutEffect(() => {
    if (show) {
      setMounted(true);
      setOpen(false);
      let r2 = 0;
      const r1 = requestAnimationFrame(() => {
        r2 = requestAnimationFrame(() => setOpen(true));
      });
      return () => {
        cancelAnimationFrame(r1);
        cancelAnimationFrame(r2);
      };
    }
    setOpen(false);
    const t = setTimeout(() => setMounted(false), 420);
    return () => clearTimeout(t);
  }, [show]);


  if (!mounted && !show) return null;
  return createPortal(
    <div className={'overlay' + (open ? ' open' : '')}>
      <div className="scrim" onClick={closeSheet}></div>
      <div className="sheet" role="dialog" aria-modal="true" ref={sheetRef}>
        {show ? children : last.current}
      </div>
    </div>,
    document.body,
  );
}
