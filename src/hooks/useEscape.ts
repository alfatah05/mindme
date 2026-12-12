// Panggil handler saat tombol Escape ditekan (sheet dan menu).
import { useEffect, useRef } from 'react';

export function useEscape(handler: () => void, active: boolean = true): void {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') ref.current();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [active]);
}
