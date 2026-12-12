// Placeholder Stage 4B. Isi dikerjakan Stage 10.
import { TopBar } from '../../components/TopBar';
import { useIntroOnce } from '../../store/uiStore';

export function EditProfilePage() {
  const intro = useIntroOnce();
  return (
    <div className={'page' + (intro ? ' intro' : '')}>
      <TopBar title="Edit profile" sub avatar={false} />
      <section></section>
    </div>
  );
}
