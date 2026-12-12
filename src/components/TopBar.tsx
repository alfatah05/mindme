// TopBar: halaman mendeklarasikan isi header renderTop() mockup (judul, sub, aksi, avatar).
// Tidak merender DOM sendiri: isinya didaftarkan ke headerStore dan dirender oleh <HeaderBar/> yang persisten
// (lihat components/HeaderBar.tsx), agar avatar/pill/judul tidak dipasang ulang dan bisa beranimasi saat pindah halaman.
import { useContext, useId, useLayoutEffect, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Icon } from './Icon';
import { SlotContext, useHeader } from '../store/headerStore';

export interface TopButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  id: string;
  icon: string;
  label: string;
}

/** ib(id,icon,label,x) mockup: tombol ikon 22/2.1 di dalam .apill. */
export function TopButton({ id, icon, label, ...rest }: TopButtonProps) {
  return (
    <button id={id} aria-label={label} {...rest}>
      <Icon name={icon} size={22} strokeWidth={2.1} />
    </button>
  );
}

export interface TopBarProps {
  title: string;
  /** sub halaman/folder: tombol kembali pill, tanpa tombol More */
  sub?: boolean;
  /** tombol aksi (TopButton) sebelum tombol More */
  actions?: ReactNode;
  /** false di Profile, Edit profile, editor note */
  avatar?: boolean;
}

export function TopBar({ title, sub = false, actions, avatar = true }: TopBarProps) {
  const slot = useContext(SlotContext);
  const owner = useId();
  // Setiap render halaman memperbarui isi header (aksi bisa berubah, mis. aria-pressed pin).
  useLayoutEffect(() => {
    useHeader.getState().put(slot, owner, { title, sub, actions, avatar });
  });
  useLayoutEffect(() => () => useHeader.getState().drop(slot, owner), [slot, owner]);
  return null;
}
