// .dots mockup: 8 warna COLORS, .dot.sel pada warna aktif, aria-label "Color #hex".
import { COLORS } from '../domain/constants';

export function ColorDots({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  return (
    <div className="dots">
      {COLORS.map((c) => (
        <button key={c} className={'dot' + (value === c ? ' sel' : '')} style={{ ['--c' as string]: c }} data-co={c} aria-label={'Color ' + c} onClick={() => onChange(c)}></button>
      ))}
    </div>
  );
}
