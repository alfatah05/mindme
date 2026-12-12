import { P } from './iconPaths';

export interface IconProps {
  /** Kunci di objek P (iconPaths.ts). */
  name: string;
  /** Lebar dan tinggi px. Default 16 (sama dengan ic() di mockup). */
  size?: number;
  /** stroke-width. Default 2. */
  strokeWidth?: number;
}

/** Padanan React dari ic(n,s,sw) di mockup: atribut dan urutan sama persis. */
export function Icon({ name, size, strokeWidth }: IconProps) {
  const s = size || 16;
  return (
    <svg
      className="ic"
      width={s}
      height={s}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth || 2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: P[name] ?? '' }}
    />
  );
}

export default Icon;
