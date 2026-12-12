// viewMore() mockup: grup navigasi (Edit profile; Analyze, Recap), Daily check-in (Switch + jam), Haptic feedback,
// Copy data as JSON, Reset to sample data dan Delete all habits (dua ketukan), footer prototipe.
// Toggle hanya menggeser Switch (kelas .on) tanpa memasang ulang halaman, seperti mockup.
import { useState } from 'react';
import { TopBar } from '../../components/TopBar';
import { Icon } from '../../components/Icon';
import { Switch } from '../../components/Switch';
import { ConfirmButton } from '../../components/ConfirmButton';
import { useIntroOnce, type TabName } from '../../store/uiStore';
import { toast } from '../../store/toastStore';
import { useNav } from '../../app/routes';
import { useAppData } from '../../hooks/useAppData';
import { copy } from '../../platform/clipboard';
import * as settingsRepo from '../../repo/settingsRepo';
import { deleteAllHabits, exportJSON, resetToSample } from '../../repo/dataRepo';
import type { Settings } from '../../domain/types';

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
  const intro = useIntroOnce();
  const nav = useNav();
  const data = useAppData();
  const st = data?.set;
  // render() mockup setelah reset/hapus: input jam dipasang ulang dengan nilai terbaru.
  const [seq, setSeq] = useState(0);

  const row = (g: TabName, i: string, col: string, l: string) => (
    <button className="set" data-go={g} onClick={() => nav.go(g)}>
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
          <div className="group">{row('editprofile', 'user', '#7BE05A', 'Edit profile')}</div>
          <div className="group">
            {row('analyze', 'chart', '#5FA8C8', 'Analyze')}
            {row('recap', 'cal', '#B06CF0', 'Recap')}
          </div>
          {st && (
            <>
              <div className="group">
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
              <div className="group">
                <button className="set" data-s="haptics" onClick={() => void toggleSetting('haptics')}>
                  <span>
                    Haptic feedback<small>Short buzz on check-in, where supported</small>
                  </span>
                  <Switch on={st.haptics} />
                </button>
              </div>
            </>
          )}
          <div className="group">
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
          </div>
          <p className="foot">MindMe prototype · data stays in this browser</p>
        </div>
      </section>
    </div>
  );
}
