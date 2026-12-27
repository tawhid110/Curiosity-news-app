export type ImageLoadStatus = 'loaded' | 'failed';

const imageStatusCache = new Map<string, ImageLoadStatus>();

/**
 * Validates that an image URL is either a bundled local asset path
 * or a well-formed HTTPS URL. Rejects javascript:, data:text/html, or malformed strings.
 */
export function isValidImageUrl(url?: string): url is string {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/')) {
    return !trimmed.includes('..') && /\.(jpg|jpeg|png|webp|svg|avif)$/i.test(trimmed);
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function getCachedImageStatus(url: string): ImageLoadStatus | undefined {
  return imageStatusCache.get(url);
}

export function markImageLoaded(url: string): void {
  imageStatusCache.set(url, 'loaded');
}

export function markImageFailed(url: string): void {
  imageStatusCache.set(url, 'failed');
}

export function clearImageStatusCache(): void {
  imageStatusCache.clear();
}
