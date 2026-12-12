import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { db } from '../../../db/db';
import { seedDatabase } from '../../../db/seed';
import { AppShell } from '../../../app/AppShell';
import { useUi } from '../../../store/uiStore';
import { useToastStore } from '../../../store/toastStore';
import { today as T, tk } from '../../../domain/dates';
import { dialHTML } from '../MoodDial';
import { moodDate } from '../MoodPage';

if (!Element.prototype.scrollTo) Element.prototype.scrollTo = function () {} as typeof Element.prototype.scrollTo;
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// reduced motion: glide langsung (tanpa requestAnimationFrame)
window.matchMedia = ((q: string) => ({ matches: q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;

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
const $ = (s: string) => document.querySelector(s) as HTMLElement | null;
const $$ = (s: string) => Array.from(document.querySelectorAll(s)) as HTMLElement[];
const click = async (el: Element | null) => {
  await act(async () => {
    (el as HTMLElement).click();
  });
};
const key = async (k: string) => {
  await act(async () => {
    $('.dial')!.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
  });
};
const toastMsg = () => useToastStore.getState().msg;

beforeEach(async () => {
  await db.transaction('rw', db.allTables, async () => {
    await Promise.all(db.allTables.map((t) => t.clear()));
  });
  await seedDatabase(db, new Date());
  useUi.setState({ mx: null, pop: null, sheet: null, menu: null, intro: true });
  window.location.hash = '#/mood';
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  await act(async () => root!.render(<HashRouter><AppShell /></HashRouter>));
  await until(() => !!$('.mname') && $('.mname')!.textContent !== '');
});
afterEach(() => {
  act(() => root?.unmount());
  host.remove();
});

describe('Mood', () => {
  it('awal: Okay, Continue, dial aria, minggu ini', () => {
    expect($('.mname')!.textContent).toBe('Okay');
    expect($('#m-go')!.textContent).toBe('Continue');
    expect($('.dial')!.getAttribute('aria-valuenow')).toBe('3');
    expect($('.dial')!.getAttribute('aria-valuetext')).toBe('Okay');
    const probe = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    probe.innerHTML = dialHTML(3);
    expect($('.dial')!.innerHTML).toBe(probe.innerHTML);
    expect($$('.dial line').length).toBe(33);
    expect($('.mp')!.style.getPropertyValue('--c')).toBe('rgb(255,198,26)');
    expect($('.mmouth')!.getAttribute('d')).toBe('M36 65 Q50 65 64 65');
    expect($$('.wd').length).toBe(7);
    expect($$('.wc.tdy').length).toBe(1);
    expect($('.mtags')).toBeNull();
    expect($('.mdate')!.textContent).toBe(moodDate(new Date()));
  });

  it('Continue menyimpan, tag dipertahankan saat ganti nilai, nilai sama = Clear', async () => {
    await key('ArrowRight');
    expect($('.mname')!.textContent).toBe('Good');
    await click($('#m-go'));
    await until(() => !!$('.mtags'));
    expect(toastMsg()).toBe('Feeling good today');
    expect($('.mtags')!.classList.contains('rv')).toBe(true);
    expect($('.mface')!.classList.contains('pop')).toBe(true);
    expect($('#m-go')!.textContent).toBe('Clear mood');
    expect($('#m-go')!.classList.contains('clr')).toBe(true);
    expect($('.wc.tdy.on')).not.toBeNull();
    await click($('[data-tag="Calm"]'));
    await until(() => !!$('[data-tag="Calm"].sel'));
    await key('ArrowLeft');
    await key('ArrowLeft');
    expect($('.mname')!.textContent).toBe('Bad');
    expect($('#m-go')!.textContent).toBe('Continue');
    await click($('#m-go'));
    await until(() => toastMsg() === 'Feeling bad today');
    expect((await db.mood.get(tk(T())))).toEqual({ date: tk(T()), v: 2, tags: ['Calm'] });
    await click($('#m-go'));
    await until(() => !$('.mtags'));
    expect(toastMsg()).toBe('Mood cleared');
    expect(await db.mood.get(tk(T()))).toBeUndefined();
    expect($('.mname')!.textContent).toBe('Bad');
  });

  it('dial dijepit 1..5', async () => {
    for (let i = 0; i < 4; i++) await key('ArrowDown');
    expect($('.mname')!.textContent).toBe('Awful');
    for (let i = 0; i < 6; i++) await key('ArrowUp');
    expect($('.mname')!.textContent).toBe('Great');
  });
});
