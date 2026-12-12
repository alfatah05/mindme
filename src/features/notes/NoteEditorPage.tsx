// Placeholder Stage 4B: header editor (judul = nama folder note atau "Notes", pin, menu; tanpa avatar). Isi Stage 6.
import { useParams } from 'react-router-dom';
import { TopBar, TopButton } from '../../components/TopBar';
import { useIntroOnce } from '../../store/uiStore';
import { useAppData } from '../../hooks/useAppData';

export function NoteEditorPage() {
  const intro = useIntroOnce();
  const { id } = useParams();
  const data = useAppData();
  const note = id ? data?.notes.find((n) => n.id === id) : undefined;
  const nf = note?.folder ? data?.folders.find((f) => f.id === note.folder) : undefined;
  return (
    <div className={'page' + (intro ? ' intro' : '')}>
      <TopBar
        title={(nf && nf.name) || 'Notes'}
        sub
        avatar={false}
        actions={
          <>
            <TopButton id="b-npin" icon="pin" label="Pin to top" aria-pressed={!!note?.pin} />
            <TopButton id="b-nmore" icon="more" label="Folder and delete" />
          </>
        }
      />
      <section></section>
    </div>
  );
}
