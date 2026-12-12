// Builder item menu Notes (mockup: handler [data-nm], [data-fm], #b-addnote, #b-nsort, noteMenu()).
// Label teks biasa; item merah memakai danger (Menu merender <span style="color:var(--danger)">).
import type { Folder, Note } from '../../domain/types';
import type { MenuItem, NoteSort } from '../../store/uiStore';
import { useUi } from '../../store/uiStore';
import { toast } from '../../store/toastStore';
import * as noteRepo from '../../repo/noteRepo';
import * as folderRepo from '../../repo/folderRepo';

export const NOTE_SORTS: [NoteSort, string][] = [
  ['new', 'Newest first'],
  ['old', 'Oldest first'],
  ['az', 'Title A\u2013Z'],
];

/** #b-nsort: Newest/Oldest/Title A–Z dengan centang; hanya ui.nsort (tidak disimpan). */
export function sortItems(cur: NoteSort): MenuItem[] {
  return NOTE_SORTS.map(([k, label]) => ({ label, sel: cur === k, fn: () => useUi.getState().setNoteSort(k) }));
}

/** #b-addnote di root: New note / New folder. */
export function addItems(a: { newNote: () => void; newFolder: () => void }): MenuItem[] {
  return [
    { label: 'New note', fn: a.newNote },
    { label: 'New folder', fn: a.newFolder },
  ];
}

/** Submenu Move to folder: No folder + daftar folder, centang pada folder sekarang. */
export function moveItems(n: Note, folders: Folder[]): MenuItem[] {
  const cur = n.folder || '';
  return [
    {
      label: 'No folder',
      sel: !cur,
      fn: () => {
        void noteRepo.move(n.id, '');
        toast('Removed from folder');
      },
    },
    ...folders.map((f) => ({
      label: f.name,
      sel: cur === f.id,
      fn: () => {
        void noteRepo.move(n.id, f.id);
        toast('Moved to ' + f.name);
      },
    })),
  ];
}

/**
 * Titik tiga kartu note: Pin to top/Unpin · Edit · Move to folder · Delete (langsung).
 * Move to folder membuka submenu 10 ms kemudian pada tombol yang sama (setTimeout mockup).
 */
export function noteItems(n: Note, folders: Folder[], a: { anchor: Element; edit: (id: string) => void }): MenuItem[] {
  return [
    {
      label: n.pin ? 'Unpin' : 'Pin to top',
      fn: () => {
        void noteRepo.pin(n.id, !n.pin);
        toast(!n.pin ? 'Pinned' : 'Unpinned');
      },
    },
    { label: 'Edit', fn: () => a.edit(n.id) },
    {
      label: 'Move to folder',
      fn: () => {
        setTimeout(() => {
          if (!folders.length) {
            toast('Create a folder first');
            return;
          }
          useUi.getState().openMenu(a.anchor, moveItems(n, folders));
        }, 10);
      },
    },
    {
      label: 'Delete',
      danger: true,
      fn: () => {
        void noteRepo.remove(n.id);
        toast('Note deleted');
      },
    },
  ];
}

/** Titik tiga kartu folder: Rename or recolor · New note here · Delete folder (note kembali ke root). */
export function folderItems(f: Folder, a: { edit: (f: Folder) => void; newNoteHere: (id: string) => void }): MenuItem[] {
  return [
    { label: 'Rename or recolor', fn: () => a.edit(f) },
    { label: 'New note here', fn: () => a.newNoteHere(f.id) },
    {
      label: 'Delete folder',
      danger: true,
      fn: () => {
        void folderRepo.remove(f.id);
        toast('Folder deleted \u00b7 notes kept');
      },
    },
  ];
}

/** Titik tiga editor (noteMenu mockup): No folder + folder (centang) · Delete note. */
export function editorItems(cur: string, folders: Folder[], a: { move: (id: string) => void; del: () => void }): MenuItem[] {
  return [
    { label: 'No folder', sel: !cur, fn: () => a.move('') },
    ...folders.map((f) => ({ label: f.name, sel: cur === f.id, fn: () => a.move(f.id) })),
    { label: 'Delete note', danger: true, fn: a.del },
  ];
}
