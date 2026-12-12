import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { db } from '../../../db/db';
import { seedDatabase } from '../../../db/seed';
import { AppShell } from '../../../app/AppShell';
import { useUi } from '../../../store/uiStore';
import { exportData } from '../../../repo/dataRepo';
import { today as T } from '../../../domain/dates';
import { avgRange, byHabit, periodFor, points, rateNote, sumRange } from '../../../domain/analyze';
import { pointLabel } from '../AnalyzePage';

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
  useUi.setState({ range: 'week', off: 0, sel: null, sheet: null, menu: null, intro: true });
  window.location.hash = '#/more/analyze';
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
  await until(() => !!$('#chips'));
});
afterEach(() => {
  act(() => root?.unmount());
  host.remove();
});

describe('Analyze', () => {
  it('week: chip, tile, by habit sesuai rumus domain', async () => {
    const S = await exportData();
    const t = T();
    const p = periodFor('week', 0, t);
    const chips = $$('.chip');
    expect(chips.length).toBe(4);
    expect(chips[3].classList.contains('sel')).toBe(true);
    expect(chips[3].textContent).toBe(p.label);
    expect($('#readout')!.textContent).toBe('Tap a point for details');
    const avg = avgRange(S.habits, p, t) * 100;
    expect($('.ringbox span')!.textContent).toBe(Math.round(avg) + '%');
    expect($$('.tile .note')[0].textContent).toBe(rateNote(avg));
    expect($('.tile .big')!.textContent).toBe(String(sumRange(S.habits, p, t)));
    expect($$('.tile .note')[1].textContent).toBe(
      'Last period: ' + sumRange(S.habits, periodFor('week', 1, t), t),
    );
    const rows = byHabit(S.habits, p, t);
    expect($$('.row .pc').map((e) => e.textContent)).toEqual(rows.map((x) => x.pc + '%'));
    expect($$('.row .bar.g').length).toBe(S.habits.length);
    expect($('path.line')!.classList.contains('draw')).toBe(true);
    const nPts = points(S.habits, p, 'week', t).filter((v) => v !== null).length;
    expect($$('circle.hit').length).toBe(nPts);
    expect($$('#chart text').length).toBe(5 + 7);
  });

  it('ketuk titik: readout, titik membesar, tanpa draw ulang', async () => {
    const S = await exportData();
    const t = T();
    const p = periodFor('week', 0, t);
    const pts = points(S.habits, p, 'week', t);
    const hit = $$('circle.hit')[0];
    const i = +hit.getAttribute('data-i')!;
    await click(hit);
    expect($('#readout')!.textContent).toBe(
      pointLabel(i, p, 'week') + ' · ' + Math.round(pts[i]!) + '% of habits done',
    );
    const big = $$('#chart circle:not(.hit)').filter((c) => c.getAttribute('r') === '7');
    expect(big.length).toBe(1);
    expect($('path.line')!.classList.contains('draw')).toBe(false);
  });

  it('menu Month/Year mengatur ulang periode, chip 4/2', async () => {
    await click($('#b-range'));
    await until(() => !!$('.menu'));
    expect($$('.menu button').map((b) => b.textContent)).toEqual(['Week', 'Month', 'Year']);
    expect($$('.menu button')[0].querySelector('.ck')).not.toBeNull();
    await click($$('.menu button')[1]);
    await until(
      () => $$('.chip').length === 4 && $$('.chip')[3].textContent === periodFor('month', 0, T()).label,
    );
    await click($$('.chip')[1]);
    expect(useUi.getState().off).toBe(2);
    expect($$('.chip')[1].classList.contains('sel')).toBe(true);
    await click($('#b-range'));
    await until(() => !!$('.menu'));
    await click($$('.menu button')[2]);
    await until(() => $$('.chip').length === 2);
    expect(useUi.getState().off).toBe(0);
    expect($$('.chip')[1].textContent).toBe(String(T().getFullYear()));
    expect($$('#chart text').length).toBe(5 + 12);
  });
});
