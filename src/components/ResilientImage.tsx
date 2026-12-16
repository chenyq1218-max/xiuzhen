import { useState } from 'react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackGradient?: string;
  fallbackTitle?: string;
  objectPosition?: string;
}

export function ResilientImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackGradient = 'from-stone-900 via-zinc-900 to-neutral-950',
  fallbackTitle,
  objectPosition = 'object-center',
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`w-full h-full bg-gradient-to-br ${fallbackGradient} flex flex-col items-center justify-center p-4 text-center`}
      >
        <svg
          width="32"
          height="32"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.25"
          className="text-white/30 mb-2"
          aria-hidden="true"
        >
          <path d="M12 3v18M3 12h18" opacity="0.4" />
          <circle cx="12" cy="12" r="8" />
        </svg>
        {fallbackTitle && (
          <span className="text-xs tracking-wide text-white/60 font-medium">{fallbackTitle}</span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} ${objectPosition}`}
    />
  );
}
