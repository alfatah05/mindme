// .tabs#tabs: indikator lingkaran .ind + 4 tombol .tab (ikon saja).
// Step indikator = 100% lebar .ind + 4px gap (lihat motion.css .tabs-round).
// Dot di ikon Reminders saat ada event/routine dalam jendela konfirmasi 1 jam.
import { Icon } from './Icon';
import { TABS, useNav } from '../app/routes';
import type { TabName } from '../store/uiStore';
import { useAppData } from '../hooks/useAppData';
import { useTick } from '../hooks/useTick';
import { pendingConfirm } from '../domain/reminders';

export interface TabBarProps {
  /** Intercept klik tab utama (animasi panel). Default: nav.go */
  onTab?: (t: TabName) => void;
  /** Override indeks aktif selama animasi tab (supaya indikator & .sel tidak lag). */
  activeIndex?: number;
}

/** translateX step: tiap tab 44px + gap 4px = 100% dari .ind + 4px. */
export function indTransform(idx: number): string {
  if (idx <= 0) return 'translateX(0)';
  return 'translateX(calc(' + idx + ' * (100% + 4px)))';
}

export function TabBar({ onTab, activeIndex }: TabBarProps) {
  const nav = useNav();
  const routeIdx = TABS.findIndex((t) => t[0] === nav.active);
  const idx = activeIndex != null && activeIndex >= 0 ? activeIndex : routeIdx;
  const go = onTab ?? ((t: TabName) => nav.go(t));

  const data = useAppData();
  const now = useTick(15_000);
  const badge = data ? pendingConfirm(data.rem, now) : null;

  return (
    <div className="tabs tabs-round" id="tabs">
      <i className="ind" style={{ transform: indTransform(Math.max(0, idx)) }}></i>
      {TABS.map(([t, icon, label], j) => (
        <button key={t} className={'tab' + (j === idx ? ' sel' : '')} data-t={t} aria-label={label} onClick={() => go(t)}>
          <span className="tab-ico">
            <Icon name={icon} size={22} strokeWidth={2} />
            {t === 'reminder' && badge ? (
              <i className="tab-dot" style={{ background: badge.color }} aria-hidden="true" />
            ) : null}
          </span>
        </button>
      ))}
    </div>
  );
}
