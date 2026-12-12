// Pola dua ketukan mockup: ketukan pertama → ui.confirm = key (batal otomatis 3 dtk), ketukan kedua → onConfirm.
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { useUi, type ConfirmKey } from '../store/uiStore';

export interface ConfirmButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'onClick'> {
  confirmKey: Exclude<ConfirmKey, null>;
  onConfirm: () => void;
  /** isi tombol; armed = sedang menunggu ketukan kedua */
  children: (armed: boolean) => ReactNode;
}

export function ConfirmButton({ confirmKey, onConfirm, children, ...rest }: ConfirmButtonProps) {
  const armed = useUi((s) => s.confirm === confirmKey);
  return (
    <button
      {...rest}
      onClick={() => {
        const ui = useUi.getState();
        if (ui.confirm === confirmKey) {
          ui.clearConfirm();
          onConfirm();
        } else ui.askConfirm(confirmKey);
      }}
    >
      {children(armed)}
    </button>
  );
}
