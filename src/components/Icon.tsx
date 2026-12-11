import { P, type IconName } from './iconPaths';

type Props = {
  /** Nama ikon di objek P. */
  n: IconName;
  /** Ukuran (px). Default 16, sama dengan ic(n,s,sw) di mockup. */
  s?: number;
  /** stroke-width. Default 2. */
  sw?: number;
};

/**
 * Padanan fungsi ic(n,s,sw) di mockup:
 * <svg class="ic" width=s height=s viewBox="0 0 24 24" fill="none" stroke="currentColor"
 *      stroke-width=sw stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">P[n]</svg>
 */
export function Icon({ n, s, sw }: Props) {
  const size = s || 16;
  return (
    <svg
      className="ic"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={sw || 2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: P[n] }}
    />
  );
}

/** String HTML persis seperti ic() mockup, untuk tempat yang butuh markup mentah. */
export function ic(n: IconName, s?: number, sw?: number): string {
  s = s || 16;
  return (
    '<svg class="ic" width="' + s + '" height="' + s +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (sw || 2) +
    '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + P[n] + '</svg>'
  );
}
