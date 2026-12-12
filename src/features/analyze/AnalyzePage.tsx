// Placeholder Stage 4B. Isi dikerjakan Stage 9.
import { TopBar, TopButton } from '../../components/TopBar';
import { useIntroOnce } from '../../store/uiStore';

export function AnalyzePage() {
  const intro = useIntroOnce();
  return (
    <div className={'page' + (intro ? ' intro' : '')}>
      <TopBar title="Analyze" sub actions={<TopButton id="b-range" icon="sliders" label="Range" />} />
      <section></section>
    </div>
  );
}
