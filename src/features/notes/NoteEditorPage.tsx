// viewNote() + autosave() + noteMenu() mockup: halaman editor penuh tanpa tab bar.
// Draft (ui.draft mockup) dibuat sekali per id saat data siap: note lama -> isinya, id baru -> note kosong di folder aktif.
// Autosave tiap ketikan; note kosong tidak disimpan, note lama yang dikosongkan dihapus (noteRepo.save).
// "render()" mockup (buka halaman, pindah folder) = view baru: judul header, tanggal meta, dan textarea dipasang ulang.
// Ketik / pin tidak me-render ulang: tanggal meta tetap, pin hanya mengubah aria-pressed.
import { useCallback, useLayoutEffect, useRef, useState, type ChangeEvent, type KeyboardEvent, type MouseEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { TopBar, TopButton } from '../../components/TopBar';
import { useIntroOnce, useUi, type NoteEditDraft } from '../../store/uiStore';
import { toast } from '../../store/toastStore';
import { useAppData } from '../../hooks/useAppData';
import { useToday } from '../../hooks/useToday';
import { folderPath, PATHS } from '../../app/routes';
import { noteDate } from '../../domain/notes';
import * as noteRepo from '../../repo/noteRepo';
import { editorItems } from './noteMenus';

interface View {
  id: string;
  seq: number;
  ts: number;
  folder: string;
  title: string;
  body: string;
}
const snap = (d: NoteEditDraft, seq: number): View => ({ id: d.id, seq, ts: d.ts, folder: d.folder, title: d.title, body: d.body });

/** grow(el) mockup: tinggi mengikuti isi, scroll #main dipertahankan. */
export function grow(el: HTMLTextAreaElement | null): void {
  if (!el) return;
  const m = document.getElementById('main');
  const y = m ? m.scrollTop : 0;
  el.style.height = 'auto';
  el.style.height = el.scrollHeight + 'px';
  if (m) m.scrollTop = y;
}

/** autosave() mockup: ts = sekarang, lalu simpan/hapus/lewati lewat repo. */
export function autosave(d: NoteEditDraft): Promise<'saved' | 'deleted' | 'skipped'> {
  d.ts = Date.now();
  return noteRepo.save({ id: d.id, title: d.title, body: d.body, folder: d.folder, pin: d.pin });
}

export function NoteEditorPage() {
  const intro = useIntroOnce();
  const { id: routeId } = useParams();
  const navigate = useNavigate();
  const data = useAppData();
  const today = useToday();
  const [fallbackId] = useState(noteRepo.newNoteId);
  const id = routeId || fallbackId;

  const dref = useRef<NoteEditDraft | null>(null);
  const isNew = useRef(false);
  // view = snapshot render() terakhir: tanggal meta, folder judul, isi textarea, seq untuk memasang ulang textarea.
  const vref = useRef<View | null>(null);
  if (data && (!dref.current || dref.current.id !== id)) {
    const n = data.notes.find((x) => x.id === id);
    isNew.current = !n;
    dref.current = n
      ? { id: n.id, title: n.title, body: n.body, folder: n.folder || '', pin: !!n.pin, ts: n.ts }
      : { id, title: '', body: '', folder: useUi.getState().folder || '', pin: false, ts: Date.now() };
    vref.current = snap(dref.current, 0);
  }
  const d = dref.current;
  const [, rerender] = useState(0);
  const cur = vref.current;
  const [pin, setPin] = useState<{ id: string; on: boolean } | null>(null);
  const pinned = d ? (pin && pin.id === d.id ? pin.on : d.pin) : false;

  const titleRef = useRef<HTMLTextAreaElement>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  // paintNote(): grow setelah setiap render(); note baru memfokuskan judul (sekali).
  const vkey = cur ? cur.id + ':' + cur.seq : '';
  useLayoutEffect(() => {
    if (!vkey) return;
    grow(titleRef.current);
    grow(bodyRef.current);
  }, [vkey]);
  const focused = useRef('');
  useLayoutEffect(() => {
    if (d && isNew.current && focused.current !== d.id) {
      focused.current = d.id;
      titleRef.current?.focus();
    }
  }, [d]);

  const onInput = (e: ChangeEvent<HTMLTextAreaElement>) => {
    if (!d) return;
    const el = e.target;
    if (el.id === 'n-title') {
      el.value = el.value.replace(/\n/g, ' ');
      d.title = el.value;
    } else d.body = el.value;
    grow(el);
    void autosave(d);
  };

  const onTitleKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      bodyRef.current?.focus();
    }
  };

  const onPin = () => {
    if (!d) return;
    d.pin = !d.pin;
    void autosave(d);
    setPin({ id: d.id, on: d.pin });
    toast(d.pin ? 'Pinned' : 'Unpinned');
  };

  const toList = useCallback(() => {
    const f = useUi.getState().folder;
    navigate(f ? folderPath(f) : PATHS.notes);
  }, [navigate]);

  const onMore = (e: MouseEvent<HTMLButtonElement>) => {
    if (!d || !data) return;
    useUi.getState().openMenu(
      e.currentTarget,
      editorItems(d.folder, data.folders, {
        move: (fid) => {
          d.folder = fid;
          void autosave(d);
          vref.current = snap(d, (vref.current?.seq ?? 0) + 1);
          rerender((x) => x + 1);
        },
        del: () => {
          void noteRepo.remove(d.id);
          toList();
          toast('Note deleted');
        },
      }),
    );
  };

  const nf = cur && data ? data.folders.find((f) => f.id === cur.folder) : undefined;

  return (
    <div className={'page' + (intro ? ' intro' : '')}>
      <TopBar
        title={(nf && nf.name) || 'Notes'}
        sub
        avatar={false}
        actions={
          <>
            <TopButton id="b-npin" icon="pin" label="Pin to top" aria-pressed={pinned} onClick={onPin} />
            <TopButton id="b-nmore" icon="more" label="Folder and delete" onClick={onMore} />
          </>
        }
      />
      <section>
        {d && cur ? (
          <div className="ned" key={vkey}>
            <textarea id="n-title" rows={1} maxLength={40} placeholder="Title" aria-label="Title" defaultValue={cur.title} ref={titleRef} onChange={onInput} onKeyDown={onTitleKey}></textarea>
            <div className="nmeta">{noteDate(cur.ts, today)}</div>
            <textarea id="n-body" placeholder={'Write something\u2026'} aria-label="Note" defaultValue={cur.body} ref={bodyRef} onChange={onInput}></textarea>
          </div>
        ) : null}
      </section>
    </div>
  );
}

