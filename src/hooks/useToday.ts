// Hari ini (tengah malam lokal). Berganti tepat setelah tengah malam dan saat tab/app kembali terlihat.
import { useEffect, useState } from 'react';
import { mid, tk } from '../domain/dates';

export function useToday(): Date {
  const [day, setDay] = useState(() => mid(new Date()));

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const refresh = () => {
      const t = mid(new Date());
      setDay((cur) => (tk(cur) === tk(t) ? cur : t));
    };
    const schedule = () => {
      const now = new Date();
      const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1);
      timer = setTimeout(() => {
        refresh();
        schedule();
      }, next.getTime() - now.getTime());
    };
    const onVis = () => {
      if (!document.hidden) {
        refresh();
        clearTimeout(timer);
        schedule();
      }
    };
    schedule();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  return day;
}
