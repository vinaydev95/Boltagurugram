import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import AdBanner from '@/components/AdBanner';
import AdSenseScript from '@/components/AdSenseScript';
import ArticleImage from '@/components/ArticleImage';
import { ADSENSE_META_OTHER } from '@/lib/adsense';
import {
  getArticlesByAuthorCountDB,
  getArticlesByAuthorDB,
  getAuthorBySlugDB,
  getCategoriesDB,
  getLatestArticlesDB,
  getTrendingArticlesDB,
} from '@/lib/db-queries';

export const AUTHOR_PAGE_SIZE = 15;

export function parseAuthorPageNumber(rawPage?: string): number {
  const parsed = Number.parseInt(rawPage || '1', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

export async function buildAuthorMetadata(rawSlug: string, page: number = 1): Promise<Metadata> {
  const author = await getAuthorBySlugDB(decodeURIComponent(rawSlug));
  if (!author) {
    notFound();
  }

  if (page > 1) {
    const total = await getArticlesByAuthorCountDB(author.name);
    const totalPages = Math.max(1, Math.ceil(total / AUTHOR_PAGE_SIZE));
    if (page > totalPages) {
      notFound();
    }
  }

  const baseCanonical = `https://boltagurugram.com/author/${encodeURIComponent(author.slug)}`;
  const canonical = page > 1 ? `${baseCanonical}/page/${page}` : baseCanonical;
  const titleSuffix = page > 1 ? ` - Page ${page}` : '';
  const avatarFullUrl = author.avatar_url
    ? (author.avatar_url.startsWith('http') ? author.avatar_url : `https://boltagurugram.com${author.avatar_url}`)
    : null;

  return {
    title: `${author.name}${titleSuffix} | Bolta Gurugram`,
    description: `${author.name} (${author.role}) — ${author.bio}`,
    other: ADSENSE_META_OTHER,
    alternates: { canonical },
    openGraph: {
      title: `${author.name}${titleSuffix} | Bolta Gurugram`,
      description: author.bio,
      url: canonical,
      siteName: 'Bolta Gurugram',
      type: 'profile',
      ...(avatarFullUrl ? { images: [{ url: avatarFullUrl, width: 384, height: 480, alt: author.name }] } : {}),
    },
  };
}

/** Shared server view rendering verified author/desk profile and paginated reporting archive. */
export default async function AuthorProfileView({
  rawSlug,
  requestedPage = 1,
}: {
  rawSlug: string;
  requestedPage?: number;
}) {
  const author = await getAuthorBySlugDB(decodeURIComponent(rawSlug));
  if (!author) {
    notFound();
  }

  const [totalArticles, trending, categories, latestForTicker] = await Promise.all([
    getArticlesByAuthorCountDB(author.name),
    getTrendingArticlesDB(4).catch(() => []),
    getCategoriesDB().catch(() => []),
    getLatestArticlesDB(3).catch(() => []),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalArticles / AUTHOR_PAGE_SIZE));
  if (requestedPage > totalPages) {
    notFound();
  }

  const currentPage = Math.max(1, requestedPage);
  const offset = (currentPage - 1) * AUTHOR_PAGE_SIZE;
  const articles = await getArticlesByAuthorDB(author.name, AUTHOR_PAGE_SIZE, offset);

  const initialBreakingNews =
    latestForTicker.length > 0
      ? latestForTicker.map((a: any) => a.title).filter(Boolean).join(' || ') + ' || '
      : undefined;

  const initials = author.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const buildPageHref = (pageNum: number) =>
    pageNum <= 1
      ? `/author/${encodeURIComponent(author.slug)}`
      : `/author/${encodeURIComponent(author.slug)}/page/${pageNum}`;

  const profileSchema = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    mainEntity: {
      '@type': 'Person',
      name: author.name,
      jobTitle: author.role,
      description: author.bio,
      url: `https://boltagurugram.com/author/${author.slug}`,
      ...(author.avatar_url
        ? {
            image: author.avatar_url.startsWith('http')
              ? author.avatar_url
              : `https://boltagurugram.com${author.avatar_url}`,
          }
        : {}),
      worksFor: {
        '@type': 'NewsMediaOrganization',
        name: 'Bolta Gurugram',
        url: 'https://boltagurugram.com',
      },
    },
  };

  return (
    <div style={{ backgroundColor: 'var(--bg-color)', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <AdSenseScript />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(profileSchema) }}
      />
      <Header
        initialCategories={categories}
        initialBreakingNews={initialBreakingNews}
      />

      <main style={{ maxWidth: '1200px', margin: '2rem auto', padding: '0 1rem', flex: 1, width: '100%' }}>
        {/* Breadcrumb */}
        <div style={{ fontSize: '0.85rem', color: 'var(--text-light)', marginBottom: '1.25rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Link href="/">Home</Link>
          <span>/</span>
          <Link href="/authors">Editorial Team</Link>
          <span>/</span>
          <span style={{ color: 'var(--text-dark)' }}>{author.name}</span>
        </div>

        {/* Author Bio Header */}
        <section style={{ backgroundColor: 'white', borderRadius: '10px', padding: '2rem', boxShadow: '0 1px 3px rgba(0,0,0,0.08)', marginBottom: '2rem', display: 'flex', gap: '1.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
          {author.avatar_url ? (
            <img
              src={author.avatar_url}
              alt={author.name}
              style={{ width: '84px', height: '84px', borderRadius: '50%', objectFit: 'cover', objectPosition: 'center top', backgroundColor: '#ffffff', border: '2px solid #e5e7eb', flexShrink: 0 }}
            />
          ) : (
            <div style={{ width: '84px', height: '84px', borderRadius: '50%', backgroundColor: 'var(--primary-color)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '900', fontSize: '1.85rem', flexShrink: 0 }}>
              {initials}
            </div>
          )}

          <div style={{ flex: 1, minWidth: '240px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '0.25rem' }}>
              <h1 style={{ fontSize: '2rem', fontWeight: '900', color: 'var(--text-dark)', margin: 0 }}>{author.name}</h1>
              <span style={{ backgroundColor: '#fef2f2', color: 'var(--primary-color)', fontSize: '0.8rem', fontWeight: '700', padding: '0.2rem 0.65rem', borderRadius: '9999px' }}>
                {author.role}
              </span>
            </div>
            <p style={{ color: '#4b5563', fontSize: '1rem', lineHeight: '1.6', margin: '0.5rem 0 0.75rem 0' }}>
              {author.bio}
            </p>
            <div style={{ display: 'flex', gap: '1.25rem', fontSize: '0.85rem', color: 'var(--text-light)', flexWrap: 'wrap' }}>
              <span><strong>{totalArticles}</strong> Published Stories</span>
              {author.email && (
                <a href={`mailto:${author.email}`} style={{ color: 'var(--primary-color)', fontWeight: '600' }}>
                  {author.email}
                </a>
              )}
              <Link href="/editorial-policy" style={{ color: 'var(--primary-color)', fontWeight: '600' }}>
                Editorial Standards →
              </Link>
            </div>
          </div>
        </section>

        <div className="grid-category">
          {/* Articles by Author */}
          <section style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid var(--text-dark)', paddingBottom: '0.5rem' }}>
              <h2 style={{ fontSize: '1.4rem', fontWeight: '900', margin: 0 }}>
                ARTICLES BY {author.name.toUpperCase()}
              </h2>
              {totalPages > 1 && (
                <span style={{ fontSize: '0.9rem', color: 'var(--text-light)' }}>
                  Page {currentPage} of {totalPages}
                </span>
              )}
            </div>

            {articles.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem', backgroundColor: 'white', borderRadius: '8px' }}>
                <p style={{ color: 'var(--text-light)', marginBottom: '1rem' }}>No published stories available yet.</p>
                <Link href="/" style={{ color: 'var(--primary-color)', fontWeight: 'bold' }}>← Back to Home</Link>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                {articles.map((article: any) => (
                  <Link key={article.id} href={`/article/${article.slug}`}>
                    <article className="category-article">
                      <div className="category-article-img">
                        {article.image_url && <ArticleImage src={article.image_url} alt={article.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                        {article.category_name && (
                          <span style={{ color: 'var(--primary-color)', fontSize: '0.75rem', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '0.25rem' }}>
                            {article.category_name}
                          </span>
                        )}
                        <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '0.5rem', lineHeight: '1.3' }}>{article.title}</h3>
                        <p style={{ color: 'var(--text-light)', fontSize: '0.95rem', marginBottom: '0.75rem', lineHeight: '1.5' }}>{article.excerpt}</p>
                        <div style={{ display: 'flex', gap: '1rem', fontSize: '0.8rem', color: '#9ca3af', fontWeight: '500', flexWrap: 'wrap' }}>
                          <span>{article.date}</span>
                          <span>•</span>
                          <span>{article.read_time} read</span>
                        </div>
                      </div>
                    </article>
                  </Link>
                ))}
              </div>
            )}

            {totalPages > 1 && (
              <nav aria-label="Author archive pagination" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', paddingTop: '1rem' }}>
                {currentPage > 1 && (
                  <Link
                    href={buildPageHref(currentPage - 1)}
                    style={{ padding: '0.5rem 0.9rem', backgroundColor: 'white', border: '1px solid var(--border-color)', borderRadius: '6px', fontSize: '0.9rem', fontWeight: '600' }}
                  >
                    ← Previous
                  </Link>
                )}
                {Array.from({ length: totalPages }, (_, idx) => idx + 1)
                  .filter((p) => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 2)
                  .map((pageNum, index, visible) => {
                    const prev = visible[index - 1];
                    const showEllipsis = prev && pageNum - prev > 1;
                    return (
                      <span key={pageNum} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                        {showEllipsis && <span style={{ color: 'var(--text-light)' }}>…</span>}
                        <Link
                          href={buildPageHref(pageNum)}
                          style={{
                            padding: '0.5rem 0.85rem',
                            borderRadius: '6px',
                            fontSize: '0.9rem',
                            fontWeight: 'bold',
                            backgroundColor: pageNum === currentPage ? 'var(--primary-color)' : 'white',
                            color: pageNum === currentPage ? 'white' : 'var(--text-dark)',
                            border: pageNum === currentPage ? '1px solid var(--primary-color)' : '1px solid var(--border-color)',
                          }}
                        >
                          {pageNum}
                        </Link>
                      </span>
                    );
                  })}
                {currentPage < totalPages && (
                  <Link
                    href={buildPageHref(currentPage + 1)}
                    style={{ padding: '0.5rem 0.9rem', backgroundColor: 'white', border: '1px solid var(--border-color)', borderRadius: '6px', fontSize: '0.9rem', fontWeight: '600' }}
                  >
                    Next →
                  </Link>
                )}
              </nav>
            )}
          </section>

          {/* Sidebar */}
          <aside style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            <div style={{ backgroundColor: 'white', borderRadius: '8px', padding: '1.5rem', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 'bold', marginBottom: '1rem', borderBottom: '2px solid var(--primary-color)', paddingBottom: '0.5rem' }}>Trending</h3>
              <ul style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {trending.map((item: any, idx: number) => (
                  <li key={item.id}>
                    <Link href={`/article/${item.slug}`}>
                      <div style={{ display: 'flex', gap: '0.75rem', borderBottom: idx !== trending.length - 1 ? '1px solid #f3f4f6' : 'none', paddingBottom: idx !== trending.length - 1 ? '1rem' : '0', cursor: 'pointer' }}>
                        <div style={{ width: '60px', height: '60px', backgroundColor: '#e5e7eb', borderRadius: '4px', flexShrink: 0, overflow: 'hidden' }}>
                          {item.image_url && <ArticleImage src={item.image_url} alt={item.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                        </div>
                        <h4 style={{ fontSize: '0.9rem', fontWeight: 'bold', lineHeight: '1.3' }}>{item.title}</h4>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <AdBanner position="sidebar" />
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  );
}
