// Transisi antar halaman (tambahan di luar mockup, permintaan UI): arah geser dan apakah animasi boleh jalan.
import { isSub, routeInfo, TABS, type RouteInfo } from './routes';

/** Durasi geser halaman dan header (ms); sama dengan CSS di styles/motion.css (.55s var(--ease)). */
export const SLIDE_MS = 550;
export const HEADER_MS = 450;

/** Animasi hanya di browser nyata dan bila pengguna tidak meminta reduced motion. */
export function canAnimate(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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
