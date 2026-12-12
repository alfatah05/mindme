// Gestur geser antar 4 tab utama (tambahan di luar mockup).
// - Semua panel bertanda data-tab di-transform per frame (cache 4 tab).
// - Indikator tab ikut bergeser proporsional; onNear untuk header saat lewat 50%.
// - Lepas jari: snap dengan kurva var(--ease); ujung kiri/kanan efek karet.
// - Snap bisa diputus: sentuhan baru saat settling langsung commit/cancel lalu gestur baru (spam-swipe).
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
  /** pasang/selaraskan cache tab — dipanggil saat lock horizontal */
  peek: (left: number, right: number) => void;
  /** pindah ke tab i (setelah snap selesai, atau saat diganggu sentuhan baru) */
  commit: (i: number) => void;
  /** geser dibatalkan */
  cancel: () => void;
  /** tab terdekat selama geser (untuk header); -1 saat tidak geser */
  onNear?: (i: number) => void;
}

function tabPanels(stage: HTMLElement): HTMLElement[] {
  return Array.from(stage.querySelectorAll<HTMLElement>(':scope > .pslot[data-tab]'));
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

function paintAll(stage: HTMLElement | null, idx: number, off: number, w: number, transition = '') {
  if (!stage || !w) return;
  tabPanels(stage).forEach((el) => {
    const ti = Number(el.dataset.tab);
    if (Number.isNaN(ti)) return;
    setTx(el, (ti - idx) * w + off, transition);
  });
}

export function useSwipeTabs(o: SwipeTabsOptions): void {
  const opt = useRef(o);
  opt.current = o;

  useEffect(() => {
    const main = opt.current.main.current;
    if (!main) return;
    let on = false;
    let lock = 0;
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
    let settleTo = -1;
    let settleTimer = 0;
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
      paintAll(opt.current.stage.current, idx, off, w);
      const i = ind();
      if (i && w) i.style.transform = 'translateX(' + (idx - off / w) * 100 + '%)';
      mark(Math.round(idx - (w ? off / w : 0)));
    };

    const clearPanelTx = (st: HTMLElement | null) => {
      if (!st) return;
      tabPanels(st).forEach((el) => setTx(el, null));
      st.classList.remove('swiping');
    };

    const finishSettle = (commit: boolean) => {
      if (settleTimer) {
        clearTimeout(settleTimer);
        settleTimer = 0;
      }
      settling = false;
      const st = opt.current.stage.current;
      const i = ind();
      if (i) i.style.transition = '';
      if (commit && settleTo >= 0 && settleTo !== idx) {
        const to = settleTo;
        settleTo = -1;
        opt.current.commit(to);
        return;
      }
      settleTo = -1;
      clearPanelTx(st);
      opt.current.cancel();
      opt.current.onNear?.(-1);
    };

    const start = (e: TouchEvent) => {
      // Spam-swipe: putus snap yang sedang jalan, commit jika sudah menuju tab lain.
      if (settling) {
        const shouldCommit = settleTo >= 0 && settleTo !== idx;
        finishSettle(shouldCommit);
        if (shouldCommit) return;
      }
      on = false;
      if (e.touches.length !== 1) return;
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
        opt.current.peek(idx > 0 ? idx - 1 : -1, idx < TABS.length - 1 ? idx + 1 : -1);
        if (st) st.classList.add('swiping');
        const i = ind();
        if (i) i.style.transition = 'none';
        opt.current.onNear?.(idx);
        off = 0;
        paint();
      }
      if (e.cancelable) e.preventDefault();
      let d = dx - base;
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
      const targetOff = (idx - to) * w;
      const st = opt.current.stage.current;
      const i = ind();
      const ms = Math.round(SNAP_MS * Math.max(0.55, Math.min(1, Math.abs(targetOff - off) / w + 0.35)));
      const ease = ms + 'ms var(--ease)';
      settling = true;
      settleTo = to;
      // Snap: geser strip seolah idx tetap, off menuju targetOff (setara pindah ke `to`).
      paintAll(st, idx, targetOff, w, 'transform ' + ease);
      if (i) {
        i.style.transition = 'transform ' + ease;
        i.style.transform = 'translateX(' + to * 100 + '%)';
      }
      mark(to);
      if (settleTimer) clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => finishSettle(true), ms + 20);
    };

    main.addEventListener('touchstart', start, { passive: true });
    main.addEventListener('touchmove', move, { passive: false });
    main.addEventListener('touchend', end);
    main.addEventListener('touchcancel', end);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      if (settleTimer) clearTimeout(settleTimer);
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
