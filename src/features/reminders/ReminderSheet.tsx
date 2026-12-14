// remSheet() mockup: New/Edit reminder · segmented Event|Routine · Title (maks 40) ·
// Event: When (Date, Time) · Routine: Repeat Daily|Weekly|Monthly, hari (.dsel) / Day of month, "Remind me at" ·
// Routine: switch Active (on/off disimpan bersama "Save reminder") ·
// Color · "Save reminder" (nonaktif bila judul kosong; Enter di judul = Save) · mode ubah: Delete dua ketukan.
import { SheetHeader } from '../../components/SheetHeader';
import { Segmented } from '../../components/Segmented';
import { ColorDots } from '../../components/ColorDots';
import { ConfirmButton } from '../../components/ConfirmButton';
import { Icon } from '../../components/Icon';
import { Switch } from '../../components/Switch';
import { DL, DN } from '../../domain/constants';
import type { ReminderFreq } from '../../domain/types';
import type { ReminderDraft } from '../../store/uiStore';

export interface ReminderSheetProps {
  draft: ReminderDraft;
  /** patch draft; bentuk fungsi dihitung dari draft terbaru (klik beruntun) */
  onChange: (p: Partial<ReminderDraft> | ((d: ReminderDraft) => Partial<ReminderDraft>)) => void;
  onSubmit: () => void;
  onDelete: () => void;
}

const KINDS: ['event' | 'routine', string][] = [
  ['event', 'Event'],
  ['routine', 'Routine'],
];
const FREQS: [ReminderFreq, string][] = [
  ['daily', 'Daily'],
  ['weekly', 'Weekly'],
  ['monthly', 'Monthly'],
];

/** data-rd mockup: hari ditambah di akhir atau dibuang (diurutkan saat simpan). */
export function toggleDay(days: number[], i: number): number[] {
  const ix = days.indexOf(i);
  return ix < 0 ? [...days, i] : days.filter((_, k) => k !== ix);
}

export function ReminderSheet({ draft: d, onChange, onSubmit, onDelete }: ReminderSheetProps) {
  const ev = d.kind === 'event';
  const ok = !!d.title.trim();
  const time = (
    <input type="time" id="r-time" value={d.time} onChange={(e) => onChange({ time: e.target.value })} />
  );
  return (
    <>
      <SheetHeader title={d.id ? 'Edit reminder' : 'New reminder'} />
      <Segmented options={KINDS} value={d.kind} dataAttr="data-rk" onChange={(kind) => onChange({ kind })} />
      <input
        className="field"
        id="r-label"
        style={{ marginTop: 14 }}
        maxLength={40}
        placeholder={ev ? 'e.g. Team meeting' : 'e.g. Drink water'}
        value={d.title}
        autoComplete="off"
        onChange={(e) => onChange({ title: e.target.value })}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && e.currentTarget.value.trim()) onSubmit();
        }}
      />
      {ev ? (
        <>
          <div className="lbl">When</div>
          <div className="step">
            <span>Date</span>
            <input type="date" id="r-date" value={d.date} onChange={(e) => onChange({ date: e.target.value })} />
          </div>
          <div className="step" style={{ marginTop: 8 }}>
            <span>Time</span>
            {time}
          </div>
        </>
      ) : (
        <>
          <div className="lbl">Repeat</div>
          <Segmented options={FREQS} value={d.freq} dataAttr="data-rf" onChange={(freq) => onChange({ freq })} />
          {d.freq === 'weekly' ? (
            <div className="dsel" style={{ marginTop: 14, ['--c' as string]: d.color }}>
              {DL.map((l, i) => (
                <button key={i} className={d.days.indexOf(i) >= 0 ? 'sel' : undefined} data-rd={String(i)} aria-label={DN[i]} onClick={() => onChange((c) => ({ days: toggleDay(c.days, i) }))}>
                  {l}
                </button>
              ))}
            </div>
          ) : null}
          {d.freq === 'monthly' ? (
            <div className="step" style={{ marginTop: 14 }}>
              <span>Day of month</span>
              <div>
                <button data-dm="-1" aria-label="Earlier" onClick={() => onChange((c) => ({ dom: Math.max(1, Math.min(31, c.dom - 1)) }))}>
                  <Icon name="left" size={18} strokeWidth={2.4} />
                </button>
                <output>{d.dom}</output>
                <button data-dm="1" aria-label="Later" onClick={() => onChange((c) => ({ dom: Math.max(1, Math.min(31, c.dom + 1)) }))}>
                  <Icon name="right" size={18} strokeWidth={2.4} />
                </button>
              </div>
            </div>
          ) : null}
          <div className="step" style={{ marginTop: 8 }}>
            <span>Remind me at</span>
            {time}
          </div>
          <button type="button" className="step" id="r-on" role="switch" aria-checked={d.on} style={{ marginTop: 8, width: '100%', paddingRight: 16 }} onClick={() => onChange((c) => ({ on: !c.on }))}>
            <span>Active</span>
            <Switch on={d.on} />
          </button>
        </>
      )}
      <div className="lbl">Color</div>
      <ColorDots value={d.color} onChange={(color) => onChange({ color })} />
      <button className="cta" id="r-save" disabled={!ok} onClick={() => ok && onSubmit()}>
        Save reminder
      </button>
      {d.id ? (
        <ConfirmButton className="cta danger" data-rdel="" style={{ marginTop: 10, height: 50 }} confirmKey="rdel" onConfirm={onDelete}>
          {(armed) => (armed ? 'Tap again to delete' : 'Delete reminder')}
        </ConfirmButton>
      ) : null}
    </>
  );
}
