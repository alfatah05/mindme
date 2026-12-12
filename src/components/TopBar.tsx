// Header renderTop() mockup: header.top > .tl (h1.ttl atau tombol kembali .tback) + .tr (.apill aksi + avatar).
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Icon } from './Icon';
import { Avatar } from './Avatar';
import { useNav } from '../app/routes';
import { useAppData } from '../hooks/useAppData';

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
  const nav = useNav();
  const data = useAppData();
  const p = data?.profile;
  const hasActs = !!actions || !sub;
  return (
    <header className="top">
      <div className="tl">
        {sub ? (
          <button className="tback" id="b-back" aria-label="Back" onClick={nav.back}>
            <Icon name="left" size={14} strokeWidth={2.6} />
            <span className="ttl">{title}</span>
          </button>
        ) : (
          <h1 className="ttl">{title}</h1>
        )}
      </div>
      <div className="tr">
        {hasActs && (
          <div className="apill">
            {actions}
            {!sub && <TopButton id="b-gomore" icon="more" label="More" onClick={() => nav.go('more')} />}
          </div>
        )}
        {avatar && <Avatar id="b-prof" aria-label="Profile" img={p?.img} name={p?.name} onClick={() => nav.go('profile')} />}
      </div>
    </header>
  );
}
