// "Sekarang" yang diperbarui setiap `ms` (default 15 dtk, sama dengan setInterval mockup).
// Pakai di komponen kecil (countdown) agar hanya komponen itu yang render ulang.
import { useEffect, useState } from 'react';

export function useTick(ms: number = 15000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}
