// Overlay sheet mockup: .overlay > .scrim + .sheet[role=dialog][aria-modal=true] di body.
// Buka: class open ditambah setelah dua requestAnimationFrame (naik 0,55 dtk lewat CSS).
// Tutup (show=false): class open dilepas, elemen dibuang setelah 420 ms; isi terakhir tetap tampil selama animasi.
// Scrim dan Esc memanggil closeSheet() store; tombol X ada di SheetHeader.
// Ganti isi (swapKey berubah saat terbuka, mis. detail -> edit habit; tambahan di luar mockup):
// sheet lama turun dulu dengan isi lamanya, lalu sheet dengan isi baru naik. Scrim tetap gelap selama ganti.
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
  /** jenis isi (mis. 'detail' / 'add'); bila berubah, scrollTop = 0 dan (bila animasi aktif) sheet turun lalu naik lagi */
  swapKey?: string | null;
}

/** Waktu turun sebelum isi baru naik (ms); kurva var(--ease) praktis selesai pada titik ini. */
const SWAP_DOWN_MS = 380;

export function Sheet({ show, children, sheetRef, swapKey }: SheetProps) {
  const closeSheet = useUi((s) => s.closeSheet);
  const [mounted, setMounted] = useState(show);
  const [open, setOpen] = useState(false);
  const [swapping, setSwapping] = useState(false);
  /** scrim tetap gelap dari mulai turun sampai sheet baru naik */
  const [hold, setHold] = useState(false);
  const last = useRef<ReactNode>(children);
  const frozen = useRef<ReactNode>(null);
  const prevKey = useRef(swapKey);
  const el = useRef<HTMLDivElement | null>(null);
  const raf = useRef(0);

  // Ganti isi saat terbuka: bekukan isi lama selama sheet turun.
  let keyChanged = false;
  if (show && prevKey.current !== swapKey) {
    if (prevKey.current && swapKey && open && canAnimate()) {
      frozen.current = last.current;
      if (!swapping) setSwapping(true);
      if (!hold) setHold(true);
    }
    prevKey.current = swapKey;
    keyChanged = true;
  }
  if (!show) prevKey.current = null;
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
    cancelAnimationFrame(raf.current);
    frozen.current = null;
    setOpen(false);
    setSwapping(false);
    setHold(false);
    const t = setTimeout(() => setMounted(false), 420);
    return () => clearTimeout(t);
  }, [show]);

  // Tanpa animasi: isi baru langsung tampil dari atas.
  useLayoutEffect(() => {
    if (keyChanged && !swapping && el.current) el.current.scrollTop = 0;
  });

  // Animasi ganti: turun -> isi baru, scrollTop 0 -> naik.
  useLayoutEffect(() => {
    if (!swapping) return;
    setOpen(false);
    const t = setTimeout(() => {
      frozen.current = null;
      setSwapping(false);
      // isi baru dirender di posisi bawah, lalu naik pada frame berikutnya
      raf.current = requestAnimationFrame(() => {
        if (el.current) el.current.scrollTop = 0;
        raf.current = requestAnimationFrame(() => {
          raf.current = 0;
          setOpen(true);
          setHold(false);
        });
      });
    }, SWAP_DOWN_MS);
    return () => clearTimeout(t);
  }, [swapping]);
  useLayoutEffect(() => () => cancelAnimationFrame(raf.current), []);

  if (!mounted && !show) return null;
  const body = swapping && frozen.current !== null ? frozen.current : show ? children : last.current;
  return createPortal(
    <div className={'overlay' + (open ? ' open' : '') + (hold && show ? ' hold' : '')}>
      <div className="scrim" onClick={closeSheet}></div>
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        ref={(e) => {
          el.current = e;
          if (sheetRef) (sheetRef as MutableRefObject<HTMLDivElement | null>).current = e;
        }}
      >
        {body}
      </div>
    </div>,
    document.body,
  );
}
