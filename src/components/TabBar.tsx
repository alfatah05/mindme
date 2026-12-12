// .tabs#tabs: indikator lingkaran .ind + 4 tombol .tab (ikon saja).
import { Icon } from './Icon';
import { TABS, useNav } from '../app/routes';
import type { TabName } from '../store/uiStore';

export interface TabBarProps {
  /** Intercept klik tab utama (animasi panel). Default: nav.go */
  onTab?: (t: TabName) => void;
}

export function TabBar({ onTab }: TabBarProps) {
  const nav = useNav();
  const idx = TABS.findIndex((t) => t[0] === nav.active);
  const go = onTab ?? ((t: TabName) => nav.go(t));
  return (
    <div className="tabs tabs-round" id="tabs">
      <i className="ind" style={{ transform: 'translateX(' + idx * 100 + '%)' }}></i>
      {TABS.map(([t, icon, label]) => (
        <button key={t} className={'tab' + (t === nav.active ? ' sel' : '')} data-t={t} aria-label={label} onClick={() => go(t)}>
          <Icon name={icon} size={22} strokeWidth={2} />
        </button>
      ))}
    </div>
  );
}
