// Placeholder Stage 4B: header dengan tombol tahun (Next nonaktif di tahun berjalan). Isi dikerjakan Stage 9.
import { TopBar, TopButton } from '../../components/TopBar';
import { useIntroOnce, useUi } from '../../store/uiStore';
import { useToday } from '../../hooks/useToday';

export function RecapPage() {
  const intro = useIntroOnce();
  const year = useUi((s) => s.year);
  const setYear = useUi((s) => s.setYear);
  const atNow = year >= useToday().getFullYear();
  return (
    <div className={'page' + (intro ? ' intro' : '')}>
      <TopBar
        title="Recap"
        sub
        actions={
          <>
            <TopButton id="b-yp" icon="left" label="Previous year" onClick={() => setYear(year - 1)} />
            <TopButton id="b-yn" icon="right" label="Next year" disabled={atNow} style={atNow ? { opacity: 0.35 } : undefined} onClick={() => setYear(year + 1)} />
          </>
        }
      />
      <section></section>
    </div>
  );
}
