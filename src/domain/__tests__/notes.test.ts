import { describe, expect, it } from 'vitest';
import { noteDate, notesIn } from '../notes';
import type { Note } from '../types';

const t = new Date(2026, 11, 9); // Rabu
const at = (d: number, h = 9) => new Date(2026, 11, d, h).getTime();
const N: Note[] = [
  { id: 'a', title: 'Beta', body: '', pin: false, ts: at(5) },
  { id: 'b', title: 'alpha', body: '', pin: true, ts: at(1) },
  { id: 'c', title: '', body: 'x', pin: false, ts: at(8), folder: 'f0' },
  { id: 'd', title: 'Gamma', body: '', pin: false, ts: at(7) },
];

describe('noteDate', () => {
  it('Today untuk hari yang sama, selain itu weekday, month day', () => {
    expect(noteDate(at(9, 23), t)).toBe('Today');
    expect(noteDate(at(8, 23), t)).toBe('Tue, Dec 8');
  });
});

describe('notesIn', () => {
  it('filter folder, pin di atas, lalu sort', () => {
    expect(notesIn(N, '', 'new').map((n) => n.id)).toEqual(['b', 'd', 'a']);
    expect(notesIn(N, '', 'old').map((n) => n.id)).toEqual(['b', 'a', 'd']);
    expect(notesIn(N, '', 'az').map((n) => n.id)).toEqual(['b', 'a', 'd']);
    expect(notesIn(N, 'f0', 'new').map((n) => n.id)).toEqual(['c']);
    expect(notesIn(N, 'nope', 'new')).toEqual([]);
  });
});
