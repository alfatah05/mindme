// Placeholder Stage 4B: header Profile (tombol edit → Edit profile, kembali ke Profile). Isi dikerjakan Stage 10.
import { TopBar, TopButton } from '../../components/TopBar';
import { useIntroOnce } from '../../store/uiStore';
import { useNav } from '../../app/routes';

export function ProfilePage() {
  const intro = useIntroOnce();
  const nav = useNav();
  return (
    <div className={'page' + (intro ? ' intro' : '')}>
      <TopBar title="Profile" sub avatar={false} actions={<TopButton id="b-editprof" icon="edit" label="Edit profile" onClick={nav.editProfileFromProfile} />} />
      <section></section>
    </div>
  );
}
