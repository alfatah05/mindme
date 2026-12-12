// Placeholder Stage 4B: root Notes dan isi folder (judul = nama folder, tombol kembali). Isi dikerjakan Stage 6.
import { useParams } from 'react-router-dom';
import { TopBar, TopButton } from '../../components/TopBar';
import { useIntroOnce } from '../../store/uiStore';
import { useAppData } from '../../hooks/useAppData';

export function NotesPage() {
  const intro = useIntroOnce();
  const { id } = useParams();
  const data = useAppData();
  const fo = id ? data?.folders.find((f) => f.id === id) : undefined;
  return (
    <div className={'page' + (intro ? ' intro' : '')}>
      <TopBar
        title={fo ? fo.name : 'Notes'}
        sub={!!id}
        actions={
          <>
            <TopButton id="b-nsort" icon="sort" label="Sort notes" />
            <TopButton id="b-addnote" icon="plus" label="Add" />
          </>
        }
      />
      <section></section>
    </div>
  );
}
