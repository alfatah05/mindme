// Mood (spec §5.10), persis moodOf/mix/paintMood/moodRecap mockup.
import type { DayKey, MoodMap } from './types';
import { MC, MN } from './constants';
import { addD, mid, tk } from './dates';

/** Nilai mood hari d (0 = tanpa entri). */
export function moodOf(mood: MoodMap, d: Date | DayKey): number {
  const m = mood[typeof d === 'string' ? d : tk(d)];
  return m ? m.v : 0;
}

/** Warna kontinu untuk x di 1..5 → 'rgb(r,g,b)' (interpolasi MC). */
export function mix(x: number): string {
  const i = Math.min(3, Math.floor(x - 1));
  const f = x - 1 - i;
  const h = (c: string, k: number) => parseInt(c.substr(1 + k * 2, 2), 16);
  return 'rgb(' + [0, 1, 2].map((k) => Math.round(h(MC[i], k) * (1 - f) + h(MC[i + 1], k) * f)).join(',') + ')';
}

/** Atribut d mulut wajah untuk x (paintMood). */
export function mouthPath(x: number): string {
  const k = (x - 3) / 2;
  const ey = 65 - 4 * k;
  return 'M36 ' + ey + ' Q50 ' + (65 + 14 * k) + ' 64 ' + ey;
}

export interface DialTick {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  stroke: string;
  strokeWidth: number;
  /** opacity sudah toFixed(3) seperti mockup */
  opacity: string;
}

/** Garis busur dial untuk posisi x (paintMood). Penanda tengah: rect x=177 y=2 w=6 h=14 rx=3 fill=mix(x). */
export function dialTicks(x: number): DialTick[] {
  const c = mix(x);
  const out: DialTick[] = [];
  for (let j = -16; j <= 48; j++) {
    const val = 1 + j / 8;
    const deg = (val - x) * 20;
    if (Math.abs(deg) > 40) continue;
    const big = j % 8 === 0;
    const r = big ? 236 : 248;
    const a = (deg * Math.PI) / 180;
    const sn = Math.sin(a);
    const cs = Math.cos(a);
    const op = Math.max(0, 1 - Math.pow(Math.abs(deg) / 40, 2)) * (val < 0.99 || val > 5.01 ? 0.18 : 1) * (deg > 0.5 ? 0.7 : 1);
    out.push({
      x1: 180 + r * sn,
      y1: 290 - r * cs,
      x2: 180 + 268 * sn,
      y2: 290 - 268 * cs,
      stroke: deg <= 0.5 ? c : '#fff',
      strokeWidth: big ? 3.5 : 2.5,
      opacity: op.toFixed(3),
    });
  }
  return out;
}

export interface MoodRecapCell {
  key: string;
  fut: boolean;
  v: number;
  color: string | null;
}

export interface MoodRecapYear {
  cells: MoodRecapCell[];
  /** Jumlah entri (Days logged). */
  n: number;
  /** Rata-rata nilai (0 bila tanpa entri). */
  avg: number;
  /** Warna rata-rata: MC[round(avg)-1] atau '#8E8E93'. */
  avgColor: string;
  /** Nama mood terdekat atau null. */
  avgName: string | null;
  /** Jumlah per nilai, indeks 0 = Awful. */
  counts: number[];
  /** Baris "By mood" urut Great → Awful. */
  rows: { v: number; name: string; color: string; count: number; pct: number }[];
}

export function moodRecapYear(mood: MoodMap, y: number, today: Date): MoodRecapYear {
  const t = mid(today);
  const s0 = new Date(y, 0, 1);
  const nd = Math.round((new Date(y, 11, 31).getTime() - s0.getTime()) / 864e5) + 1;
  const cells: MoodRecapCell[] = [];
  let n = 0;
  let sum = 0;
  const cn = [0, 0, 0, 0, 0];
  for (let i = 0; i < nd; i++) {
    const d = addD(s0, i);
    const fut = d > t;
    const v = fut ? 0 : moodOf(mood, d);
    if (v) {
      n++;
      sum += v;
      cn[v - 1]++;
    }
    cells.push({ key: tk(d), fut, v, color: v ? MC[v - 1] : null });
  }
  const avg = n ? sum / n : 0;
  const rows = [4, 3, 2, 1, 0].map((x) => ({
    v: x + 1,
    name: MN[x],
    color: MC[x],
    count: cn[x],
    pct: n ? Math.round((cn[x] / n) * 100) : 0,
  }));
  return {
    cells,
    n,
    avg,
    avgColor: n ? MC[Math.round(avg) - 1] : '#8E8E93',
    avgName: n ? MN[Math.round(avg) - 1] : null,
    counts: cn,
    rows,
  };
}
