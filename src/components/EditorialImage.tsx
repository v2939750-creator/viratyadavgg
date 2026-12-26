import { useEffect, useState } from 'react';

interface EditorialImageProps {
  src?: string;
  alt: string;
  className?: string;
  aspectClass?: string;
  priority?: boolean;
}

export function EditorialImage({
  src,
  alt,
  className = '',
  aspectClass = '',
  priority = false,
}: EditorialImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`relative overflow-hidden bg-gradient-to-br from-[#292929] via-[#181818] to-[#101010] flex flex-col items-center justify-center text-[#F5F1E8] p-6 select-none ${aspectClass} ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="border border-[#B49A68]/30 px-4 py-3 text-center">
          <p className="font-display text-xl tracking-[0.25em] text-[#F5F1E8]">ZEVRN</p>
          <p className="mt-1 text-[11px] tracking-[0.18em] uppercase text-[#B49A68] line-clamp-2 max-w-[180px]">
            {alt}
          </p>
        </div>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => setFailed(true)}
      className={`${className}`}
    />
  );
}
