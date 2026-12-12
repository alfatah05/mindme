// Gestur geser antar 4 tab utama (tambahan di luar mockup).
// - Tiap panel (.pslot aktif + .peek.l/.peek.r) di-transform per frame — bukan #stage —
//   supaya overflow:hidden di #stage tidak memotong tetangga (penyebab layar hitam saat geser).
// - Indikator tab ikut bergeser proporsional; onNear untuk header saat lewat 50%.
// - Lepas jari: snap dengan kurva var(--ease); ujung kiri/kanan efek karet.
import { useEffect, useRef, type RefObject } from 'react';
import { TABS } from './routes';

/** Jarak antar halaman saat geser, sama dengan animasi tab (styles/motion.css). */
export const PAGE_GAP = 32;
const LOCK = 8;
const SNAP_MS = 420;
/** Elemen dengan gestur/scroll horizontal sendiri: geser halaman tidak dimulai dari sini. */
const SKIP = '.dial, .chips, .frow, input, textarea, select, [contenteditable="true"], [data-noswipe]';

export interface SwipeTabsOptions {
  main: RefObject<HTMLElement>;
  stage: RefObject<HTMLElement>;
  /** indeks tab utama aktif bila geser boleh dimulai, selain itu -1 */
  canStart: () => number;
  /** pasang halaman tetangga (indeks, atau -1 bila tidak ada) — dipanggil saat lock horizontal */
  peek: (left: number, right: number) => void;
  /** pindah ke tab i (dipanggil setelah animasi snap selesai) */
  commit: (i: number) => void;
  /** geser dibatalkan */
  cancel: () => void;
  /** tab terdekat selama geser (untuk header); -1 saat tidak geser */
  onNear?: (i: number) => void;
}

function panels(stage: HTMLElement): { active: HTMLElement | null; left: HTMLElement | null; right: HTMLElement | null } {
  let active: HTMLElement | null = null;
  let left: HTMLElement | null = null;
  let right: HTMLElement | null = null;
  stage.querySelectorAll<HTMLElement>(':scope > .pslot').forEach((el) => {
    if (el.classList.contains('out')) return;
    if (el.classList.contains('peek')) {
      if (el.classList.contains('l')) left = el;
      else if (el.classList.contains('r')) right = el;
      return;
    }
    // slot aktif: relative, bukan peek/out
    if (!active) active = el;
  });
  return { active, left, right };
}

function setTx(el: HTMLElement | null, x: number | null, transition = '') {
  if (!el) return;
  el.style.transition = transition;
  if (x === null) {
    el.style.transform = '';
    el.style.willChange = '';
  } else {
    el.style.willChange = 'transform';
    el.style.transform = 'translate3d(' + x + 'px,0,0)';
  }
}

export function useSwipeTabs(o: SwipeTabsOptions): void {
  const opt = useRef(o);
  opt.current = o;

  useEffect(() => {
    const main = opt.current.main.current;
    if (!main) return;
    let on = false;
    let lock = 0; // 0 belum, 1 horizontal, -1 vertikal
    let idx = -1;
    let sx = 0;
    let sy = 0;
    let base = 0;
    let off = 0;
    let w = 0;
    let lx = 0;
    let lt = 0;
    let v = 0;
    let raf = 0;
    let settling = false;
    const ind = () => document.querySelector<HTMLElement>('#tabs .ind');
    let near = -1;
    const mark = (k: number) => {
      if (k === near) return;
      near = k;
      document.querySelectorAll('#tabs .tab').forEach((b, j) => b.classList.toggle('sel', j === k));
      opt.current.onNear?.(k);
    };

    const paint = () => {
      raf = 0;
      const st = opt.current.stage.current;
      if (st) {
        const p = panels(st);
        // aktif di `off`; kiri di off-w; kanan di off+w (w sudah termasuk PAGE_GAP)
        setTx(p.active, off);
        setTx(p.left, off - w);
        setTx(p.right, off + w);
      }
      const i = ind();
      if (i) i.style.transform = 'translateX(' + (idx - off / w) * 100 + '%)';
      mark(Math.round(idx - off / w));
    };

    const clearPanelTx = (st: HTMLElement | null) => {
      if (!st) return;
      const p = panels(st);
      setTx(p.active, null);
      setTx(p.left, null);
      setTx(p.right, null);
      st.classList.remove('swiping');
    };

    const start = (e: TouchEvent) => {
      on = false;
      if (settling || e.touches.length !== 1) return;
      const t = e.target as Element | null;
      if (t && t.closest && t.closest(SKIP)) return;
      idx = opt.current.canStart();
      if (idx < 0) return;
      on = true;
      lock = 0;
      sx = lx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
      lt = performance.now();
      v = 0;
    };

    const move = (e: TouchEvent) => {
      if (!on) return;
      const x = e.touches[0].clientX;
      const dx = x - sx;
      const dy = e.touches[0].clientY - sy;
      if (lock === 0) {
        if (Math.abs(dx) < LOCK && Math.abs(dy) < LOCK) {
          if (Math.abs(dx) > Math.abs(dy) && e.cancelable) e.preventDefault();
          return;
        }
        if (Math.abs(dx) <= Math.abs(dy) * 1.1) {
          lock = -1;
          on = false;
          return;
        }
        lock = 1;
        base = dx;
        near = idx;
        const st = opt.current.stage.current;
        w = (st ? st.offsetWidth : window.innerWidth) + PAGE_GAP;
        if (st) st.classList.add('swiping');
        const i = ind();
        if (i) i.style.transition = 'none';
        // Pastikan tetangga terpasang (preload); top disinkron di AppShell
        opt.current.peek(idx > 0 ? idx - 1 : -1, idx < TABS.length - 1 ? idx + 1 : -1);
        opt.current.onNear?.(idx);
      }
      if (e.cancelable) e.preventDefault();
      let d = dx - base;
      // ujung: tidak ada tetangga -> efek karet
      if ((d > 0 && idx === 0) || (d < 0 && idx === TABS.length - 1)) d = Math.sign(d) * Math.min(w * 0.25, Math.abs(d) * 0.3);
      off = Math.max(-w, Math.min(w, d));
      const dt = performance.now() - lt;
      if (dt > 0) v = v * 0.4 + ((x - lx) / dt) * 0.6;
      lx = x;
      lt = performance.now();
      if (!raf) raf = requestAnimationFrame(paint);
    };

    const end = () => {
      if (!on) return;
      on = false;
      if (lock !== 1) return;
      if (raf) cancelAnimationFrame(raf);
      paint();
      const proj = off + Math.max(-2, Math.min(2, v)) * 160;
      let to = idx;
      const flick = Math.abs(v) > 0.4 && Math.abs(off) > 24 && Math.sign(v) === Math.sign(off);
      if ((proj < -w / 2 || (flick && off < 0)) && idx < TABS.length - 1) to = idx + 1;
      else if ((proj > w / 2 || (flick && off > 0)) && idx > 0) to = idx - 1;
      const target = (idx - to) * w;
      const st = opt.current.stage.current;
      const i = ind();
      const ms = Math.round(SNAP_MS * Math.max(0.55, Math.min(1, Math.abs(target - off) / w + 0.35)));
      const ease = ms + 'ms var(--ease)';
      settling = true;
      if (st) {
        const p = panels(st);
        setTx(p.active, target, 'transform ' + ease);
        setTx(p.left, target - w, 'transform ' + ease);
        setTx(p.right, target + w, 'transform ' + ease);
      }
      if (i) {
        i.style.transition = 'transform ' + ease;
        i.style.transform = 'translateX(' + to * 100 + '%)';
      }
      mark(to);
      window.setTimeout(() => {
        settling = false;
        if (i) i.style.transition = '';
        if (to !== idx) {
          // commit: AppShell promote peek; transform dibersihkan di resetStage
          opt.current.commit(to);
          return;
        }
        clearPanelTx(st);
        opt.current.cancel();
        opt.current.onNear?.(-1);
      }, ms + 20);
    };

    main.addEventListener('touchstart', start, { passive: true });
    main.addEventListener('touchmove', move, { passive: false });
    main.addEventListener('touchend', end);
    main.addEventListener('touchcancel', end);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      main.removeEventListener('touchstart', start);
      main.removeEventListener('touchmove', move);
      main.removeEventListener('touchend', end);
      main.removeEventListener('touchcancel', end);
    };
  }, []);
}

/** Reset transform panel setelah pindah tab lewat geser (dipanggil di layout effect, sebelum paint). */
export function resetStage(st: HTMLElement | null): void {
  if (!st) return;
  st.classList.remove('swiping');
  st.style.transition = '';
  st.style.transform = '';
  st.style.willChange = '';
  st.querySelectorAll<HTMLElement>(':scope > .pslot').forEach((el) => {
    el.style.transition = '';
    el.style.transform = '';
    el.style.willChange = '';
  });
}
