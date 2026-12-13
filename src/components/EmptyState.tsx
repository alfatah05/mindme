// Empty state bersama: ikon berwarna, judul, teks ajakan, dan tombol aksi (latar gelap seperti card, label + ikon putih).
import { Icon } from './Icon';

export interface EmptyStateProps {
  /** Kunci ikon di iconPaths.ts. */
  icon: string;
  /** Warna aksen ikon. */
  color: string;
  title: string;
  text: string;
  /** Label tombol. */
  action: string;
  onAction: () => void;
}

export function EmptyState({ icon, color, title, text, action, onAction }: EmptyStateProps) {
  return (
    <div className="empty es">
      <div className="es-ico" style={{ ['--c' as string]: color }}>
        <Icon name={icon} size={32} strokeWidth={1.8} />
      </div>
      <h3 className="es-t">{title}</h3>
      <p className="es-p">{text}</p>
      <button type="button" className="es-btn" onClick={onAction}>
        <Icon name="plus" size={18} strokeWidth={2.4} />
        {action}
      </button>
    </div>
  );
}
