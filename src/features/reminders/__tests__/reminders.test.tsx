import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { db } from '../../../db/db';
import { seedDatabase } from '../../../db/seed';
import { AppShell } from '../../../app/AppShell';
import { useUi } from '../../../store/uiStore';
import { useToastStore } from '../../../store/toastStore';
import { toggleDay } from '../ReminderSheet';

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
/** Scope ke panel tab aktif (bukan peek cache) supaya h2 Mood dll. tidak ikut. */
const activeRoot = (): ParentNode =>
  document.querySelector('#stage > .pslot:not(.peek)') ?? document;
const $ = (s: string) => document.querySelector(s) as HTMLElement | null;
const $$ = (s: string) => Array.from(document.querySelectorAll(s)) as HTMLElement[];
/** Query di dalam panel utama aktif saja. */
const $a = (s: string) => activeRoot().querySelector(s) as HTMLElement | null;
const $$a = (s: string) => Array.from(activeRoot().querySelectorAll(s)) as HTMLElement[];
const click = async (el: Element | null) => {
  if (!el) throw new Error('missing element');
  await act(async () => {
    (el as HTMLElement).click();
  });
};
const type = async (sel: string, v: string) => {
  const el = $(sel) as HTMLInputElement;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
};
const toastMsg = () => useToastStore.getState().msg;
const titles = () => $$a('.rem .rl2').map((e) => e.textContent);

beforeEach(async () => {
  await db.transaction('rw', db.allTables, async () => {
    await Promise.all(db.allTables.map((t) => t.clear()));
  });
  await seedDatabase(db, new Date());
  useUi.setState({ sheet: null, draft: null, menu: null, confirm: null, intro: true });
  window.location.hash = '#/reminders';
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  await act(async () => root!.render(<HashRouter><AppShell /></HashRouter>));
  await until(() => $$a('.rem').length > 0);
});
afterEach(() => {
  act(() => root?.unmount());
  host.remove();
});

describe('toggleDay', () => {
  it('tambah di akhir / buang', () => {
    expect(toggleDay([0, 1], 4)).toEqual([0, 1, 4]);
    expect(toggleDay([0, 1, 4], 1)).toEqual([0, 4]);
  });
});

describe('Reminders', () => {
  it('urutan upcoming → Routines, footer, toggle tanpa memasang ulang kartu', async () => {
    expect($$a('section h2').map((h) => h.textContent)).toEqual(['Routines']);
    expect(titles().slice(0, 3)).toEqual(['Team meeting', 'Dentist', 'Family dinner']);
    expect($a('.foot')!.textContent).toBe('Prototype \u00b7 reminders are saved but do not send notifications yet');
    const card = $$a('.rem').find((e) => e.querySelector('.rtog'))!;
    const sw = card.querySelector('.sw')!;
    expect(card.querySelector('.cd')!.textContent).toMatch(/^in /);
    await click(card.querySelector('.rtog'));
    await until(() => card.classList.contains('off'));
    expect(card.querySelector('.cd')!.textContent).toBe('Off');
    expect(card.querySelector('.cd')!.getAttribute('data-cd')).toBe('0');
    expect(card.querySelector('.sw')).toBe(sw);
    expect(sw.classList.contains('on')).toBe(false);
    expect(useUi.getState().sheet).toBe(null);
  });

  it('tambah event, validasi, weekly min 1 hari, ubah, hapus dua ketukan, Passed', async () => {
    await click($('#b-addrem'));
    await until(() => !!$('#r-save'));
    expect(($('#r-save') as HTMLButtonElement).disabled).toBe(true);
    expect(($('#r-time') as HTMLInputElement).value).toBe('09:00');
    await type('#r-label', 'Old thing');
    await type('#r-date', '2020-01-01');
    await click($('#r-save'));
    await until(() => toastMsg() === 'Reminder added');
    await until(() => $$a('section h2').length === 2);
    expect($$a('section h2').map((h) => h.textContent)).toEqual(['Routines', 'Passed']);
    const passed = $$a('.rem').find((e) => e.querySelector('.rl2')!.textContent === 'Old thing')!;
    expect(passed.classList.contains('off')).toBe(true);
    expect(passed.querySelector('.cd')!.textContent).toBe('Passed');

    await click(passed);
    await until(() => $('.sheet h3')?.textContent === 'Edit reminder');
    await click($('[data-rk="routine"]'));
    await click($('[data-rf="weekly"]'));
    for (const i of [0, 1, 2, 3, 4]) await click($('[data-rd="' + i + '"]'));
    await click($('#r-save'));
    expect(toastMsg()).toBe('Pick at least one day');
    await click($('[data-rd="6"]'));
    await click($('[data-rd="2"]'));
    await click($('#r-save'));
    await until(() => toastMsg() === 'Reminder saved');
    await until(() => titles().includes('Old thing') && !$$a('section h2').some((h) => h.textContent === 'Passed'));
    const r = (await db.reminders.toArray()).find((x) => x.title === 'Old thing')!;
    expect(r.kind === 'routine' && r.days).toEqual([2, 6]);
    expect($$a('.rem').find((e) => e.querySelector('.rl2')!.textContent === 'Old thing')!.querySelector('.rs')!.textContent).toBe('Wed, Sun \u00b7 09:00');

    await click($$a('.rem').find((e) => e.querySelector('.rl2')!.textContent === 'Old thing')!);
    await until(() => !!$('[data-rdel]'));
    await click($('[data-rdel]'));
    expect($('[data-rdel]')!.textContent).toBe('Tap again to delete');
    await click($('[data-rdel]'));
    await until(() => toastMsg() === 'Reminder deleted' && !titles().includes('Old thing'));
  });

  it('Pick a date dan empty state', async () => {
    await click($('#b-addrem'));
    await until(() => !!$('#r-label'));
    await type('#r-label', 'X');
    await type('#r-date', '');
    await click($('#r-save'));
    expect(toastMsg()).toBe('Pick a date');
    await act(async () => {
      await db.reminders.clear();
    });
    await until(() => !!$a('.empty'));
    expect($a('.empty .es-t')!.textContent).toBe('Nothing to remember yet');
    expect($a('.empty .es-btn')!.textContent).toBe('New reminder');
  });
});
