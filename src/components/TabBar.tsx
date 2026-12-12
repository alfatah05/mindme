// .tabs#tabs: indikator .ind meluncur (translateX(idx*100%), lebar calc((100% - 12px)/4)) + 4 tombol .tab.
import { Icon } from './Icon';
import { TABS, useNav } from '../app/routes';

export function TabBar() {
  const nav = useNav();
  const idx = TABS.findIndex((t) => t[0] === nav.active);
  return (
    <div className="tabs" id="tabs">
      <i className="ind" style={{ width: 'calc((100% - 12px)/' + TABS.length + ')', transform: 'translateX(' + idx * 100 + '%)' }}></i>
      {TABS.map(([t, icon, label]) => (
        <button key={t} className={'tab' + (t === nav.active ? ' sel' : '')} data-t={t} aria-label={label} onClick={() => nav.go(t)}>
          <Icon name={icon} size={22} strokeWidth={2} />
        </button>
      ))}
    </div>
  );
}
