import React, { useEffect, useState } from 'react';
import { Laptop } from 'lucide-react';

interface ProductImageProps {
  src: string;
  alt: string;
  title: string;
  className?: string;
  /** Load right away (for the first screen); other photos wait until they are near the screen. */
  eager?: boolean;
}

/** Waits before asking again for a photo that did not load (weak connection or a busy server). */
const RETRY_DELAYS = [1500, 5000];

export function ProductImage({ src, alt, title, className = '', eager = false }: ProductImageProps) {
  const [attempt, setAttempt] = useState(0);
  const [broken, setBroken] = useState(false);
  const failed = broken && attempt >= RETRY_DELAYS.length;

  useEffect(() => {
    setAttempt(0);
    setBroken(false);
  }, [src]);

  useEffect(() => {
    if (!broken || attempt >= RETRY_DELAYS.length) return;
    const timer = window.setTimeout(() => {
      setBroken(false);
      setAttempt((n) => n + 1);
    }, RETRY_DELAYS[attempt]);
    return () => window.clearTimeout(timer);
  }, [broken, attempt]);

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
      key={attempt}
      src={attempt === 0 ? src : `${src}${src.includes('?') ? '&' : '?'}retry=${attempt}`}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setBroken(true)}
      className={className}
    />
  );
}
