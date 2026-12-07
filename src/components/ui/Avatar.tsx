import { useState } from 'react';
import { avatarAttributes } from '../../lib/avatar-colors';
import './Avatar.css';

type AvatarProps = {
  name: string;
  identity: string;
  src?: string | null;
  className?: string;
};

export function Avatar({ name, identity, src, className }: AvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string>();
  const photo = src && src !== failedSrc ? src : undefined;
  const initial = Array.from(name.trim())[0] ?? '?';

  return <span className={className ? `ssx-avatar ${className}` : 'ssx-avatar'} aria-hidden="true"
    {...(photo ? {} : avatarAttributes(identity))}>
    {photo ? <img src={photo} alt="" onError={() => setFailedSrc(photo)} /> : initial}
  </span>;
}
