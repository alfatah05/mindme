/**
 * Defs global yang di mockup ada di awal <body>: gradient #fg untuk api streak level 3 (.lv3 .o{fill:url(#fg)}).
 * Dirender sekali di root aplikasi.
 */
export function SvgDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        <linearGradient id="fg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FF4D1F" />
          <stop offset="1" stopColor="#FFB000" />
        </linearGradient>
      </defs>
    </svg>
  );
}
