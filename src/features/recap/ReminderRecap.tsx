// Recap reminder: seberapa sering kegiatan dijalankan tepat waktu (Done dalam jendela 1 jam setelah waktunya).
// Tile On-time rate (ring) · Done · Missed · Best streak, lalu "By type" (Routines / Events). Angka dari reminderRecapYear.
import { Icon } from '../../components/Icon';
import { Ring } from '../../components/Ring';
import { reminderRecapYear, type ReminderRecapKind } from '../../domain/recap';
import type { Reminder } from '../../domain/types';

export interface ReminderRecapProps {
  rem: Reminder[];
  year: number;
  now: Date;
}

const TYPES: { name: string; icon: string; color: string; key: 'routines' | 'events' }[] = [
  { name: 'Routines', icon: 'bell', color: '#5FA8C8', key: 'routines' },
  { name: 'Events', icon: 'cal', color: '#FFC61A', key: 'events' },
];

export function ReminderRecap({ rem, year, now }: ReminderRecapProps) {
  const R = reminderRecapYear(rem, year, now);
  const n = R.done + R.missed;
  return (
    <>
      <h2>Reminders</h2>
      <div className="tiles">
        <div className="tile">
          <div className="lb">
            <Icon name="bell" size={16} /> On-time rate
          </div>
          <Ring pct={R.pct} />
          <div className="note">{n ? 'of activities done on time' : 'No results yet'}</div>
        </div>
        <div className="tile">
          <div className="lb">
            <Icon name="check" size={16} /> Done on time
          </div>
          <div className="big">{R.done}</div>
          <div className="note">of {n} reminders</div>
        </div>
        <div className="tile">
          <div className="lb">
            <Icon name="close" size={16} /> Missed
          </div>
          <div className="big">{R.missed}</div>
          <div className="note">not done within 1 hour</div>
        </div>
        <div className="tile">
          <div className="lb">
            <Icon name="flame" size={16} /> Best streak
          </div>
          <div className="big">{R.best}</div>
          <div className="note">on time in a row</div>
        </div>
      </div>
      <h2>By type</h2>
      <div>
        {TYPES.map((t) => {
          const k: ReminderRecapKind = R[t.key];
          const tot = k.done + k.missed;
          return (
            <div key={t.key} className="row" style={{ ['--c' as string]: t.color }}>
              <span className="ico">
                <Icon name={t.icon} size={19} strokeWidth={2} />
              </span>
              <span className="nm">{t.name}</span>
              <div className="bar g">
                <i style={{ width: (tot ? (k.done / tot) * 100 : 0) + '%' }}></i>
              </div>
              <span className="pc" style={{ width: 'auto', minWidth: 42 }}>
                {k.done}/{tot}
              </span>
            </div>
          );
        })}
      </div>
    </>
  );
}
