// Avatar mockup: foto (background-image) / inisial huruf besar dalam <b> / ikon user.
import type { ButtonHTMLAttributes } from 'react';
import { Icon } from './Icon';

export interface AvatarProps extends Omit<ButtonHTMLAttributes<HTMLElement>, 'style'> {
  img?: string;
  name?: string;
  /** class "big" (Profile/Edit profile), ikon 44/1.8 */
  big?: boolean;
  /** 'span' untuk avatar non-interaktif di Profile */
  as?: 'button' | 'span';
}

export function Avatar({ img, name, big, as = 'button', className, ...rest }: AvatarProps) {
  const n = (name || '').trim();
  const cls = 'avatar' + (big ? ' big' : '') + (className ? ' ' + className : '');
  const style = img ? { backgroundImage: 'url(' + img + ')' } : undefined;
  const inner = img ? null : n ? <b>{n[0].toUpperCase()}</b> : big ? <Icon name="user" size={44} strokeWidth={1.8} /> : <Icon name="user" size={22} strokeWidth={2} />;
  if (as === 'span')
    return (
      <span className={cls} style={style} {...rest}>
        {inner}
      </span>
    );
  return (
    <button className={cls} style={style} {...rest}>
      {inner}
    </button>
  );
}
