// Popover .menu mockup: di body, top = bawah pemicu + 8, rata kanan dengan pemicu (dijepit 12px dari tepi layar).
// Klik item: tutup lalu jalankan fn. Klik di mana saja / Esc: tutup.
import { useLayoutEffect, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './Icon';
import { useUi } from '../store/uiStore';
import { useEscape } from '../hooks/useEscape';

export function Menu() {
  const menu = useUi((s) => s.menu);
  const closeMenu = useUi((s) => s.closeMenu);
  const ref = useRef<HTMLDivElement>(null);

  useEscape(closeMenu, !!menu);

  useLayoutEffect(() => {
    const m = ref.current;
    if (!m || !menu) return;
    const w = m.offsetWidth;
    m.style.top = menu.anchor.bottom + 8 + 'px';
    m.style.left = Math.max(12, Math.min(window.innerWidth - w - 12, menu.anchor.right - w)) + 'px';
  }, [menu]);

  // Klik berikutnya di dokumen menutup menu (setTimeout 0 seperti mockup agar klik pembuka tidak ikut menutup).
  useEffect(() => {
    if (!menu) return;
    const close = () => useUi.getState().closeMenu();
    const t = setTimeout(() => document.addEventListener('click', close, { once: true }), 0);
    return () => {
      clearTimeout(t);
      document.removeEventListener('click', close);
    };
  }, [menu]);

  if (!menu) return null;
  return createPortal(
    <div className="menu" ref={ref} key={menu.seq}>
      {menu.items.map((it, i) => (
        <button
          key={i}
          data-i={i}
          onClick={() => {
            closeMenu();
            it.fn();
          }}
        >
          <span>{it.danger ? <span style={{ color: 'var(--danger)' }}>{it.label}</span> : it.label}</span>
          {it.sel && (
            <span className="ck">
              <Icon name="check" size={18} strokeWidth={2.4} />
            </span>
          )}
        </button>
      ))}
    </div>,
    document.body,
  );
}
