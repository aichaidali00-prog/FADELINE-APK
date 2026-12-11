import React, { useState } from 'react';
import { Scissors } from 'lucide-react';

interface AvatarProps {
  src?: string;
  alt: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  rounded?: 'full' | 'xl' | '2xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  xs: 'w-7 h-7 text-[10px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-14 h-14 text-base',
  xl: 'w-20 h-20 text-lg',
};

export const Avatar: React.FC<AvatarProps> = ({
  src,
  alt,
  size = 'md',
  rounded = 'full',
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  const initials = alt
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  const radiusClass =
    rounded === 'full' ? 'rounded-full' : rounded === 'xl' ? 'rounded-xl' : 'rounded-2xl';

  // Slightly zoom barber_team_1 image to crop out its subtle white frame margin cleanly
  const needsCropZoom = src?.includes('barber_team_1');

  if (!src || failed) {
    return (
      <div
        className={`${SIZE_CLASSES[size]} ${radiusClass} shrink-0 flex items-center justify-center bg-gradient-to-br from-[#D4AF37]/25 to-[#181B20] dark:to-[#262A33] border border-[#D4AF37]/30 text-[#B5891E] dark:text-[#D4AF37] font-semibold select-none ${className}`}
        aria-label={alt}
      >
        {initials || <Scissors className="w-4 h-4" />}
      </div>
    );
  }

  return (
    <div
      className={`${SIZE_CLASSES[size]} ${radiusClass} shrink-0 overflow-hidden bg-zinc-200 dark:bg-[#181B20] border border-black/10 dark:border-[#262A33] ${className}`}
    >
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover ${needsCropZoom ? 'scale-[1.22]' : ''}`}
      />
    </div>
  );
};
