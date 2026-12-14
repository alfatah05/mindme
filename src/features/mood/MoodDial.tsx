// Dial busur viewMood()/paintMood() mockup: svg.dial[role=slider] berisi garis dialTicks(x) + penanda tengah.
// Interaksi persis mockup: pointerdown (setPointerCapture, hentikan glide), geser 90 px per level,
// lepas → glide ke level terdekat dengan momentum (kecepatan × 0,8; diabaikan bila jeda > 80 ms),
// glide 380 ms ease-out cubic; prefers-reduced-motion → langsung. Panah kiri/bawah −1, kanan/atas +1.
// stop() memaksa snap ke bilangan bulat supaya tombol Continue bisa diklik di tengah animasi.
import { forwardRef, useEffect, useImperativeHandle, useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { dialTicks, mix } from '../../domain/mood';
import { MN } from '../../domain/constants';

export interface MoodDialHandle {
  paint: (x: number) => void;
  /** glide(to) mockup (dijepit 1..5) */
  glide: (to: number) => void;
  /** Hentikan glide dan snap ke level terdekat (untuk Continue). */
  stop: () => void;
}

export interface MoodDialProps {
  getX: () => number;
  /** setMx mockup: jepit 1..5, haptic bila level berubah, paint */
  setX: (x: number) => void;
}

/** Isi svg dial (string sama persis dengan paintMood). */
export function dialHTML(x: number): string {
  const c = mix(x);
  let out = '';
  for (const t of dialTicks(x))
    out += '<line x1="' + t.x1 + '" y1="' + t.y1 + '" x2="' + t.x2 + '" y2="' + t.y2 + '" stroke="' + t.stroke + '" stroke-width="' + t.strokeWidth + '" stroke-linecap="round" opacity="' + t.opacity + '"/>';
  return out + '<rect x="177" y="2" width="6" height="14" rx="3" fill="' + c + '"/>';
}

export function paintDial(d: SVGSVGElement, x: number): void {
  const v = Math.round(x);
  d.innerHTML = dialHTML(x);
  d.setAttribute('aria-valuenow', String(v));
  d.setAttribute('aria-valuetext', MN[v - 1]);
}

const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion:reduce)').matches;

export const MoodDial = forwardRef<MoodDialHandle, MoodDialProps>(function MoodDial({ getX, setX }, ref) {
  const svg = useRef<SVGSVGElement>(null);
  const raf = useRef(0);
  const drag = useRef<{ x: number; v: number; lx: number; lt: number; s: number } | null>(null);
  const fns = useRef({ getX, setX });
  fns.current = { getX, setX };

  const cancelGlide = () => {
    cancelAnimationFrame(raf.current);
    raf.current = 0;
  };

  /** Dipakai Continue: hentikan animasi + snap ke mood terdekat. */
  const stop = () => {
    cancelGlide();
    const v = Math.round(fns.current.getX());
    fns.current.setX(v);
  };

  const glide = (to: number) => {
    cancelGlide();
    to = Math.max(1, Math.min(5, to));
    if (reduced()) {
      fns.current.setX(to);
      return;
    }
    const from = fns.current.getX();
    if (Math.abs(from - to) < 0.001) {
      fns.current.setX(to);
      return;
    }
    let t0: number | null = null;
    const step = (ts: number) => {
      if (t0 === null) t0 = ts;
      const q = Math.min(1, (ts - t0) / 380);
      fns.current.setX(from + (to - from) * (1 - Math.pow(1 - q, 3)));
      if (q < 1) raf.current = requestAnimationFrame(step);
      else fns.current.setX(to);
    };
    raf.current = requestAnimationFrame(step);
  };

  useImperativeHandle(ref, () => ({ paint: (x) => svg.current && paintDial(svg.current, x), glide, stop }));
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const down = (e: PointerEvent<SVGSVGElement>) => {
    cancelGlide();
    drag.current = { x: e.clientX, v: fns.current.getX(), lx: e.clientX, lt: e.timeStamp, s: 0 };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* pointer sudah dilepas */
    }
  };
  const move = (e: PointerEvent<SVGSVGElement>) => {
    const g = drag.current;
    if (!g) return;
    const dt = e.timeStamp - g.lt;
    if (dt > 0) g.s = (e.clientX - g.lx) / dt;
    g.lx = e.clientX;
    g.lt = e.timeStamp;
    fns.current.setX(g.v - (e.clientX - g.x) / 90);
  };
  const end = (e: PointerEvent<SVGSVGElement>) => {
    const g = drag.current;
    if (!g) return;
    const s = e.timeStamp - g.lt > 80 ? 0 : g.s;
    drag.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* sudah dilepas */
    }
    glide(Math.round(fns.current.getX() - s * 0.8));
  };
  const key = (e: KeyboardEvent<SVGSVGElement>) => {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
    if (step) {
      e.preventDefault();
      glide(Math.round(fns.current.getX()) + step);
    }
  };

  return (
    <svg
      className="dial"
      viewBox="0 0 360 112"
      role="slider"
      tabIndex={0}
      aria-label="Mood"
      aria-valuemin={1}
      aria-valuemax={5}
      ref={svg}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onKeyDown={key}
      onMouseDown={(e) => e.preventDefault()}
    ></svg>
  );
});
