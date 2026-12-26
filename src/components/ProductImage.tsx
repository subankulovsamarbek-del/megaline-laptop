import React, { useState } from 'react';
import { Laptop } from 'lucide-react';

interface ProductImageProps {
  src: string;
  alt: string;
  title: string;
  className?: string;
  /** Load right away (for the first screen); other photos wait until they are near the screen. */
  eager?: boolean;
}

export function ProductImage({ src, alt, title, className = '', eager = false }: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-white/5 text-white/60 p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Laptop className="w-10 h-10 stroke-[1.5] text-white/60 mb-2" />
        <span className="font-display text-sm font-semibold text-white">{title}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
