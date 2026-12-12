// Header persisten: setiap halaman mendaftarkan isi header (judul, sub, aksi, avatar) lewat <TopBar/>,
// lalu satu <HeaderBar/> di AppShell merender header untuk slot halaman yang aktif. Avatar, pill, dan judul
// tidak pernah dipasang ulang saat pindah halaman, sehingga bisa beranimasi (tanpa kedip).
import { createContext, type ReactNode } from 'react';
import { create } from 'zustand';

export interface HeaderProps {
  title: string;
  sub: boolean;
  actions?: ReactNode;
  avatar: boolean;
}

interface Entry extends HeaderProps {
  owner: string;
}

interface HeaderState {
  entries: Record<string, Entry>;
  put: (slot: string, owner: string, p: HeaderProps) => void;
  drop: (slot: string, owner: string) => void;
}

export const useHeader = create<HeaderState>((set) => ({
  entries: {},
  put: (slot, owner, p) => set((s) => ({ entries: { ...s.entries, [slot]: { ...p, owner } } })),
  drop: (slot, owner) =>
    set((s) => {
      if (s.entries[slot]?.owner !== owner) return s;
      const next = { ...s.entries };
      delete next[slot];
      return { entries: next };
    }),
}));

/** Kunci slot halaman tempat komponen dirender (diisi AppShell). */
export const SlotContext = createContext<string>('s0');
