'use client';

import { CSSProperties, useEffect, useState } from 'react';

export const FALLBACK_ARTICLE_IMAGE = '/images/news-fallback.png';

/**
 * Renders article thumbnails with automatic fallback to the branded editorial archive cover
 * if a legacy S3 asset is missing or unreachable.
 */
export default function ArticleImage({
  src,
  alt,
  className,
  style,
}: {
  src?: string | null;
  alt: string;
  className?: string;
  style?: CSSProperties;
}) {
  const resolvedInitial = (src || '').trim() || FALLBACK_ARTICLE_IMAGE;
  const [currentSrc, setCurrentSrc] = useState(resolvedInitial);

  useEffect(() => {
    setCurrentSrc((src || '').trim() || FALLBACK_ARTICLE_IMAGE);
  }, [src]);

  return (
    <img
      src={currentSrc}
      alt={alt}
      className={className}
      style={style}
      onError={() => {
        if (currentSrc !== FALLBACK_ARTICLE_IMAGE) {
          setCurrentSrc(FALLBACK_ARTICLE_IMAGE);
        }
      }}
    />
  );
}
