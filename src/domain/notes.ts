// Notes: urutan dan tanggal kartu (notesIn() dan noteDate() di mockup), fungsi murni.
import { fmtRow, mid, today as T } from './dates';
import type { Note } from './types';

export type NoteSortMode = 'new' | 'old' | 'az';

/** noteDate(ts) mockup: 'Today' bila hari yang sama, selain itu "Wed, Dec 9" (CSS membuatnya kapital). */
export function noteDate(ts: number, today: Date = T()): string {
  const n = Math.round((today.getTime() - mid(new Date(ts)).getTime()) / 864e5);
  return n === 0 ? 'Today' : fmtRow.format(new Date(ts));
}

/**
 * notesIn(f) mockup: note dengan folder f ('' = root), pin selalu di atas,
 * lalu Newest (ts turun) / Oldest (ts naik) / Title A–Z (localeCompare). Sort stabil.
 */
export function notesIn(notes: Note[], folder: string, sort: NoteSortMode): Note[] {
  return notes
    .filter((n) => (n.folder || '') === folder)
    .sort((x, y) => {
      if (!!y.pin !== !!x.pin) return y.pin ? 1 : -1;
      return sort === 'old' ? x.ts - y.ts : sort === 'az' ? (x.title || '').localeCompare(y.title || '') : y.ts - x.ts;
    });
}
