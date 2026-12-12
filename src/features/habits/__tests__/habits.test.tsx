import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { db } from '../../../db/db';
import { seedDatabase } from '../../../db/seed';
import { AppShell } from '../../../app/AppShell';
import { useUi } from '../../../store/uiStore';
import { useToastStore } from '../../../store/toastStore';
import { addD, today as T, tk } from '../../../domain/dates';
import { cardCells } from '../HabitCard';
import { checkInToast } from '../useHabitActions';
import type { Habit } from '../../../domain/types';

// jsdom tidak punya Element.scrollTo
if (!Element.prototype.scrollTo) Element.prototype.scrollTo = function () {} as typeof Element.prototype.scrollTo;

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
let host: HTMLDivElement;

async function until(fn: () => boolean, ms = 2000) {
  const t0 = Date.now();
  while (!fn()) {
    if (Date.now() - t0 > ms) throw new Error('timeout');
    await act(async () => {
      await new Promise((r) => setTimeout(r, 10));
    });
  }
}
const $ = (s: string) => host.querySelector(s) as HTMLElement | null;
const $$ = (s: string) => Array.from(host.querySelectorAll(s)) as HTMLElement[];
const card = (id: string) => $(`[data-open="${id}"]`)!;
const click = async (el: Element) => {
  await act(async () => {
    (el as HTMLElement).click();
  });
};
const toastMsg = () => useToastStore.getState().msg;

beforeEach(async () => {
  await db.transaction('rw', db.allTables, async () => {
    await Promise.all(db.allTables.map((t) => t.clear()));
  });
  await seedDatabase(db, new Date());
  useUi.setState({ sort: 'default', back: false, pop: null, sheet: null, menu: null, intro: true });
  window.location.hash = '#/';
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  await act(async () => root!.render(<HashRouter><AppShell /></HashRouter>));
  await until(() => $$('.card').length === 6);
});
afterEach(() => {
  act(() => root?.unmount());
  host.remove();
  document.querySelectorAll('.menu').forEach((m) => m.remove());
});

describe('Habits page', () => {
  it('6 kartu seed, 70 sel heatmap, strip 7 hari, intro pada render pertama', () => {
    expect($$('.card')).toHaveLength(6);
    expect(card('h0').querySelectorAll('.heat i')).toHaveLength(70);
    expect($$('.week .dy')).toHaveLength(7);
    expect($$('.week .dy.lock')).toHaveLength(5);
    expect($('.week .dy.sel')!.dataset.day).toBe('0');
    expect($('.page')!.className).toBe('page intro');
    expect(card('h1').style.getPropertyValue('--i')).toBe('1');
    // Drink Water 2/2 selesai hari ini (seed) -> ×2
    expect(card('h1').querySelector('.chk.done small')!.textContent).toBe('×2');
  });

  it('Drink Water: undo, lalu check-in 1/2, 2/2 (kartu lain tidak dipasang ulang)', async () => {
    const other = card('h0');
    await click(card('h1').querySelector('[data-chk]')!);
    await until(() => !card('h1').querySelector('.chk.done'));
    expect(toastMsg()).toBe('Undone: Drink Water');
    expect(card('h1').querySelector('.chk')!.textContent).toBe('Check In');
    await click(card('h1').querySelector('[data-chk]')!);
    await until(() => card('h1').querySelector('.chk small')?.textContent === '1/2');
    expect(card('h1').querySelector('.chk')!.textContent).toBe('Check In 1/2');
    expect(card('h1').querySelector('.c.today.part.pop')).not.toBeNull();
    await click(card('h1').querySelector('[data-chk]')!);
    await until(() => !!card('h1').querySelector('.chk.done.fresh'));
    expect(toastMsg()).toMatch(/^Drink Water done/);
    expect(card('h1').style.getPropertyValue('--i')).toBe('0');
    expect(card('h0')).toBe(other); // kartu lain tetap elemen yang sama
    expect(useUi.getState().sheet).toBeNull(); // tombol tidak membuka detail
  });

  it('hari terkunci, kemarin, kembali ke hari ini', async () => {
    await click($('[data-day="3"]')!);
    expect(toastMsg()).toBe('You can edit today and yesterday');
    await click($('[data-day="1"]')!);
    expect(toastMsg()).toBe('Editing yesterday');
    expect($('.week .dy.sel')!.dataset.day).toBe('1');
    expect($('.page')!.className).toBe('page');
    await click($('[data-day="0"]')!);
    expect(toastMsg()).toBe('Back to today');
  });

  it('check-in kemarin menulis log kemarin', async () => {
    await click($('[data-day="1"]')!);
    const y = tk(addD(T(), -1));
    const before = (await db.logs.get(['h3', y]))?.count ?? 0;
    await click(card('h3').querySelector('[data-chk]')!);
    await until(() => true);
    await new Promise((r) => setTimeout(r, 50));
    const after = (await db.logs.get(['h3', y]))?.count ?? 0;
    expect(after).toBe(before >= 1 ? 0 : 1);
  });

  it('menu sort: 3 opsi, centang pada yang aktif, Not done first', async () => {
    await click($('#b-more')!);
    const items = Array.from(document.querySelectorAll('.menu button')) as HTMLElement[];
    expect(items.map((b) => b.textContent)).toEqual(['Default order', 'Longest streak', 'Not done first']);
    expect(items[0].querySelector('.ck')).not.toBeNull();
    await click(items[2]);
    expect(useUi.getState().sort).toBe('todo');
    const done = $$('.card').map((c) => !!c.querySelector('.chk.done'));
    expect(done).toEqual(done.slice().sort((a, b) => Number(a) - Number(b)));
  });

  it('empty state', async () => {
    await act(async () => {
      await db.habits.clear();
    });
    await until(() => !!$('.empty'));
    expect($('.empty')!.innerHTML).toBe('No habits yet.<br>Tap Add to create your first one.');
  });
});

describe('fungsi murni', () => {
  const t = new Date(2026, 11, 12); // Sabtu
  const h: Habit = { id: 'x', name: 'Read', icon: 'book', color: '#fff', target: 2, log: { '2026-12-11': 2, '2026-12-12': 1 } };
  it('cardCells: mulai Senin 9 minggu lalu, hari depan fut', () => {
    const c = cardCells(h, t, t, false);
    expect(c).toHaveLength(70);
    // start = 12 Des - 5 - 63 = 5 Okt 2026 (Senin); hari ini indeks 68
    expect(c[68].cls).toBe('c part today');
    expect(c[67].cls).toBe('c on');
    expect(c[69].cls).toBe('c fut');
  });
  it('checkInToast', () => {
    expect(checkInToast(h, '2026-12-12', 0, t)).toBe('Undone: Read');
    expect(checkInToast(h, '2026-12-12', 1, t)).toBeNull();
    expect(checkInToast(h, '2026-12-12', 2, t)).toBe('Read done · 2 day streak');
    expect(checkInToast({ ...h, log: {} }, '2026-12-12', 2, t)).toBe('Read done');
  });
});
