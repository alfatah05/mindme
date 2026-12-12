// chartSVG(p,r,anim) mockup dalam JSX. Semua angka dari chartGeometry (src/domain/analyze.ts).
// Animasi draw: class "draw" hanya saat anim=true (halaman/rentang/periode dibuka). Ketuk titik → anim=false,
// path yang sama tetap terpasang tanpa class draw sehingga garis tidak digambar ulang (sama dengan mockup).
import { memo } from 'react';
import type { AnalyzeRange } from '../../domain/types';
import { chartGeometry, type Period } from '../../domain/analyze';

export interface CompletionChartProps {
  pts: (number | null)[];
  p: Period;
  r: AnalyzeRange;
  /** indeks titik terpilih (ui.sel) */
  sel: number | null;
  /** true = path diberi class "draw" */
  anim: boolean;
  onPick: (i: number) => void;
}

export const CompletionChart = memo(function CompletionChart({
  pts,
  p,
  r,
  sel,
  anim,
  onPick,
}: CompletionChartProps) {
  const g = chartGeometry(pts, p, r, sel);
  const { W, H, L, R, Tp, ih } = g;
  return (
    <svg viewBox={'0 0 ' + W + ' ' + H} role="img" aria-label="Completion rate over time">
      <defs>
        <linearGradient id="lg" gradientUnits="userSpaceOnUse" x1="0" y1={Tp} x2="0" y2={Tp + ih}>
          <stop offset="0" stopColor="#FFC61A" />
          <stop offset=".45" stopColor="#B6E04A" />
          <stop offset="1" stopColor="#5FA8C8" />
        </linearGradient>
      </defs>
      {g.grid.map((l) => [
        <line key={'gl' + l.v} x1={L} x2={W - R} y1={l.y} y2={l.y} stroke="rgba(255,255,255,.07)" />,
        <text
          key={'gt' + l.v}
          x={L - 8}
          y={l.y + 3.5}
          textAnchor="end"
          fontSize="10"
          fill="rgba(235,235,245,.4)"
        >
          {l.v}
        </text>,
      ])}
      {g.vlines.map((x, j) => (
        <line key={'vl' + j} x1={x} x2={x} y1={Tp} y2={Tp + ih} stroke="rgba(255,255,255,.05)" />
      ))}
      {g.xLabels.map((l) => (
        <text
          key={'xl' + l.i}
          x={l.x}
          y={H - 8}
          textAnchor="middle"
          fontSize={g.xFont}
          fill="rgba(235,235,245,.4)"
        >
          {l.text}
        </text>
      ))}
      {g.d && (
        <path
          d={g.d}
          pathLength={1}
          className={'line' + (anim ? ' draw' : '')}
          fill="none"
          stroke="url(#lg)"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      )}
      {g.dots.map((q) => [
        <circle
          key={'d' + q.i}
          cx={q.x}
          cy={q.y}
          r={q.r}
          fill="#fff"
          stroke={q.stroke}
          strokeWidth={q.strokeWidth}
        />,
        <circle
          key={'h' + q.i}
          className="hit"
          data-i={q.i}
          cx={q.x}
          cy={q.y}
          r="14"
          fill="transparent"
          style={{ cursor: 'pointer' }}
          onClick={() => onPick(q.i)}
        />,
      ])}
    </svg>
  );
});
