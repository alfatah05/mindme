// Placeholder Stage 4B: hanya grup navigasi mockup (Edit profile, Analyze, Recap) agar sub halaman bisa dicoba. Isi lengkap Stage 10.
import { TopBar } from '../../components/TopBar';
import { Icon } from '../../components/Icon';
import { useIntroOnce, type TabName } from '../../store/uiStore';
import { useNav } from '../../app/routes';

export function MorePage() {
  const intro = useIntroOnce();
  const nav = useNav();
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
        </div>
      </section>
    </div>
  );
}
