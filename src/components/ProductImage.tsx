import React, { useState } from 'react';
import { Laptop } from 'lucide-react';

interface ProductImageProps {
  src: string;
  alt: string;
  title: string;
  className?: string;
}

export function ProductImage({ src, alt, title, className = '' }: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EFEFE9] text-[#575D68] p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Laptop className="w-10 h-10 stroke-[1.5] text-[#111317]/60 mb-2" />
        <span className="font-display text-sm font-semibold text-[#111317]">{title}</span>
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
