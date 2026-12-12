import { afterEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Sheet } from '../Sheet';
import { SheetHeader } from '../SheetHeader';
import { Menu } from '../Menu';
import { ConfirmButton } from '../ConfirmButton';
import { Toast } from '../Toast';
import { Flame, flameLevel } from '../Flame';
import { useUi } from '../../store/uiStore';
import { toast } from '../../store/toastStore';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
let host: HTMLDivElement;
function mount(el: React.ReactNode) {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root!.render(el));
}
afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  useUi.setState({ sheet: null, menu: null, confirm: null });
  vi.useRealTimers();
});

function SheetDemo() {
  const sheet = useUi((s) => s.sheet);
  return (
    <Sheet show={!!sheet}>
      <SheetHeader title="New habit" />
    </Sheet>
  );
}

describe('Sheet', () => {
  it('open via dua rAF, tutup lewat X, dibuang setelah 420 ms', async () => {
    vi.useFakeTimers();
    mount(<SheetDemo />);
    expect(document.querySelector('.overlay')).toBeNull();
    act(() => useUi.getState().openSheet({ type: 'add' }));
    const o = document.querySelector('.overlay')!;
    expect(o.querySelector('.scrim')).not.toBeNull();
    expect(o.querySelector('.sheet')!.getAttribute('role')).toBe('dialog');
    await act(async () => {
      vi.advanceTimersByTime(50);
    });
    expect(o.classList.contains('open')).toBe(true);
    act(() => (document.querySelector('[data-close]') as HTMLButtonElement).click());
    expect(useUi.getState().sheet).toBeNull();
    expect(document.querySelector('.overlay')!.classList.contains('open')).toBe(false);
    expect(document.querySelector('.shead h3')!.textContent).toBe('New habit');
    act(() => vi.advanceTimersByTime(420));
    expect(document.querySelector('.overlay')).toBeNull();
  });
  it('Esc dan scrim menutup', () => {
    mount(<SheetDemo />);
    act(() => useUi.getState().openSheet({ type: 'add' }));
    act(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })));
    expect(useUi.getState().sheet).toBeNull();
    act(() => useUi.getState().openSheet({ type: 'add' }));
    act(() => (document.querySelector('.scrim') as HTMLElement).click());
    expect(useUi.getState().sheet).toBeNull();
  });
});

describe('Menu', () => {
  it('render item, centang, danger, klik menjalankan fn lalu tutup', () => {
    mount(<Menu />);
    const btn = document.createElement('button');
    document.body.appendChild(btn);
    const fn = vi.fn();
    act(() => useUi.getState().openMenu(btn, [{ label: 'Newest first', sel: true, fn }, { label: 'Delete', danger: true, fn: () => {} }]));
    const bs = document.querySelectorAll('.menu button');
    expect(bs.length).toBe(2);
    expect(bs[0].querySelector('.ck')).not.toBeNull();
    expect((bs[1].querySelector('span span') as HTMLElement).style.color).toBe('var(--danger)');
    act(() => (bs[0] as HTMLButtonElement).click());
    expect(fn).toHaveBeenCalled();
    expect(document.querySelector('.menu')).toBeNull();
    btn.remove();
  });
});

describe('ConfirmButton', () => {
  it('dua ketukan, reset 3 dtk', () => {
    vi.useFakeTimers();
    const ok = vi.fn();
    mount(
      <ConfirmButton confirmKey="del" className="cta danger" onConfirm={ok}>
        {(a) => (a ? 'Tap again to delete' : 'Delete habit')}
      </ConfirmButton>,
    );
    const b = host.querySelector('button')!;
    act(() => b.click());
    expect(b.textContent).toBe('Tap again to delete');
    act(() => vi.advanceTimersByTime(3000));
    expect(b.textContent).toBe('Delete habit');
    act(() => b.click());
    act(() => b.click());
    expect(ok).toHaveBeenCalledTimes(1);
    expect(b.textContent).toBe('Delete habit');
  });
});

describe('Toast & Flame', () => {
  it('toast tampil 1,9 dtk', () => {
    vi.useFakeTimers();
    mount(<Toast />);
    act(() => toast('Habit saved'));
    const t = document.getElementById('toast')!;
    expect(t.textContent).toBe('Habit saved');
    expect(t.classList.contains('show')).toBe(true);
    act(() => vi.advanceTimersByTime(1900));
    expect(t.classList.contains('show')).toBe(false);
  });
  it('level api', () => {
    expect([0, 1, 2, 3, 4, 5, 6].map(flameLevel)).toEqual([0, 0, 1, 1, 2, 2, 3]);
    mount(<Flame n={7} />);
    expect(host.querySelectorAll('.sp').length).toBe(3);
    expect(host.querySelector('svg')!.getAttribute('class')).toBe('fl lv3');
  });
});
