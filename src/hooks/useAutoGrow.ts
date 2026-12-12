// Auto-grow textarea = grow(el) mockup: tinggi auto → scrollHeight, scrollTop #main dipertahankan.
import { useLayoutEffect, type RefObject } from 'react';

export function grow(el: HTMLTextAreaElement | null): void {
  if (!el) return;
  const m = document.getElementById('main');
  const y = m ? m.scrollTop : 0;
  el.style.height = 'auto';
  el.style.height = el.scrollHeight + 'px';
  if (m) m.scrollTop = y;
}

/** Jalankan grow setiap `value` berubah (dan saat mount). */
export function useAutoGrow(ref: RefObject<HTMLTextAreaElement>, value: string): void {
  useLayoutEffect(() => {
    grow(ref.current);
  }, [ref, value]);
}
