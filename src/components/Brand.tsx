import { useEffect, useRef, useState, type SyntheticEvent } from 'react';
import type { Settings } from '../types';
import { cn } from '../lib/format';
import { assetUrl } from '../lib/url';

function FallbackEmblem() {
  return (
    <svg viewBox="0 0 64 64" role="img" aria-label="Lambang masjid">
      <defs>
        <linearGradient id="emblem-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1444b4" />
          <stop offset="1" stopColor="#082566" />
        </linearGradient>
        <linearGradient id="emblem-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f8d275" />
          <stop offset="1" stopColor="#d99a16" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="31" fill="url(#emblem-bg)" />
      <circle cx="32" cy="32" r="28.2" fill="none" stroke="url(#emblem-gold)" strokeWidth="1.1" />
      <circle cx="32" cy="32" r="25.2" fill="none" stroke="url(#emblem-gold)" strokeWidth="0.5" opacity="0.65" />
      <path d="M32 5.8 L36 11.5 L32 15.2 L28 11.5 Z" fill="url(#emblem-gold)" opacity="0.9" />
      <path d="M17 47V35.5h6.2V28h2.1v19.7M40.8 47.7V28h2.1v7.5H49V47" fill="none" stroke="url(#emblem-gold)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M25.2 47V36.5c0-5.8 3.1-9.1 6.8-12 3.7 2.9 6.8 6.2 6.8 12V47" fill="url(#emblem-gold)" opacity="0.95" />
      <path d="M28.6 47v-8.2c0-2.8 1.6-4.4 3.4-6.3 1.8 1.9 3.4 3.5 3.4 6.3V47" fill="#0b318f" />
      <path d="M15 47.2h34" stroke="url(#emblem-gold)" strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="32" cy="20.6" r="1.5" fill="url(#emblem-gold)" />
    </svg>
  );
}

export function BrandMark({
  settings,
  size = 'md',
  className,
}: {
  settings: Pick<Settings, 'logoUrl' | 'mosqueName'>;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const [wide, setWide] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    setFailed(false);
    const img = imgRef.current;
    setWide(Boolean(img && img.complete && img.naturalHeight > 0 && img.naturalWidth / img.naturalHeight > 1.45));
  }, [settings.logoUrl]);

  const handleLoad = (event: SyntheticEvent<HTMLImageElement>) => {
    const img = event.currentTarget;
    setWide(img.naturalHeight > 0 && img.naturalWidth / img.naturalHeight > 1.45);
  };

  return (
    <span className={cn('brand-mark', `brand-mark--${size}`, settings.logoUrl && !failed && wide && 'brand-mark--wide', className)}>
      {settings.logoUrl && !failed ? (
        <img
          ref={imgRef}
          src={assetUrl(settings.logoUrl)}
          alt={`Logo ${settings.mosqueName}`}
          onLoad={handleLoad}
          onError={() => setFailed(true)}
          draggable={false}
        />
      ) : (
        <FallbackEmblem />
      )}
    </span>
  );
}
