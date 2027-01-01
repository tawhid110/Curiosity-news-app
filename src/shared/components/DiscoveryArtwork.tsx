import React, { useEffect, useRef, useState } from 'react';
import { Discovery } from '../types/domain';
import {
  getCachedImageStatus,
  isValidImageUrl,
  markImageFailed,
  markImageLoaded,
} from './imageValidator';
import { ScientificDiagram } from './ScientificDiagram';

interface DiscoveryArtworkProps {
  discovery: Discovery;
  className?: string;
  aspectClass?: string;
  priority?: boolean;
  showCredit?: boolean;
}

export const DiscoveryArtwork: React.FC<DiscoveryArtworkProps> = ({
  discovery,
  className = '',
  aspectClass = 'aspect-[16/10]',
  priority = false,
  showCredit = false,
}) => {
  const validUrl = isValidImageUrl(discovery.imageUrl) ? discovery.imageUrl : null;
  const isLocalAsset = Boolean(validUrl && validUrl.startsWith('/'));
  const imageSrc = validUrl
    ? validUrl.startsWith('/')
      ? `${import.meta.env.BASE_URL}${validUrl.slice(1)}`
      : validUrl
    : undefined;
  const cachedStatus = validUrl ? getCachedImageStatus(validUrl) : undefined;
  const imgRef = useRef<HTMLImageElement | null>(null);

  const [status, setStatus] = useState<'loading' | 'loaded' | 'failed'>(() => {
    if (!validUrl) return 'failed';
    if (cachedStatus === 'loaded') return 'loaded';
    if (cachedStatus === 'failed') return 'failed';
    return 'loading';
  });

  useEffect(() => {
    if (!validUrl) {
      setStatus('failed');
      return;
    }
    const current = getCachedImageStatus(validUrl);
    if (current === 'loaded') {
      setStatus('loaded');
      return;
    }
    if (current === 'failed') {
      setStatus('failed');
      return;
    }
    // Check if browser already decoded the image before React hydrated/mounted the effect
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      markImageLoaded(validUrl);
      setStatus('loaded');
      return;
    }

    setStatus('loading');

    // Guard against hanging external requests: fall back gracefully after 6s if still decoding
    const timer = window.setTimeout(() => {
      setStatus((prev) => (prev === 'loading' ? 'failed' : prev));
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [validUrl]);

  const handleLoad = () => {
    if (validUrl) markImageLoaded(validUrl);
    setStatus('loaded');
  };

  const handleError = () => {
    if (validUrl) markImageFailed(validUrl);
    setStatus('failed');
  };

  return (
    <div className={`relative overflow-hidden bg-[#141E2E] ${aspectClass} ${className}`}>
      {/* Category-matched scientific illustration remains mounted underneath so cards never display an empty dark frame */}
      <div aria-hidden={status === 'loaded'} className="absolute inset-0 z-0">
        <ScientificDiagram
          kind={discovery.diagramKind}
          categoryId={discovery.categoryId}
          title={discovery.imageCaption || discovery.title}
          className="w-full h-full"
        />
      </div>

      {validUrl && status !== 'failed' && (
        <img
          ref={imgRef}
          src={imageSrc}
          alt={discovery.imageCaption || discovery.title}
          referrerPolicy="no-referrer"
          decoding={isLocalAsset ? 'sync' : 'async'}
          loading={priority || isLocalAsset ? 'eager' : 'lazy'}
          onLoad={handleLoad}
          onError={handleError}
          className={`absolute inset-0 z-10 w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03] ${
            status === 'loaded' ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}

      {showCredit && discovery.imageAttribution && (
        <div className="absolute bottom-0 inset-x-0 z-20 bg-gradient-to-t from-black/75 via-black/35 to-transparent px-3.5 py-2 text-[11px] text-[#F3F4F6]/90">
          {discovery.imageAttribution} · {discovery.imageLicense}
        </div>
      )}
    </div>
  );
};
