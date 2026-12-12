// Helper tanggal lokal, persis mockup. Semua tanggal = tanggal lokal perangkat.
import type { DayKey } from './types';

export const pad = (n: number): string => String(n).padStart(2, '0');

/** Date → 'YYYY-MM-DD' (lokal). */
export const tk = (d: Date): DayKey => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());

/** Tambah n hari (kalender lokal, aman DST). */
export const addD = (d: Date, n: number): Date => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

/** Tengah malam lokal dari d. */
export const mid = (d: Date): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** Hari ini (tengah malam lokal). Setara T() di mockup; `now` bisa diisi untuk tes. */
export const today = (now: Date = new Date()): Date => mid(now);

/** Alias nama mockup. */
export const T = today;

/** 'YYYY-MM-DD' → Date tengah malam lokal. */
export const parseK = (k: DayKey): Date => {
  const p = k.split('-').map(Number);
  return new Date(p[0], p[1] - 1, p[2]);
};

/** "Dec 12" */
export const fmtMD = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
/** "Saturday, December 12" */
export const fmtLong = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
/** "Sat, Dec 12" */
export const fmtRow = new Intl.DateTimeFormat('en-US', { weekday: 'short', day: 'numeric', month: 'short' });
/** "Sat" */
export const fmtWd = new Intl.DateTimeFormat('en-US', { weekday: 'short' });
/** "Dec 2026" */
export const fmtSince = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric' });
/** "December 2026" (label periode bulan di Analyze; sama dengan toLocaleString mockup). */
export const fmtMonthYear = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' });

/** 0 = Senin … 6 = Minggu. */
export const dowMon = (d: Date): number => (d.getDay() + 6) % 7;
