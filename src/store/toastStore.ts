// Toast global (mockup toast()): teks diganti, class show 1,9 dtk, timer di-reset tiap pesan.
import { create } from 'zustand';

interface ToastState {
  msg: string;
  show: boolean;
  /** naik setiap toast() agar komponen bisa bereaksi walau teks sama */
  seq: number;
}

export const useToastStore = create<ToastState>(() => ({ msg: '', show: false, seq: 0 }));

let timer: ReturnType<typeof setTimeout> | undefined;

/** Tampilkan pesan 1,9 dtk. Bisa dipanggil dari mana saja (bukan hook). */
export function toast(msg: string): void {
  useToastStore.setState((s) => ({ msg, show: true, seq: s.seq + 1 }));
  clearTimeout(timer);
  timer = setTimeout(() => useToastStore.setState({ show: false }), 1900);
}
