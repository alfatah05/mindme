import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { db } from '../../../db/db';
import { seedDatabase } from '../../../db/seed';
import { AppShell } from '../../../app/AppShell';
import { useUi } from '../../../store/uiStore';
import { useToastStore } from '../../../store/toastStore';
import { exportData } from '../../../repo/dataRepo';
import * as profileRepo from '../../../repo/profileRepo';
import * as settingsRepo from '../../../repo/settingsRepo';
import { today as T } from '../../../domain/dates';
import { profileStats } from '../ProfilePage';

if (!Element.prototype.scrollTo)
  Element.prototype.scrollTo = function () {} as typeof Element.prototype.scrollTo;
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
let host: HTMLDivElement;
async function until(fn: () => boolean | Promise<boolean>, ms = 2000) {
  const t0 = Date.now();
  while (!(await fn())) {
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
    (el as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
};
const toastMsg = () => useToastStore.getState().msg;

async function mount(hash: string, ready: string) {
  window.location.hash = hash;
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  await act(async () =>
    root!.render(
      <HashRouter>
        <AppShell />
      </HashRouter>,
    ),
  );
  await until(() => !!$(ready));
}

beforeEach(async () => {
  await db.transaction('rw', db.allTables, async () => {
    await Promise.all(db.allTables.map((t) => t.clear()));
  });
  await seedDatabase(db, new Date());
  useUi.setState({ sheet: null, menu: null, intro: true, confirm: null, from: 'habits', editFrom: null });
});
afterEach(() => {
  act(() => root?.unmount());
  host.remove();
});

describe('Profile', () => {
  it('statistik, heatmap 154 sel, 3 habit teratas, body.prof', async () => {
    await mount('#/profile', '.prf');
    const S = await exportData();
    const st = profileStats(S.habits, T());
    expect($('.prf h2')!.textContent).toBe('My habits');
    expect($$('.fxg b').map((b) => b.textContent)).toEqual([
      st.tot.toLocaleString('en-US'),
      String(st.perfect),
      st.last30 + '%',
      String(st.best),
    ]);
    expect($$('.fxm i').length).toBe(154);
    expect($$('.fxr').length).toBe(3);
    expect($('.fxs strong')!.textContent).toBe(String(st.rows[0].s));
    expect(document.body.classList.contains('prof')).toBe(true);
    expect(document.body.style.getPropertyValue('--pc')).toBe(st.rows[0].h.color);
    await click($('#b-editprof'));
    await until(() => !!$('#p-name'));
    await click($('#b-back'));
    await until(() => !!$('.prf'));
  });

  it('Edit profile: nama tersimpan saat mengetik, maks 28', async () => {
    await mount('#/more/edit-profile', '#p-name');
    const inp = $('#p-name') as HTMLInputElement;
    expect(inp.maxLength).toBe(28);
    expect($('#p-rm')).toBeNull();
    await act(async () => {
      inp.value = 'Azzam';
      inp.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await until(async () => (await profileRepo.get()).name === 'Azzam');
    await click($('#b-back'));
    await until(() => !!$('[data-go="editprofile"]'));
  });
});

describe('More', () => {
  it('toggle, copy, reset, delete all', async () => {
    await mount('#/more', '[data-s="reminder"]');
    const before = (await settingsRepo.get()).reminder;
    await click($('[data-s="reminder"]'));
    await until(async () => (await settingsRepo.get()).reminder === !before);
    await until(() => $('[data-s="reminder"] .sw')!.classList.contains('on') === !before);

    const writeText = vi.fn(async () => {});
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    await click($('[data-a="export"]'));
    await until(() => toastMsg() === 'Data copied');

    await profileRepo.update({ name: 'X' });
    await click($('[data-a="wipe"]'));
    expect($('[data-a="wipe"]')!.textContent).toBe('Tap again to delete everything');
    await click($('[data-a="wipe"]'));
    await until(() => toastMsg() === 'All habits deleted');
    expect((await exportData()).habits.length).toBe(0);
    expect((await profileRepo.get()).name).toBe('X');

    await click($('[data-a="reset"]'));
    expect($('[data-a="reset"]')!.textContent).toBe('Tap again to reset');
    await click($('[data-a="reset"]'));
    await until(() => toastMsg() === 'Sample data restored');
    const S = await exportData();
    expect(S.habits.length).toBeGreaterThan(0);
    expect(S.profile.name).toBe('');
    expect($('.foot')!.textContent).toBe('MindMe prototype · data stays in this browser');
  });
});
