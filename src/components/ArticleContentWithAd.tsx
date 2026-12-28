'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import AdCarousel from './AdCarousel';

interface RelatedStory {
  id: number;
  slug: string;
  title: string;
  category_name?: string;
}

function splitArticleHtmlBlocks(content: string): string[] {
  // Prefer paragraph tags; fall back to block </div> tags common in pasted HTML newsroom articles.
  const delimiter = /<\/p>/i.test(content) ? /(<\/p>)/i : /(<\/div>)/i;
  const parts = content.split(delimiter);
  const blocks: string[] = [];
  for (let i = 0; i < parts.length; i += 2) {
    if (i + 1 < parts.length) {
      blocks.push(parts[i] + parts[i + 1]);
    } else if (parts[i]) {
      blocks.push(parts[i]);
    }
  }
  return blocks;
}

export default function ArticleContentWithAd({
  content,
  midAds,
  relatedArticles = [],
}: {
  content: string;
  midAds: any[];
  relatedArticles?: RelatedStory[];
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    // Image load errors do not bubble, so capture them on the container to hide dead inline figures.
    const handleImageError = (event: Event) => {
      const target = event.target;
      if (target instanceof HTMLImageElement) {
        const figure = target.closest('figure');
        if (figure) figure.style.display = 'none';
        else target.style.display = 'none';
      }
    };
    root.addEventListener('error', handleImageError, true);
    return () => root.removeEventListener('error', handleImageError, true);
  }, [content]);

  const blocks = splitArticleHtmlBlocks(content);
  const inlineRelated = relatedArticles.slice(0, 2);

  if (blocks.length < 3 || (midAds.length === 0 && inlineRelated.length === 0)) {
    return (
      <div
        ref={containerRef}
        className="article-body"
        style={{ lineHeight: '1.8', color: '#374151' }}
        dangerouslySetInnerHTML={{ __html: content }}
      />
    );
  }

  const midIndex = Math.floor(blocks.length / 2);
  const firstHalf = blocks.slice(0, midIndex).join('');
  const secondHalf = blocks.slice(midIndex).join('');

  return (
    <div ref={containerRef}>
      <div
        className="article-body"
        style={{ lineHeight: '1.8', color: '#374151' }}
        dangerouslySetInnerHTML={{ __html: firstHalf }}
      />

      {midAds.length > 0 && <AdCarousel ads={midAds} />}

      {inlineRelated.length > 0 && (
        <aside
          aria-label="Related coverage"
          style={{
            backgroundColor: '#f8fafc',
            borderLeft: '4px solid var(--primary-color)',
            borderRadius: '6px',
            padding: '1rem 1.25rem',
            margin: '1.5rem 0',
          }}
        >
          <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.85rem', fontWeight: '800', color: 'var(--primary-color)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            ये भी पढ़ें | Related Coverage
          </p>
          <ul style={{ margin: 0, paddingLeft: '1.15rem', listStyle: 'disc', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            {inlineRelated.map((item) => (
              <li key={item.id} style={{ fontSize: '0.98rem', fontWeight: '600', color: 'var(--text-dark)' }}>
                <Link href={`/article/${item.slug}`} style={{ color: 'var(--text-dark)', textDecoration: 'underline' }}>
                  {item.title}
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      )}

      <div
        className="article-body"
        style={{ lineHeight: '1.8', color: '#374151' }}
        dangerouslySetInnerHTML={{ __html: secondHalf }}
      />
    </div>
  );
}
