// viewMore() mockup: grup navigasi (Edit profile; Analyze, Recap), Daily check-in (Switch + jam), Haptic feedback,
// Copy data as JSON, Reset to sample data dan Delete all habits (dua ketukan), footer prototipe.
// Toggle hanya menggeser Switch (kelas .on) tanpa memasang ulang halaman, seperti mockup.
import { useState } from 'react';
import { TopBar } from '../../components/TopBar';
import { Icon } from '../../components/Icon';
import { Switch } from '../../components/Switch';
import { ConfirmButton } from '../../components/ConfirmButton';
import { type TabName } from '../../store/uiStore';
import { toast } from '../../store/toastStore';
import { useNav } from '../../app/routes';
import { useAppData } from '../../hooks/useAppData';
import { copy } from '../../platform/clipboard';
import * as settingsRepo from '../../repo/settingsRepo';
import { deleteAllHabits, exportJSON, resetAllData, resetToSample } from '../../repo/dataRepo';
import type { Settings } from '../../domain/types';
import { usePageIntro } from '../../app/pageIntro';

/** [data-s] mockup: balik nilai boolean setting k. */
export async function toggleSetting(k: 'reminder' | 'haptics'): Promise<void> {
  const st = await settingsRepo.get();
  await settingsRepo.update({ [k]: !st[k] } as Partial<Settings>);
}

/** [data-a=export]: salin JSON semua data, toast "Data copied". */
export async function copyData(): Promise<void> {
  await copy(await exportJSON(), 'Data copied');
}

export function MorePage() {
  const intro = usePageIntro('sub');
  const nav = useNav();
  const data = useAppData();
  const st = data?.set;
  // render() mockup setelah reset/hapus: input jam dipasang ulang dengan nilai terbaru.
  const [seq, setSeq] = useState(0);

  const row = (g: TabName, i: string, col: string, l: string, idx: number) => (
    <button className="set" data-go={g} style={{ ['--i' as string]: idx }} onClick={() => nav.go(g)}>
      <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span className="ico" style={{ ['--c' as string]: col }}>
          <Icon name={i} size={18} strokeWidth={2.1} />
        </span>
        {l}
      </span>
      <span style={{ color: 'var(--faint)' }}>
        <Icon name="right" size={18} strokeWidth={2.4} />
      </span>
    </button>
  );

  return (
    <div className={'page' + (intro ? ' intro' : '')}>
      <TopBar title="More" sub />
      <section>
        <div>
          <div className="group" style={{ ['--i' as string]: 0 }}>
            {row('editprofile', 'user', '#7BE05A', 'Edit profile', 0)}
          </div>
          <div className="group" style={{ ['--i' as string]: 1 }}>
            {row('analyze', 'chart', '#5FA8C8', 'Analyze', 0)}
            {row('recap', 'cal', '#B06CF0', 'Recap', 1)}
          </div>
          {st && (
            <>
              <div className="group" style={{ ['--i' as string]: 2 }}>
                <button className="set" data-s="reminder" onClick={() => void toggleSetting('reminder')}>
                  <span>
                    Daily check-in<small>One nudge to check in every day</small>
                  </span>
                  <Switch on={st.reminder} />
                </button>
                <div className="set">
                  <label htmlFor="rtime">Time</label>
                  <input
                    key={seq}
                    type="time"
                    id="rtime"
                    defaultValue={st.time}
                    onInput={(e) => void settingsRepo.update({ time: (e.target as HTMLInputElement).value })}
                  />
                </div>
              </div>
              <div className="group" style={{ ['--i' as string]: 3 }}>
                <button className="set" data-s="haptics" onClick={() => void toggleSetting('haptics')}>
                  <span>
                    Haptic feedback<small>Short buzz on check-in, where supported</small>
                  </span>
                  <Switch on={st.haptics} />
                </button>
              </div>
            </>
          )}
          <div className="group" style={{ ['--i' as string]: 4 }}>
            <button className="set" data-a="export" onClick={() => void copyData()}>
              <span>Copy data as JSON</span>
              <Icon name="share" size={20} />
            </button>
            <ConfirmButton
              className="set"
              data-a="reset"
              confirmKey="reset"
              onConfirm={async () => {
                await resetToSample();
                setSeq((x) => x + 1);
                toast('Sample data restored');
              }}
            >
              {(armed) => (
                <span>
                  {armed ? (
                    <b style={{ color: 'var(--danger)' }}>Tap again to reset</b>
                  ) : (
                    'Reset to sample data'
                  )}
                </span>
              )}
            </ConfirmButton>
            <ConfirmButton
              className="set"
              data-a="wipe"
              confirmKey="wipe"
              onConfirm={async () => {
                await deleteAllHabits();
                setSeq((x) => x + 1);
                toast('All habits deleted');
              }}
            >
              {(armed) => (
                <span style={{ color: 'var(--danger)' }}>
                  {armed ? <b>Tap again to delete everything</b> : 'Delete all habits'}
                </span>
              )}
            </ConfirmButton>
            <ConfirmButton
              className="set"
              data-a="erase"
              confirmKey="erase"
              onConfirm={async () => {
                await resetAllData();
                setSeq((x) => x + 1);
                toast('All data reset');
              }}
            >
              {(armed) => (
                <span style={{ color: 'var(--danger)' }}>
                  {armed ? (
                    <b>Tap again to erase all data</b>
                  ) : (
                    <>
                      Reset all data<small>Erase habits, notes, mood and reminders</small>
                    </>
                  )}
                </span>
              )}
            </ConfirmButton>
          </div>
          <p className="foot">MindMe prototype · data stays in this browser</p>
        </div>
      </section>
    </div>
  );
}
