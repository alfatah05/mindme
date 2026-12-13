// Transisi antar halaman (tambahan di luar mockup, permintaan UI): arah geser dan apakah animasi boleh jalan.
import { isSub, routeInfo, TABS, type RouteInfo } from './routes';

/** Durasi geser halaman (ms). Header lebih pendek supaya tidak terasa lag. */
export const SLIDE_MS = 550;
export const HEADER_MS = 320;

/** Animasi hanya di browser nyata dan bila pengguna tidak meminta reduced motion. */
export function canAnimate(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Fungsi easing cubic-bezier(x1,y1,x2,y2) seperti CSS (Newton + bisection). */
function cubicBezier(x1: number, y1: number, x2: number, y2: number): (x: number) => number {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sx = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sy = (t: number) => ((ay * t + by) * t + cy) * t;
  const dx = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) {
      const e = sx(t) - x;
      if (Math.abs(e) < 1e-5) return sy(t);
      const d = dx(t);
      if (Math.abs(d) < 1e-6) break;
      t -= e / d;
    }
    let lo = 0;
    let hi = 1;
    t = x;
    for (let i = 0; i < 24; i++) {
      const e = sx(t) - x;
      if (Math.abs(e) < 1e-5) break;
      if (e > 0) hi = t;
      else lo = t;
      t = (lo + hi) / 2;
    }
    return sy(t);
  };
}

/** Kurva yang sama dengan var(--ease) di mockup.css: cubic-bezier(.32,.72,0,1). */
export const easeStd = cubicBezier(0.32, 0.72, 0, 1);

/**
 * Gulir elemen ke atas (scrollTop → 0) dengan kurva var(--ease) selama `ms`, selaras dengan transisi CSS lain.
 * Dibatalkan otomatis bila pengguna menyentuh/menggulir sendiri. Mengembalikan fungsi pembatal.
 */
export function scrollToTopAnimated(el: HTMLElement, ms: number): () => void {
  const from = el.scrollTop;
  if (from <= 0) return () => {};
  let raf = 0;
  let t0: number | null = null;
  const stop = () => {
    cancelAnimationFrame(raf);
    el.removeEventListener('wheel', stop);
    el.removeEventListener('touchstart', stop);
    el.removeEventListener('pointerdown', stop);
  };
  el.addEventListener('wheel', stop, { passive: true });
  el.addEventListener('touchstart', stop, { passive: true });
  el.addEventListener('pointerdown', stop, { passive: true });
  const step = (ts: number) => {
    if (t0 === null) t0 = ts;
    const q = Math.min(1, (ts - t0) / ms);
    el.scrollTop = from * (1 - easeStd(q));
    if (q < 1) raf = requestAnimationFrame(step);
    else stop();
  };
  raf = requestAnimationFrame(step);
  return stop;
}

/** Indeks tab utama (0..3) bila halaman adalah akar salah satu dari 4 tab utama; selain itu -1. */
export function mainIndex(info: RouteInfo): number {
  if (info.tab === 'notes' && info.folderId) return -1;
  return TABS.findIndex((t) => t[0] === info.tab);
}

/** Geser halaman hanya antar dua akar tab utama yang berbeda. +1 = ke kanan (halaman baru masuk dari kanan). */
export function slideDir(fromPath: string, toPath: string): 0 | 1 | -1 {
  const a = mainIndex(routeInfo(fromPath));
  const b = mainIndex(routeInfo(toPath));
  if (a < 0 || b < 0 || a === b) return 0;
  return b > a ? 1 : -1;
}

/** Kedalaman navigasi: tab utama 0, More/Profile/folder 1, sub dari itu 2. */
function depth(info: RouteInfo): number {
  if (info.tab === 'notes') return info.folderId ? 1 : 0;
  if (!isSub(info.tab)) return 0;
  return info.tab === 'more' || info.tab === 'profile' ? 1 : 2;
}

/** Arah animasi judul/pill header: +1 maju (masuk dari kanan), -1 mundur. */
export function headerDir(fromPath: string, toPath: string): 1 | -1 {
  const s = slideDir(fromPath, toPath);
  if (s) return s;
  const a = routeInfo(fromPath);
  const b = routeInfo(toPath);
  return depth(b) < depth(a) ? -1 : 1;
}
