// Grid sel generik: <div class=...> berisi <i> per sel (kartu .heat, detail .dheat, recap, profile, mood recap).
import type { CSSProperties } from 'react';

export interface HeatCell {
  cls: string;
  style?: CSSProperties;
  /** atribut data-* (mis. { 'data-d': '2026-12-12' }) */
  data?: Record<string, string>;
}

export interface HeatmapProps {
  className: string;
  cells: HeatCell[];
  style?: CSSProperties;
}

export function Heatmap({ className, cells, style }: HeatmapProps) {
  return (
    <div className={className} style={style}>
      {cells.map((c, i) => (
        <i key={i} className={c.cls} style={c.style} {...c.data}></i>
      ))}
    </div>
  );
}
