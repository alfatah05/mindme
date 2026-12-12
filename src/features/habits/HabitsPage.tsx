// Placeholder Stage 4B (judul + header mockup). Isi dikerjakan Stage 5A.
import { TopBar, TopButton } from '../../components/TopBar';
import { useIntroOnce, useUi } from '../../store/uiStore';

export function HabitsPage() {
  const intro = useIntroOnce();
  const openAdd = useUi((s) => s.openAdd);
  return (
    <div className={'page' + (intro ? ' intro' : '')}>
      <TopBar
        title="Habits"
        actions={
          <>
            <TopButton id="b-more" icon="sort" label="Sort habits" />
            <TopButton id="b-add" icon="plus" label="Add habit" onClick={openAdd} />
          </>
        }
      />
      <section></section>
    </div>
  );
}
