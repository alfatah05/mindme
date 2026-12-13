// viewNotes() mockup. Root: baris folder geser (.frow) + note tanpa folder (.notes, dua kolom).
// Di dalam folder (/notes/folder/:id): sub halaman bernama folder, note milik folder (tinted), add = note baru di folder itu.
// Pin selalu di atas; sort Newest/Oldest/Title A–Z (ui.nsort, tidak disimpan). Sheet Folder (fld) dipasang di sini.
import { useCallback, useEffect, useRef, type MouseEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { TopBar, TopButton } from '../../components/TopBar';
import { Sheet } from '../../components/Sheet';
import { EmptyState } from '../../components/EmptyState';
import { useUi, randomColor, type FolderDraft } from '../../store/uiStore';
import { toast } from '../../store/toastStore';
import { useAppData } from '../../hooks/useAppData';
import { useToday } from '../../hooks/useToday';
import { useNav, PATHS } from '../../app/routes';
import { notesIn } from '../../domain/notes';
import type { Folder, Note } from '../../domain/types';
import * as noteRepo from '../../repo/noteRepo';
import * as folderRepo from '../../repo/folderRepo';
import { usePageIntro } from '../../app/pageIntro';
import { NoteCard } from './NoteCard';
import { FolderCard } from './FolderCard';
import { FolderSheet } from './FolderSheet';
import { addItems, folderItems, noteItems, sortItems } from './noteMenus';

/** openFolder(id) mockup: draft folder lama atau baru (warna acak), buka sheet fld. */
export function openFolderSheet(f?: Folder): void {
  const d: FolderDraft = f ? { id: f.id, name: f.name, color: f.color } : { name: '', color: randomColor() };
  useUi.getState().openSheet({ type: 'fld' }, d);
}

/** #fo-save: nama di-trim; ubah atau tambah folder di akhir; tutup sheet; toast. */
export async function saveFolderDraft(d: FolderDraft): Promise<void> {
  const name = d.name.trim();
  if (!name) return;
  useUi.getState().closeSheet();
  await folderRepo.save({ id: d.id, name, color: d.color });
  toast(d.id ? 'Folder saved' : 'Folder added');
}

export function NotesPage() {
  const { id } = useParams();
  // Root notes = main tab; folder view = sub halaman.
  const introOnce = usePageIntro(id ? 'sub' : 'main');
  const navigate = useNavigate();
  const nav = useNav();
  const data = useAppData();
  const today = useToday();
  const nsort = useUi((s) => s.nsort);
  const sheet = useUi((s) => s.sheet);
  const draft = useUi((s) => s.draft);

  const fo = id && data ? data.folders.find((f) => f.id === id) : undefined;
  // viewNotes(): folder tidak ada lagi -> kembali ke root.
  const missing = !!id && !!data && !fo;
  useEffect(() => {
    if (missing) {
      useUi.getState().set({ folder: null });
      navigate(PATHS.notes, { replace: true });
    }
  }, [missing, navigate]);
  const fid = fo ? fo.id : '';

  // class intro hanya sampai render ulang pertama.
  const first = useRef<{ sig: unknown[] | null; gone: boolean }>({ sig: null, gone: false });
  const sig = [data?.notes, data?.folders, nsort, fid];
  if (data && !first.current.sig) first.current.sig = sig;
  else if (first.current.sig && !first.current.sig.every((x, i) => x === sig[i])) first.current.gone = true;
  const intro = introOnce && !first.current.gone;

  const openNote = nav.openNote;
  const onOpen = useCallback((nid: string) => openNote(nid), [openNote]);
  const newNote = useCallback(() => openNote(noteRepo.newNoteId()), [openNote]);

  const onNoteMenu = useCallback(
    (btn: HTMLButtonElement, n: Note) => {
      const folders = data?.folders ?? [];
      useUi.getState().openMenu(btn, noteItems(n, folders, { anchor: btn, edit: onOpen }));
    },
    [data?.folders, onOpen],
  );

  const onFolderMenu = useCallback(
    (btn: HTMLButtonElement, f: Folder) => {
      useUi.getState().openMenu(
        btn,
        folderItems(f, {
          edit: openFolderSheet,
          newNoteHere: (folderId) => {
            useUi.getState().set({ folder: folderId });
            newNote();
          },
        }),
      );
    },
    [newNote],
  );

  const onFolderOpen = nav.openFolder;

  const sortMenu = (e: MouseEvent<HTMLButtonElement>) => useUi.getState().openMenu(e.currentTarget, sortItems(useUi.getState().nsort));
  const addMenu = (e: MouseEvent<HTMLButtonElement>) => {
    if (fid) newNote();
    else useUi.getState().openMenu(e.currentTarget, addItems({ newNote, newFolder: () => openFolderSheet() }));
  };

  let body = null;
  if (data && !missing) {
    const ns = notesIn(data.notes, fid, nsort);
    let i = 0;
    const row = !fid && data.folders.length ? (
      <div className="frow" style={{ ['--i' as string]: i++ }}>
        {data.folders.map((f) => (
          <FolderCard key={f.id} folder={f} count={data.notes.filter((n) => n.folder === f.id).length} onOpen={onFolderOpen} onMenu={onFolderMenu} />
        ))}
      </div>
    ) : null;
    if (!ns.length && !row)
      body = (
        <EmptyState
          icon="note"
          color="#FFC61A"
          title={fid ? 'This folder is empty' : 'Your notes live here'}
          text={fid ? 'Write a note and it will be saved in this folder.' : 'Jot down ideas, plans or thoughts. Organize them into folders whenever you like.'}
          action="Write a note"
          onAction={newNote}
        />
      );
    else
      body = (
        <>
          {row}
          <div className="notes">
            {ns.map((n) => (
              <NoteCard key={n.id} note={n} i={i++} tint={fo && n.folder === fo.id ? fo.color : undefined} today={today} onOpen={onOpen} onMenu={onNoteMenu} />
            ))}
          </div>
        </>
      );
  }

  const showSheet = sheet?.type === 'fld' && !!draft && !('icon' in draft) && 'name' in draft;
  const patch = useCallback((p: Partial<FolderDraft>) => useUi.getState().patchDraft(p), []);
  const submit = useCallback(() => {
    const d = useUi.getState().draft as FolderDraft | null;
    if (d) void saveFolderDraft(d);
  }, []);

  return (
    <div className={'page' + (intro ? ' intro' : '')}>
      <TopBar
        title={fo ? fo.name : 'Notes'}
        sub={!!id && !missing}
        actions={
          <>
            <TopButton id="b-nsort" icon="sort" label="Sort notes" onClick={sortMenu} />
            <TopButton id="b-addnote" icon="plus" label="Add" onClick={addMenu} />
          </>
        }
      />
      <section>{body}</section>
      <Sheet show={showSheet}>{showSheet ? <FolderSheet draft={draft as FolderDraft} onChange={patch} onSubmit={submit} /> : null}</Sheet>
    </div>
  );
}
