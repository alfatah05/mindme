// Overlay sheet mockup: .overlay > .scrim + .sheet[role=dialog][aria-modal=true] di body.
// Buka: class open ditambah setelah dua requestAnimationFrame (naik 0,55 dtk lewat CSS).
// Tutup (show=false): class open dilepas, elemen dibuang setelah 420 ms; isi terakhir tetap tampil selama animasi.
// Scrim dan Esc memanggil closeSheet() store; tombol X ada di SheetHeader.
import { useLayoutEffect, useRef, useState, type MutableRefObject, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { useUi } from '../store/uiStore';
import { useEscape } from '../hooks/useEscape';
import { canAnimate } from '../app/motion';

export interface SheetProps {
  show: boolean;
  children: ReactNode;
  /** akses elemen .sheet (mis. scrollTop = 0 saat ganti isi) */
  sheetRef?: RefObject<HTMLDivElement>;
  /** jenis isi (mis. 'detail' / 'add'); bila berubah saat sheet terbuka, tinggi sheet beranimasi dan isi baru memudar masuk */
  swapKey?: string | null;
}

/** Durasi animasi tinggi sheet saat ganti isi (tambahan di luar mockup), kurva var(--ease). */
const SWAP_MS = 500;

export function Sheet({ show, children, sheetRef, swapKey }: SheetProps) {
  const closeSheet = useUi((s) => s.closeSheet);
  const [mounted, setMounted] = useState(show);
  const [open, setOpen] = useState(false);
  const last = useRef<ReactNode>(children);
  if (show) last.current = children;

  useEscape(closeSheet, show);

  // Ganti isi (detail <-> edit): tinggi lama -> tinggi baru dengan transisi, isi baru memudar masuk.
  const own = useRef<HTMLDivElement | null>(null);
  const lastH = useRef(0);
  const lastKey = useRef(swapKey);
  const anim = useRef(0);
  useLayoutEffect(() => {
    const el = own.current;
    if (!el) return;
    const prev = lastKey.current;
    lastKey.current = swapKey;
    if (open && show && prev && swapKey && prev !== swapKey && lastH.current && canAnimate()) {
      const from = lastH.current;
      window.clearTimeout(anim.current);
      el.style.height = '';
      const to = el.offsetHeight;
      el.classList.remove('swap');
      void el.offsetWidth;
      el.classList.add('swap');
      if (Math.abs(to - from) > 1) {
        el.style.transition = 'none';
        el.style.height = from + 'px';
        void el.offsetHeight;
        el.style.transition = 'transform .55s var(--ease), height ' + SWAP_MS + 'ms var(--ease)';
        el.style.height = to + 'px';
      }
      anim.current = window.setTimeout(() => {
        anim.current = 0;
        el.style.height = '';
        el.style.transition = '';
        el.classList.remove('swap');
        lastH.current = el.offsetHeight;
      }, SWAP_MS + 20);
      return;
    }
    if (!anim.current) lastH.current = el.offsetHeight;
  });
  useLayoutEffect(() => () => window.clearTimeout(anim.current), []);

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
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        ref={(el) => {
          own.current = el;
          if (sheetRef) (sheetRef as MutableRefObject<HTMLDivElement | null>).current = el;
        }}
      >
        {show ? children : last.current}
      </div>
    </div>,
    document.body,
  );
}
