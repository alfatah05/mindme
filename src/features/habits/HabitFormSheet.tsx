// Isi sheet New/Edit habit (addHTML mockup): nama (maks 28), 12 ikon PICK, 8 warna, stepper 1–6.
// Tombol nonaktif bila nama kosong; Enter di kolom nama = simpan.
import type { CSSProperties, KeyboardEvent } from 'react';
import { PICK } from '../../domain/constants';
import { Icon } from '../../components/Icon';
import { SheetHeader } from '../../components/SheetHeader';
import { ColorDots } from '../../components/ColorDots';
import { Stepper } from '../../components/Stepper';
import type { HabitDraft } from '../../store/uiStore';

export interface HabitFormSheetProps {
  draft: HabitDraft;
  onChange: (p: Partial<HabitDraft>) => void;
  onSubmit: () => void;
}

export function HabitFormSheet({ draft: d, onChange, onSubmit }: HabitFormSheetProps) {
  const ok = !!d.name.trim();
  const key = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && ok) onSubmit();
  };
  return (
    <>
      <SheetHeader title={d.id ? 'Edit habit' : 'New habit'} />
      <input className="field" id="f-name" maxLength={28} placeholder="Name, e.g. Journal 5 min" value={d.name} autoComplete="off" onChange={(e) => onChange({ name: e.target.value })} onKeyDown={key} />
      <div className="lbl">Icon</div>
      <div className="icons" style={{ '--c': d.color } as CSSProperties}>
        {PICK.map((n) => (
          <button key={n} className={'ibtn' + (d.icon === n ? ' sel' : '')} data-ic={n} aria-label={n} onClick={() => onChange({ icon: n })}>
            <Icon name={n} size={22} strokeWidth={2} />
          </button>
        ))}
      </div>
      <div className="lbl">Color</div>
      <ColorDots value={d.color} onChange={(color) => onChange({ color })} />
      <div className="lbl">Times per day</div>
      <Stepper label="Daily target" value={d.target} min={1} max={6} onChange={(target) => onChange({ target })} />
      <button className="cta" id="f-create" disabled={!ok} onClick={() => ok && onSubmit()}>
        {d.id ? 'Save changes' : 'Create habit'}
      </button>
    </>
  );
}
