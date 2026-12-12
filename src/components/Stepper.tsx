// .step mockup: label kiri, tombol Less/More (ikon left/right 18/2.4) dan output. Nilai dijepit min..max.
import { Icon } from './Icon';

export interface StepperProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}

export function Stepper({ label, value, min, max, onChange }: StepperProps) {
  const step = (d: number) => onChange(Math.max(min, Math.min(max, value + d)));
  return (
    <div className="step">
      <span>{label}</span>
      <div>
        <button data-st="-1" aria-label="Less" onClick={() => step(-1)}>
          <Icon name="left" size={18} strokeWidth={2.4} />
        </button>
        <output>{value}</output>
        <button data-st="1" aria-label="More" onClick={() => step(1)}>
          <Icon name="right" size={18} strokeWidth={2.4} />
        </button>
      </div>
    </div>
  );
}
