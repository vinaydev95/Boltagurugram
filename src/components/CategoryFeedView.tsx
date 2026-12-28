import { Metadata } from 'next';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import AdBanner from '@/components/AdBanner';
import AdSenseScript from '@/components/AdSenseScript';
import ArticleImage from '@/components/ArticleImage';
import { ADSENSE_META_OTHER } from '@/lib/adsense';
import {
  getArticlesByCategoryDB,
  getArticlesByCategoryCountDB,
  getCategoryBySlugDB,
  getCategoriesDB,
  getLatestArticlesDB,
  getTrendingArticlesDB,
} from '@/lib/db-queries';

export const CATEGORY_PAGE_SIZE = 15;

export function parseCategoryPageNumber(rawPage?: string): number {
  const parsed = Number.parseInt(rawPage || '1', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

export async function buildCategoryMetadata(rawSlug: string, page: number = 1): Promise<Metadata> {
  const decodedSlug = decodeURIComponent(rawSlug);
  const cat = await getCategoryBySlugDB(decodedSlug);
  if (!cat) {
    notFound();
  }
  if (page > 1) {
    const totalArticles = await getArticlesByCategoryCountDB(decodedSlug);
    const totalPages = Math.max(1, Math.ceil(totalArticles / CATEGORY_PAGE_SIZE));
    if (page > totalPages) {
      notFound();
    }
  }

  const baseCanonical = `https://boltagurugram.com/category/${encodeURIComponent(cat.slug)}`;
  const canonical = page > 1 ? `${baseCanonical}/page/${page}` : baseCanonical;

  const name = cat?.name || decodedSlug.charAt(0).toUpperCase() + decodedSlug.slice(1);
  const titleSuffix = page > 1 ? ` - Page ${page}` : '';
  return {
    title: `${name} News${titleSuffix} | Bolta Gurugram`,
    description: `Latest breaking news, updates, and verified ground reporting on ${name} from Gurugram and Haryana.`,
    other: ADSENSE_META_OTHER,
    alternates: { canonical },
    openGraph: {
      title: `${name} News${titleSuffix} | Bolta Gurugram`,
      description: `Latest breaking news, updates, and verified ground reporting on ${name} from Gurugram and Haryana.`,
      url: canonical,
      siteName: 'Bolta Gurugram',
    },
  };
}

/** Shared server view rendering paginated category feeds for /category/[slug] and /category/[slug]/page/[page]. */
export default async function CategoryFeedView({
  rawSlug,
  requestedPage = 1,
}: {
  rawSlug: string;
  requestedPage?: number;
}) {
  const decodedSlug = decodeURIComponent(rawSlug);

  const cat = await getCategoryBySlugDB(decodedSlug);
  if (!cat) {
    notFound();
  }

  const [totalArticles, trending, categories, latestForTicker] = await Promise.all([
    getArticlesByCategoryCountDB(decodedSlug),
    getTrendingArticlesDB(4).catch(() => []),
    getCategoriesDB().catch(() => []),
    getLatestArticlesDB(3).catch(() => []),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalArticles / CATEGORY_PAGE_SIZE));
  if (requestedPage > totalPages) {
    notFound();
  }
  const currentPage = Math.max(1, requestedPage);
  const offset = (currentPage - 1) * CATEGORY_PAGE_SIZE;

  const categoryArticles = await getArticlesByCategoryDB(decodedSlug, CATEGORY_PAGE_SIZE, offset);

  const categoryName = cat.name;
  const featuredArticle = currentPage === 1 ? categoryArticles[0] : null;
  const listArticles = currentPage === 1 ? categoryArticles.slice(1) : categoryArticles;
  const initialBreakingNews =
    latestForTicker.length > 0
      ? latestForTicker.map((a: any) => a.title).filter(Boolean).join(' || ') + ' || '
      : undefined;

  const buildPageHref = (pageNum: number) =>
    pageNum <= 1
      ? `/category/${encodeURIComponent(cat.slug)}`
      : `/category/${encodeURIComponent(cat.slug)}/page/${pageNum}`;

  return (
    <div style={{ backgroundColor: 'var(--bg-color)', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <AdSenseScript />
      <Header
        initialCategories={categories}
        initialBreakingNews={initialBreakingNews}
        activeCategorySlug={cat.slug}
      />

      <main style={{ maxWidth: '1200px', margin: '2rem auto', padding: '0 1rem', flex: 1, width: '100%' }}>
        <div style={{ borderBottom: '3px solid var(--primary-color)', paddingBottom: '1rem', marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '1rem', flexWrap: 'wrap' }}>
          <div>
            <h1 className="page-title">{categoryName.toUpperCase()} NEWS</h1>
            <p style={{ color: 'var(--text-light)', fontSize: '0.95rem', marginTop: '0.4rem' }}>
              Latest news, ground reports, and updates from Gurugram &amp; Haryana ({totalArticles} stories).
            </p>
          </div>
          {totalPages > 1 && (
            <span style={{ fontSize: '0.9rem', color: 'var(--text-light)', fontWeight: '600' }}>
              Page {currentPage} of {totalPages}
            </span>
          )}
        </div>

        {categoryArticles.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '4rem', backgroundColor: 'white', borderRadius: '8px' }}>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>No articles found in {categoryName}</h2>
            <Link href="/" style={{ color: 'var(--primary-color)', fontWeight: 'bold' }}>← Back to Home</Link>
          </div>
        ) : (
          <div className="grid-category">

            {/* Main Category Feed */}
            <section style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>

              {/* Featured Category Story (page 1) */}
              {featuredArticle && (
                <Link href={`/article/${featuredArticle.slug}`}>
                  <div
                    className="category-featured"
                    style={{
                      backgroundImage: featuredArticle.image_url ? `url(${featuredArticle.image_url}), url(/images/news-fallback.png)` : 'url(/images/news-fallback.png)',
                    }}
                  >
                    <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '2rem', background: 'linear-gradient(transparent, rgba(0,0,0,0.9))', color: 'white' }}>
                      <h2 style={{ fontSize: '2rem', fontWeight: 'bold', marginBottom: '0.5rem', lineHeight: '1.2' }}>{featuredArticle.title}</h2>
                      <p style={{ fontSize: '1rem', color: '#d1d5db', marginBottom: '1rem' }}>{featuredArticle.excerpt}</p>
                      <span style={{ fontSize: '0.85rem', color: '#9ca3af' }}>By {featuredArticle.author} • {featuredArticle.date}</span>
                    </div>
                  </div>
                </Link>
              )}

              {/* Article List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                {listArticles.map((article: any) => (
                  <Link key={article.id} href={`/article/${article.slug}`}>
                    <article className="category-article">
                      <div className="category-article-img">
                        {article.image_url && <ArticleImage src={article.image_url} alt={article.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                        <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '0.5rem', lineHeight: '1.3' }}>{article.title}</h3>
                        <p style={{ color: 'var(--text-light)', fontSize: '0.95rem', marginBottom: '1rem', lineHeight: '1.5' }}>{article.excerpt}</p>
                        <div style={{ display: 'flex', gap: '1rem', fontSize: '0.8rem', color: '#9ca3af', fontWeight: '500', flexWrap: 'wrap' }}>
                          <span>By {article.author}</span>
                          <span>•</span>
                          <span>{article.date}</span>
                          <span>•</span>
                          <span>{article.read_time} read</span>
                        </div>
                      </div>
                    </article>
                  </Link>
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <nav aria-label="Category pagination" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', paddingTop: '1rem' }}>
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

            {/* Right Sidebar */}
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
        )}
      </main>

      <Footer />
    </div>
  );
}
