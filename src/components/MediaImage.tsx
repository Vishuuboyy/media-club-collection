import { useState } from 'react';
import { Film, Image as ImageIcon } from 'lucide-react';

interface MediaImageProps {
  src: string | null | undefined;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  isVideo?: boolean;
}

export function MediaImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackTitle,
  isVideo = false,
}: MediaImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2.5 bg-gradient-to-br from-[#3D0610] via-[#260309] to-[#160205] text-[#DFB4BA] p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        {isVideo ? (
          <Film className="w-7 h-7 text-[#FF5E67]" />
        ) : (
          <ImageIcon className="w-7 h-7 text-[#FFF6F7]/75" />
        )}
        <span className="font-display text-sm font-medium text-[#FFF6F7] max-w-[20ch] line-clamp-2">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
