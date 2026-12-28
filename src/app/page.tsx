import type { Metadata } from 'next';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Link from 'next/link';
import AdBanner from '@/components/AdBanner';
import AdSenseScript from '@/components/AdSenseScript';
import ArticleImage from '@/components/ArticleImage';
import { ADSENSE_META_OTHER } from '@/lib/adsense';
import {
  getLatestArticlesDB,
  getTrendingArticlesDB,
  getArticlesByCategoryDB,
  getCategoriesDB,
} from '@/lib/db-queries';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
  other: ADSENSE_META_OTHER,
};

// Use ISR with 5-minute revalidation for fast response times and reliable caching
export const revalidate = 300;

export default async function Home() {
  const latest = await getLatestArticlesDB(14);
  const heroArticle = latest[0];
  const secondaryArticles = latest.slice(1, 3);

  if (!heroArticle) {
    // Fail revalidation so Next.js keeps the last complete homepage.
    throw new Error('Homepage requires published articles');
  }

  const sections = await Promise.allSettled([
    getTrendingArticlesDB(5),
    getArticlesByCategoryDB('city', 4),
    getArticlesByCategoryDB('crime', 4),
    getArticlesByCategoryDB('political', 4),
    getArticlesByCategoryDB('social', 4),
    getCategoriesDB(),
  ]);
  const [trending, cityArticles, crimeArticles, politicalArticles, socialArticles, categories] = sections.map(
    (result) => (result.status === 'fulfilled' ? result.value : [])
  );

  const initialBreakingNews =
    latest.slice(0, 3).map((a: any) => a.title).filter(Boolean).join(' || ') + ' || ';

  const categorySections = [
    { heading: 'CITY NEWS', slug: 'city', articles: cityArticles },
    { heading: 'CRIME', slug: 'crime', articles: crimeArticles },
    { heading: 'POLITICAL', slug: 'political', articles: politicalArticles },
    { heading: 'SOCIAL & COMMUNITY', slug: 'social', articles: socialArticles },
  ].filter((sec) => sec.articles.length > 0);

  return (
    <div style={{ backgroundColor: 'var(--bg-color)', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <AdSenseScript />
      <Header
        initialCategories={categories}
        initialBreakingNews={initialBreakingNews}
      />

      <main style={{ maxWidth: '1200px', margin: '2rem auto', padding: '0 1rem', flex: 1, width: '100%' }}>

        {/* Top Grid: Hero Section + Side Trending */}
        <div className="grid-hero">

          {/* Main Hero Story */}
          <section>
            <Link href={`/article/${heroArticle.slug}`}>
              <div className="hero-section" style={{ backgroundImage: heroArticle.image_url ? `url(${heroArticle.image_url}), url(/images/news-fallback.png)` : 'url(/images/news-fallback.png)' }}>
                <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '2rem', background: 'linear-gradient(transparent, rgba(0,0,0,0.9))', color: 'white' }}>

                  <h2 className="hero-title">{heroArticle.title}</h2>
                  <p style={{ fontSize: '1.1rem', color: '#d1d5db', marginBottom: '1rem' }}>{heroArticle.excerpt}</p>
                  <span style={{ fontSize: '0.85rem', color: '#9ca3af' }}>By {heroArticle.author} • {heroArticle.date}</span>
                </div>
              </div>
            </Link>

            {/* Secondary Hero Stories */}
            <div className="grid-2col">
              {secondaryArticles.map((article: any) => (
                <Link key={article.id} href={`/article/${article.slug}`}>
                  <div style={{ backgroundColor: 'white', borderRadius: '8px', overflow: 'hidden', display: 'flex', gap: '1rem', padding: '1rem', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', cursor: 'pointer' }}>
                    <div style={{ width: '100px', height: '100px', backgroundColor: '#e5e7eb', borderRadius: '4px', flexShrink: 0, overflow: 'hidden' }}>
                      {article.image_url && <ArticleImage src={article.image_url} alt={article.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                    </div>
                    <div>
                      <span style={{ color: 'var(--primary-color)', fontSize: '0.75rem', fontWeight: 'bold', textTransform: 'uppercase' }}>{article.category_name}</span>
                      <h3 style={{ fontSize: '1rem', fontWeight: 'bold', margin: '0.25rem 0 0.5rem 0', lineHeight: '1.3' }}>{article.title}</h3>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-light)' }}>{article.date}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          {/* Right Sidebar - Trending */}
          <aside style={{ backgroundColor: 'white', borderRadius: '8px', padding: '1.5rem', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '2px solid var(--primary-color)', paddingBottom: '0.5rem' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: '900', textTransform: 'uppercase' }}>Trending Now</h3>
              <div style={{ width: '8px', height: '8px', backgroundColor: 'var(--primary-color)', borderRadius: '50%', marginLeft: '0.5rem', animation: 'pulse 2s infinite' }}></div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {trending.map((article: any, index: number) => (
                <Link key={article.id} href={`/article/${article.slug}`}>
                  <div style={{ display: 'flex', gap: '1rem', paddingBottom: '1rem', borderBottom: index !== trending.length - 1 ? '1px solid var(--border-color)' : 'none', cursor: 'pointer' }}>
                    <span style={{ fontSize: '2.5rem', fontWeight: '900', color: '#e5e7eb', lineHeight: '1' }}>0{index + 1}</span>
                    <div>
                      <h4 style={{ fontSize: '0.95rem', fontWeight: 'bold', lineHeight: '1.4', marginBottom: '0.25rem' }}>{article.title}</h4>
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            <AdBanner position="home_banner" />
          </aside>
        </div>

        {/* Latest News Grid */}
        <section style={{ marginBottom: '3rem' }}>
          <h3 style={{ fontSize: '1.5rem', fontWeight: '900', borderBottom: '2px solid var(--text-dark)', paddingBottom: '0.5rem', marginBottom: '1.5rem' }}>LATEST NEWS</h3>
          <div className="grid-4col">
            {latest.slice(3, 7).map((article: any) => (
              <Link key={article.id} href={`/article/${article.slug}`}>
                <div style={{ backgroundColor: 'white', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', cursor: 'pointer' }}>
                  <div style={{ height: '160px', backgroundColor: '#e5e7eb', overflow: 'hidden' }}>
                    {article.image_url && <ArticleImage src={article.image_url} alt={article.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                  </div>
                  <div style={{ padding: '1rem' }}>
                    <span style={{ color: 'var(--primary-color)', fontSize: '0.7rem', fontWeight: 'bold', textTransform: 'uppercase' }}>{article.category_name}</span>
                    <h4 style={{ fontSize: '1.1rem', fontWeight: 'bold', lineHeight: '1.3', marginBottom: '0.5rem', marginTop: '0.25rem' }}>{article.title}</h4>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-light)' }}>{article.date}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Category Sections (only render sections that have articles in that category) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '3rem' }}>
          {categorySections.map((sec) => (
            <section key={sec.slug}>
              <h3 style={{ fontSize: '1.5rem', fontWeight: '900', borderBottom: '2px solid var(--text-dark)', paddingBottom: '0.5rem', marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                {sec.heading}
                <Link href={`/category/${sec.slug}`}><span style={{ fontSize: '0.85rem', fontWeight: 'normal', color: 'var(--primary-color)', cursor: 'pointer' }}>View All →</span></Link>
              </h3>
              <div className="grid-4col">
                {sec.articles.map((article: any) => (
                  <Link key={article.id} href={`/article/${article.slug}`}>
                    <div style={{ backgroundColor: 'white', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', cursor: 'pointer' }}>
                      <div style={{ height: '160px', backgroundColor: '#e5e7eb', overflow: 'hidden' }}>
                        {article.image_url && <ArticleImage src={article.image_url} alt={article.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                      </div>
                      <div style={{ padding: '1rem' }}>
                        <h4 style={{ fontSize: '1.1rem', fontWeight: 'bold', lineHeight: '1.3', marginBottom: '0.5rem' }}>{article.title}</h4>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-light)' }}>{article.date}</span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      </main>

      <Footer />
    </div>
  );
}
