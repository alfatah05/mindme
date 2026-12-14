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
import { today as T, tk } from '../../../domain/dates';
import { recapSummaryText, recapYear } from '../../../domain/recap';
import { moodRecapYear } from '../../../domain/mood';
import { recapReadout } from '../RecapPage';
import { moodReadout } from '../MoodRecap';

if (!Element.prototype.scrollTo)
  Element.prototype.scrollTo = function () {} as typeof Element.prototype.scrollTo;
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
const $ = (s: string) => document.querySelector(s) as HTMLElement | null;
const $$ = (s: string) => Array.from(document.querySelectorAll(s)) as HTMLElement[];
const click = async (el: Element | null) => {
  await act(async () => {
    (el as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
};

beforeEach(async () => {
  await db.transaction('rw', db.allTables, async () => {
    await Promise.all(db.allTables.map((t) => t.clear()));
  });
  await seedDatabase(db, new Date());
  useUi.setState({ year: T().getFullYear(), sheet: null, menu: null, intro: true });
  window.location.hash = '#/more/recap';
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
  await until(() => !!$('#rg'));
});
afterEach(() => {
  act(() => root?.unmount());
  host.remove();
});

describe('Recap', () => {
  it('tahun ini: grid, tile, mood, readout', async () => {
    const S = await exportData();
    const t = T();
    const y = t.getFullYear();
    const R = recapYear(S.habits, y, t);
    expect($$('#rg .c').length).toBe(R.cells.length);
    expect($$('#rg .c.fut').length).toBe(R.cells.filter((c) => c.fut).length);
    expect($('#b-yn')!.hasAttribute('disabled')).toBe(true);
    expect($('#b-yn')!.style.opacity).toBe('0.35');
    const big = $$('section .tile .big').map((e) => e.textContent);
    expect(big.slice(0, 3)).toEqual([String(R.total), String(R.perfect), String(R.best)]);
    expect($$('section .ringbox span')[0].textContent).toBe(Math.round(R.avg) + '%');
    const M = moodRecapYear(S.mood, y, t);
    expect(big[3]).toBe(M.n ? M.avg.toFixed(1) : '\u2013');
    expect(big[4]).toBe(String(M.n));
    expect($$('#mg .c').length).toBe(M.cells.length);
    expect($$('.row .pc').slice(0, M.rows.length).map((e) => e.textContent)).toEqual(M.rows.map((r) => String(r.count)));
    expect($$('.legend').length).toBe(2);

    const k = tk(t);
    await click($(`#rg [data-d="${k}"]`));
    expect($('#rr')!.textContent).toBe(recapReadout(S.habits, k, t));
    await click($(`#mg [data-md="${k}"]`));
    const rd = moodReadout(S.mood, k);
    expect($('#mr')!.textContent).toBe(
      rd.name ? rd.date + ' · ' + rd.name + rd.tags : rd.date + ' · No entry',
    );
  });

  it('tahun lalu dan Share summary', async () => {
    const writeText = vi.fn(async () => {});
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    await click($('#b-yp'));
    const S = await exportData();
    const t = T();
    const y = t.getFullYear() - 1;
    await until(() => $$('#rg .c.fut').length === 0);
    expect($('#b-yn')!.hasAttribute('disabled')).toBe(false);
    const R = recapYear(S.habits, y, t);
    expect($$('section .tile .big')[0].textContent).toBe(String(R.total));
    await click($('#b-share'));
    await until(() => useToastStore.getState().msg === 'Summary copied');
    expect(writeText).toHaveBeenCalledWith(recapSummaryText(y, R.total, R.avg, R.perfect));
    await click($('#b-yn'));
    await until(() => $('#b-yn')!.hasAttribute('disabled'));
  });
});
