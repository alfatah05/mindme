// Analyze (spec §5.6), persis periodFor/points/sumRange/avgRange/xLabel/lerpC/valColor/chartSVG mockup.
import type { AnalyzeRange, Habit } from './types';
import { addD, fmtMD, fmtMonthYear, mid } from './dates';
import { MONTHS } from './constants';
import { cnt, eachDay, isDone, ratioDay } from './metrics';

export interface Period {
  /** Awal periode (tengah malam lokal). */
  s: Date;
  /** Akhir periode (tengah malam lokal, inklusif). */
  e: Date;
  /** Jumlah titik grafik: 7, jumlah hari bulan, atau 12. */
  n: number;
  /** Label chip, mis. "DEC 7-13", "NOV 30-DEC 6", "DECEMBER 2026", "2026". */
  label: string;
}

/** Periode untuk rentang r dan offset o (0 = berjalan). Week = Senin–Minggu. */
export function periodFor(r: AnalyzeRange, o: number, today: Date): Period {
  const t = mid(today);
  if (r === 'week') {
    const dow = (t.getDay() + 6) % 7;
    const s = addD(t, -dow - 7 * o);
    const e = addD(s, 6);
    return {
      s,
      e,
      n: 7,
      label: fmtMD.format(s).toUpperCase() + '-' + (s.getMonth() === e.getMonth() ? e.getDate() : fmtMD.format(e).toUpperCase()),
    };
  }
  if (r === 'month') {
    const s2 = new Date(t.getFullYear(), t.getMonth() - o, 1);
    const e2 = new Date(s2.getFullYear(), s2.getMonth() + 1, 0);
    return { s: s2, e: e2, n: e2.getDate(), label: fmtMonthYear.format(s2).toUpperCase() };
  }
  const y = t.getFullYear() - o;
  return { s: new Date(y, 0, 1), e: new Date(y, 11, 31), n: 12, label: String(y) };
}

/** Jumlah semua count semua habit pada hari yang sudah lewat/hari ini dalam periode. */
export function sumRange(habits: Habit[], p: Pick<Period, 's' | 'e'>, today: Date): number {
  let n = 0;
  eachDay(p.s, p.e, today, (d) => {
    habits.forEach((h) => {
      n += cnt(h, d);
    });
  });
  return n;
}

/** Rata-rata ratioDay pada hari yang dihitung (0..1). */
export function avgRange(habits: Habit[], p: Pick<Period, 's' | 'e'>, today: Date): number {
  let n = 0;
  let c = 0;
  eachDay(p.s, p.e, today, (d) => {
    n += ratioDay(habits, d);
    c++;
  });
  return c ? n / c : 0;
}

/** Titik grafik (0..100) atau null untuk hari/bulan depan. Year = rata-rata per bulan. */
export function points(habits: Habit[], p: Period, r: AnalyzeRange, today: Date): (number | null)[] {
  const out: (number | null)[] = [];
  const t = mid(today);
  if (r === 'year') {
    for (let m = 0; m < 12; m++) {
      const s = new Date(p.s.getFullYear(), m, 1);
      const e = new Date(p.s.getFullYear(), m + 1, 0);
      if (s > t) {
        out.push(null);
        continue;
      }
      out.push(avgRange(habits, { s, e }, today) * 100);
    }
  } else {
    for (let i = 0; i < p.n; i++) {
      const d = addD(p.s, i);
      out.push(d > t ? null : ratioDay(habits, d) * 100);
    }
  }
  return out;
}

/** Interpolasi dua warna hex → 'rgb(r,g,b)'. */
export function lerpC(a: string, b: string, t: number): string {
  const pa = [1, 3, 5].map((i) => parseInt(a.substr(i, 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.substr(i, 2), 16));
  return 'rgb(' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',') + ')';
}

/** Warna titik untuk nilai 0..100 (biru → hijau → kuning). */
export function valColor(v: number): string {
  const t = Math.max(0, Math.min(1, v / 100));
  return t < 0.5 ? lerpC('#5FA8C8', '#B6E04A', t * 2) : lerpC('#B6E04A', '#FFC61A', (t - 0.5) * 2);
}

/** Label sumbu X untuk titik i ('' = tanpa label). */
export function xLabel(i: number, p: Period, r: AnalyzeRange): string {
  if (r === 'year') return MONTHS[i];
  if (r === 'week') return fmtMD.format(addD(p.s, i));
  return (i % 5 === 0 || i === p.n - 1) && !(i === p.n - 1 && i % 5 > 0 && i % 5 < 3) ? String(i + 1) : '';
}

/** Teks penilaian di tile Average rate (avg dalam persen). */
export const rateNote = (avg: number): string => (avg >= 75 ? 'Strong' : avg >= 50 ? 'Steady' : 'Room to grow');

/** Baris "By habit": persen hari selesai dari hari yang dihitung. */
export function byHabit(habits: Habit[], p: Pick<Period, 's' | 'e'>, today: Date): { habit: Habit; pc: number }[] {
  return habits.map((h) => {
    let dn = 0;
    let dd = 0;
    eachDay(p.s, p.e, today, (d) => {
      dd++;
      if (isDone(h, d)) dn++;
    });
    return { habit: h, pc: dd ? Math.round((dn / dd) * 100) : 0 };
  });
}

/* ---------- geometri grafik (chartSVG tanpa JSX) ---------- */

export const CHART = { W: 360, H: 250, L: 34, R: 14, Tp: 14, B: 30 } as const;

export interface ChartGridLine { v: number; y: number }
export interface ChartXLabel { i: number; x: number; text: string }
export interface ChartDot {
  /** indeks titik di periode */
  i: number;
  x: number;
  y: number;
  v: number;
  r: number;
  strokeWidth: number;
  stroke: string;
  sel: boolean;
}

export interface ChartGeometry {
  W: number;
  H: number;
  L: number;
  R: number;
  Tp: number;
  B: number;
  iw: number;
  ih: number;
  /** Garis grid horizontal 0/25/50/75/100 (y sama untuk line dan text; text di y+3.5, x L-8). */
  grid: ChartGridLine[];
  /** Garis vertikal per hari (hanya week). */
  vlines: number[];
  xLabels: ChartXLabel[];
  /** font-size label X: 9.5 untuk year, 10 lainnya. */
  xFont: number;
  /** atribut d path kurva; '' bila < 2 titik. */
  d: string;
  dots: ChartDot[];
}

/** Hitung seluruh angka chartSVG. sel = indeks titik terpilih (ui.sel) atau null. */
export function chartGeometry(pts: (number | null)[], p: Period, r: AnalyzeRange, sel: number | null): ChartGeometry {
  const { W, H, L, R, Tp, B } = CHART;
  const iw = W - L - R;
  const ih = H - Tp - B;
  const n = p.n;
  const X = (i: number) => L + (n === 1 ? iw / 2 : (iw * i) / (n - 1));
  const Y = (v: number) => Tp + ih * (1 - v / 100);

  const grid = [0, 25, 50, 75, 100].map((v) => ({ v, y: Y(v) }));
  const xLabels: ChartXLabel[] = [];
  for (let i = 0; i < n; i++) {
    const lb = xLabel(i, p, r);
    if (lb) xLabels.push({ i, x: X(i), text: lb });
  }
  const vlines: number[] = [];
  if (r === 'week') for (let j = 0; j < n; j++) vlines.push(X(j));

  const xy: [number, number, number, number][] = [];
  pts.forEach((v, i) => {
    if (v !== null) xy.push([X(i), Y(v), v, i]);
  });

  let d = '';
  if (xy.length > 1) {
    d = 'M' + xy[0][0] + ' ' + xy[0][1];
    for (let k = 0; k < xy.length - 1; k++) {
      const p0 = xy[k - 1] || xy[k];
      const p1 = xy[k];
      const p2 = xy[k + 1];
      const p3 = xy[k + 2] || p2;
      const tn = 0.18;
      const c1x = p1[0] + (p2[0] - p0[0]) * tn;
      let c1y = p1[1] + (p2[1] - p0[1]) * tn;
      const c2x = p2[0] - (p3[0] - p1[0]) * tn;
      let c2y = p2[1] - (p3[1] - p1[1]) * tn;
      c1y = Math.max(Tp, Math.min(Tp + ih, c1y));
      c2y = Math.max(Tp, Math.min(Tp + ih, c2y));
      d += ' C' + c1x + ' ' + c1y + ' ' + c2x + ' ' + c2y + ' ' + p2[0] + ' ' + p2[1];
    }
  }

  const dots: ChartDot[] = xy.map((q) => {
    const s = sel === q[3];
    return {
      i: q[3],
      x: q[0],
      y: q[1],
      v: q[2],
      r: s ? 7 : n > 14 ? 3.2 : 5.5,
      strokeWidth: s ? 4 : n > 14 ? 2 : 3,
      stroke: valColor(q[2]),
      sel: s,
    };
  });

  return { W, H, L, R, Tp, B, iw, ih, grid, vlines, xLabels, xFont: r === 'year' ? 9.5 : 10, d, dots };
}
