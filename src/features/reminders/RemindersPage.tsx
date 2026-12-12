// Placeholder Stage 4B. Isi dikerjakan Stage 8.
import { TopBar, TopButton } from '../../components/TopBar';
import { useIntroOnce } from '../../store/uiStore';

export function RemindersPage() {
  const intro = useIntroOnce();
  return (
    <div className={'page' + (intro ? ' intro' : '')}>
      <TopBar title="Reminders" actions={<TopButton id="b-addrem" icon="plus" label="Add reminder" />} />
      <section></section>
    </div>
  );
}
