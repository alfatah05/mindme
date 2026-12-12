// Placeholder Stage 4B. Isi dikerjakan Stage 7.
import { TopBar } from '../../components/TopBar';
import { useIntroOnce } from '../../store/uiStore';

export function MoodPage() {
  const intro = useIntroOnce();
  return (
    <div className={'page' + (intro ? ' intro' : '')}>
      <TopBar title="Mood" />
      <section></section>
    </div>
  );
}
