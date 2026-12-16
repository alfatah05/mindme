// Empty state bersama: ikon, judul, teks, tombol aksi (lebar seragam), tombol Restore di bawahnya.
import { Icon } from './Icon';
import { useUi } from '../store/uiStore';

export interface EmptyStateProps {
  icon: string;
  color: string;
  title: string;
  text: string;
  action: string;
  onAction: () => void;
  /** Tampilkan tombol Restore (default true). */
  restore?: boolean;
}

export function EmptyState({ icon, color, title, text, action, onAction, restore = true }: EmptyStateProps) {
  const openRestore = () => useUi.getState().openSheet({ type: 'restore' });
  return (
    <div className="empty es">
      <div className="es-ico" style={{ ['--c' as string]: color }}>
        <Icon name={icon} size={32} strokeWidth={1.8} />
      </div>
      <h3 className="es-t">{title}</h3>
      <p className="es-p">{text}</p>
      <div className="es-actions">
        <button type="button" className="es-btn" onClick={onAction}>
          <Icon name="plus" size={18} strokeWidth={2.4} />
          {action}
        </button>
        {restore ? (
          <button type="button" className="es-btn es-btn-restore" onClick={openRestore}>
            Restore
          </button>
        ) : null}
      </div>
    </div>
  );
}
