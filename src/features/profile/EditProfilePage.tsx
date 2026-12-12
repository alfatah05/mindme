// viewEditProfile() mockup: avatar besar (ketuk = pilih foto), Change photo / Remove, input file tersembunyi,
// crop persegi tengah 192px JPEG 0,82 (toast "Photo updated"), nama maks 28 tersimpan saat mengetik.
// Seperti mockup, mengetik nama TIDAK me-render ulang halaman (inisial avatar diperbarui pada render berikutnya:
// ganti/hapus foto atau buka ulang halaman). Avatar header di halaman lain ikut berubah karena membaca data live.
import { useRef, useState, type ChangeEvent } from 'react';
import { TopBar } from '../../components/TopBar';
import { Avatar } from '../../components/Avatar';
import { useIntroOnce } from '../../store/uiStore';
import { toast } from '../../store/toastStore';
import { useAppData } from '../../hooks/useAppData';
import * as profileRepo from '../../repo/profileRepo';

/** Crop persegi tengah → canvas z×z → data URL JPEG (kualitas q). Sama dengan handler change #p-file mockup. */
export function cropPhoto(file: Blob, z = 192, q = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const rd = new FileReader();
    rd.onerror = () => reject(rd.error);
    rd.onload = () => {
      const im = new Image();
      im.onerror = () => reject(new Error('Invalid image'));
      im.onload = () => {
        const c = document.createElement('canvas');
        const m = Math.min(im.width, im.height);
        const cx = c.getContext('2d');
        c.width = c.height = z;
        if (!cx) return reject(new Error('No canvas'));
        cx.drawImage(im, (im.width - m) / 2, (im.height - m) / 2, m, m, 0, 0, z, z);
        resolve(c.toDataURL('image/jpeg', q));
      };
      im.src = rd.result as string;
    };
    rd.readAsDataURL(file);
  });
}

export function EditProfilePage() {
  const intro = useIntroOnce();
  const data = useAppData();
  const fileRef = useRef<HTMLInputElement>(null);
  // render() mockup: nomor naik saat foto berubah → avatar + input dipasang ulang dengan nama terbaru.
  const [seq, setSeq] = useState(0);
  const shown = useRef<{ seq: number; name: string } | null>(null);

  const p = data?.profile;
  if (p && (!shown.current || shown.current.seq !== seq)) shown.current = { seq, name: p.name || '' };
  const name = shown.current?.name ?? '';

  const pick = () => fileRef.current?.click();
  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    try {
      const img = await cropPhoto(f);
      await profileRepo.update({ img });
      setSeq((x) => x + 1);
      toast('Photo updated');
    } catch {
      /* gambar tidak bisa dibaca: diam seperti mockup */
    }
  };
  const removePhoto = async () => {
    await profileRepo.update({ img: '' });
    setSeq((x) => x + 1);
  };

  return (
    <div className={'page' + (intro ? ' intro' : '')}>
      <TopBar title="Edit profile" sub avatar={false} />
      <section>
        {p && (
          <div key={seq}>
            <div style={{ textAlign: 'center', marginTop: 6 }}>
              <Avatar big img={p.img} name={name} data-pick="" aria-label="Change photo" onClick={pick} />
              <input type="file" accept="image/*" id="p-file" hidden ref={fileRef} onChange={onFile} />
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 14 }}>
              <button className="gbtn" data-pick="" onClick={pick}>
                Change photo
              </button>
              {p.img && (
                <button className="gbtn" id="p-rm" onClick={removePhoto}>
                  Remove
                </button>
              )}
            </div>
            <div className="lbl">Name</div>
            <input
              className="field"
              id="p-name"
              maxLength={28}
              placeholder="Your name"
              defaultValue={name}
              autoComplete="off"
              onInput={(e) => {
                const v = (e.target as HTMLInputElement).value;
                void profileRepo.update({ name: v });
              }}
            />
          </div>
        )}
      </section>
    </div>
  );
}
