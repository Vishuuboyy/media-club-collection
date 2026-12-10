import { useState } from 'react';

interface CreatorAvatarProps {
  name: string;
  avatarUrl?: string | null;
  size?: 'sm' | 'md' | 'lg';
}

const ACCENTS = [
  'from-[#E51923]/40 to-[#2C040A] text-[#FFF6F7] border-[#FF5E67]/45',
  'from-[#FF6B73]/25 to-[#2A0409] text-[#FFF6F7] border-[#FFF6F7]/25',
  'from-[#9E0E1A]/45 to-[#240308] text-[#FFF6F7] border-[#FF545E]/40',
  'from-[#580812] to-[#240308] text-[#FFF6F7] border-[#FFF6F7]/22',
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'MC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function CreatorAvatar({ name, avatarUrl, size = 'md' }: CreatorAvatarProps) {
  const [failed, setFailed] = useState(false);

  const sizeClass =
    size === 'sm'
      ? 'w-8 h-8 text-xs rounded-lg'
      : size === 'lg'
        ? 'w-20 h-20 text-2xl rounded-2xl'
        : 'w-12 h-12 text-sm rounded-xl';

  if (avatarUrl && !failed) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${sizeClass} object-cover border border-[#FFF6F7]/22 shadow-md shadow-black/40 shrink-0`}
      />
    );
  }

  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) % ACCENTS.length;
  }
  const palette = ACCENTS[Math.abs(hash) % ACCENTS.length];

  return (
    <div
      className={`${sizeClass} bg-gradient-to-br ${palette} border flex items-center justify-center font-display font-semibold tracking-tight shrink-0`}
      aria-label={name}
    >
      {getInitials(name)}
    </div>
  );
}
