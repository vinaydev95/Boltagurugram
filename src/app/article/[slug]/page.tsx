import { Metadata } from 'next';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import {
  getActiveAdsDB,
  getArticleBySlugDB,
  getArticleRedirectTargetDB,
  getAuthorBySlugDB,
  getCategoriesDB,
  getLatestArticlesDB,
  getRelatedArticlesDB,
} from '@/lib/db-queries';
import AdBanner from '@/components/AdBanner';
import AdSenseScript from '@/components/AdSenseScript';
import NewsletterBox from '@/components/NewsletterBox';
import ArticleContentWithAd from '@/components/ArticleContentWithAd';
import ArticleView from '@/components/ArticleView';
import { ADSENSE_META_OTHER } from '@/lib/adsense';
import { authorNameToSlug, buildAuthorProfile, normalizeAuthorDisplayName } from '@/lib/author';
import { resolveArticleDescription, resolveSeoArticleTitle } from '@/lib/seo';

export const revalidate = 300;

// Cache each published page on its first visit, then retain it if ISR fails.
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const decodedSlug = decodeURIComponent(params.slug);

  const article = await getArticleBySlugDB(decodedSlug);
  if (!article) {
    const redirectTarget = await getArticleRedirectTargetDB(decodedSlug);
    if (redirectTarget) {
      permanentRedirect(`/article/${encodeURIComponent(redirectTarget)}`);
    }
    notFound();
  }
  const canonical = `https://boltagurugram.com/article/${encodeURIComponent(article.slug)}`;

  const defaultTitle = article?.title || decodedSlug.replace(/-/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase());
  const title = resolveSeoArticleTitle({ title: defaultTitle, meta_title: article?.meta_title });
  const desc = resolveArticleDescription({
    title: defaultTitle,
    excerpt: article?.excerpt,
    meta_description: article?.meta_description,
  });

  // Resolve article image or fallback to brand logo
  const shareImage = article?.image_url || 'https://boltagurugram.com/logo.png';

  return {
    title: title,
    description: desc,
    other: ADSENSE_META_OTHER,
    alternates: { canonical },
    openGraph: {
      title: title,
      description: desc,
      type: 'article',
      url: canonical,
      images: [
        {
          url: shareImage,
          width: 1200,
          height: 630,
          alt: defaultTitle,
        }
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: title,
      description: desc,
      images: [shareImage],
    }
  }
}

export default async function ArticlePage({ params }: { params: { slug: string } }) {
  const decodedSlug = decodeURIComponent(params.slug);

  const article = await getArticleBySlugDB(decodedSlug);

  if (!article) {
    const redirectTarget = await getArticleRedirectTargetDB(decodedSlug);
    if (redirectTarget) {
      permanentRedirect(`/article/${encodeURIComponent(redirectTarget)}`);
    }
    notFound();
  }

  let related: any[] = [];
  let latestArticles: any[] = [];
  let midAds: any[] = [];
  let categories: any[] = [];
  let authorProfile = buildAuthorProfile({ name: article.author });

  try {
    const articleDate = article.created_at ? new Date(article.created_at) : new Date();
    const displayAuthor = normalizeAuthorDisplayName(article.author);

    [related, latestArticles, midAds, categories, authorProfile] = await Promise.all([
      getRelatedArticlesDB(article.slug, article.category_id, 4),
      getLatestArticlesDB(5),
      getActiveAdsDB('article_mid', articleDate).catch(() => []),
      getCategoriesDB().catch(() => []),
      getAuthorBySlugDB(authorNameToSlug(displayAuthor)).then((p) => p || buildAuthorProfile({ name: displayAuthor })),
    ]);
  } catch (error) {
    console.error('ArticlePage: failed to fetch related data:', error);
  }

  const moreArticles = (latestArticles || []).filter((a: any) => a.slug !== article.slug).slice(0, 4);
  const catSlug = article.category_slug || article.category_name?.toLowerCase();
  const tags = article.tagsArray || [];
  const initialBreakingNews =
    latestArticles.length > 0
      ? latestArticles.slice(0, 3).map((a: any) => a.title).filter(Boolean).join(' || ') + ' || '
      : undefined;

  const publishDate = article.created_at ? new Date(article.created_at).toISOString() : new Date().toISOString();
  const modifiedDate = article.updated_at ? new Date(article.updated_at).toISOString() : publishDate;
  const authorName = authorProfile.name;
  const authorUrl = `https://boltagurugram.com/author/${encodeURIComponent(authorProfile.slug)}`;

  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `https://boltagurugram.com/article/${article.slug}`,
    },
    headline: article.title,
    description: resolveArticleDescription(article),
    image: [
      article.image_url || 'https://boltagurugram.com/logo.png',
    ],
    datePublished: publishDate,
    dateModified: modifiedDate,
    author: [
      {
        '@type': 'Person',
        name: authorName,
        jobTitle: authorProfile.role,
        url: authorUrl,
        ...(authorProfile.avatar_url
          ? {
              image: authorProfile.avatar_url.startsWith('http')
                ? authorProfile.avatar_url
                : `https://boltagurugram.com${authorProfile.avatar_url}`,
            }
          : {}),
      },
    ],
    publisher: {
      '@type': 'NewsMediaOrganization',
      name: 'Bolta Gurugram',
      url: 'https://boltagurugram.com',
      logo: {
        '@type': 'ImageObject',
        url: 'https://boltagurugram.com/logo.png',
      },
      publishingPrinciples: 'https://boltagurugram.com/editorial-policy',
    },
    inLanguage: 'hi',
    articleSection: article.category_name,
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: 'https://boltagurugram.com',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: article.category_name || 'News',
        item: `https://boltagurugram.com/category/${catSlug}`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: article.title,
        item: `https://boltagurugram.com/article/${article.slug}`,
      },
    ],
  };

  return (
    <div style={{ backgroundColor: 'var(--bg-color)', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <AdSenseScript />
      <ArticleView slug={article.slug} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <Header
        initialCategories={categories}
        initialBreakingNews={initialBreakingNews}
        activeCategorySlug={catSlug || null}
      />

      <main style={{ maxWidth: '1200px', margin: '2rem auto', padding: '0 1rem', flex: 1, width: '100%' }}>

        {/* Breadcrumb */}
        <div style={{ fontSize: '0.85rem', color: 'var(--text-light)', marginBottom: '1.5rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Link href="/">Home</Link>
          <span>/</span>
          <Link href={`/category/${catSlug}`}>{article.category_name}</Link>
          <span>/</span>
          <span style={{ color: 'var(--text-dark)' }}>{article.title}</span>
        </div>

        <div className="grid-article">

          {/* Main Article Content */}
          <article className="article-card" style={{ backgroundColor: 'white', padding: '2.5rem', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>

            {/* Top Ad (only shows ads published before or on this article's date) */}
            <AdBanner position="article_top" articleDate={article.created_at} />



            <h1 className="article-title">{article.title}</h1>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-color)', borderBottom: '1px solid var(--border-color)', padding: '1rem 0', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <Link href={`/author/${encodeURIComponent(authorProfile.slug)}`} style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  {authorProfile.avatar_url ? (
                    <img
                      src={authorProfile.avatar_url}
                      alt={authorName}
                      style={{ width: '48px', height: '48px', borderRadius: '50%', objectFit: 'cover', objectPosition: 'center top', backgroundColor: '#ffffff', border: '1px solid #e5e7eb', flexShrink: 0 }}
                    />
                  ) : (
                    <div style={{ width: '48px', height: '48px', borderRadius: '50%', backgroundColor: '#e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', color: 'var(--text-light)', flexShrink: 0 }}>
                      {authorName.split(' ').map((n: string) => n[0]).join('')}
                    </div>
                  )}
                  <div>
                    <p style={{ fontWeight: 'bold', margin: 0, color: 'var(--text-dark)' }}>{authorName}</p>
                    <p style={{ color: 'var(--text-light)', fontSize: '0.85rem', margin: 0 }}>Published on {article.date} • {article.read_time} read</p>
                  </div>
                </Link>
              </div>

              {/* Social Share Buttons */}
              <div style={{ display: 'flex', gap: '0.65rem' }}>
                {/* Facebook Share */}
                <a 
                  href={`https://www.facebook.com/sharer/sharer.php?u=https://boltagurugram.com/article/${article.slug}`}
                  target="_blank" 
                  rel="noopener noreferrer" 
                  title="Share on Facebook"
                  className="share-btn"
                  style={{ 
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '36px', 
                    height: '36px', 
                    borderRadius: '50%', 
                    backgroundColor: '#1877F2', 
                    color: 'white', 
                    textDecoration: 'none'
                  }}
                >
                  <svg fill="currentColor" viewBox="0 0 24 24" width="18" height="18">
                    <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c4.56-.93 8-4.96 8-9.75z"/>
                  </svg>
                </a>

                {/* Twitter Share */}
                <a 
                  href={`https://twitter.com/intent/tweet?url=https://boltagurugram.com/article/${article.slug}&text=${encodeURIComponent(article.title)}`}
                  target="_blank" 
                  rel="noopener noreferrer" 
                  title="Share on X (Twitter)"
                  className="share-btn"
                  style={{ 
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '36px', 
                    height: '36px', 
                    borderRadius: '50%', 
                    backgroundColor: '#000000', 
                    color: 'white', 
                    textDecoration: 'none'
                  }}
                >
                  <svg fill="currentColor" viewBox="0 0 24 24" width="14" height="14">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                  </svg>
                </a>

                {/* WhatsApp Share */}
                <a 
                  href={`https://api.whatsapp.com/send?text=${encodeURIComponent(article.title + ' - https://boltagurugram.com/article/' + article.slug)}`}
                  target="_blank" 
                  rel="noopener noreferrer" 
                  title="Share on WhatsApp"
                  className="share-btn"
                  style={{ 
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '36px', 
                    height: '36px', 
                    borderRadius: '50%', 
                    backgroundColor: '#25D366', 
                    color: 'white', 
                    textDecoration: 'none'
                  }}
                >
                  <svg fill="currentColor" viewBox="0 0 24 24" width="18" height="18">
                    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.739-1.456L0 24zm6.59-4.846c1.6.95 3.188 1.449 4.825 1.451 5.436 0 9.86-4.37 9.864-9.799.002-2.63-1.023-5.101-2.885-6.963C16.578 3.88 14.102 2.855 11.5 2.853c-5.438 0-9.863 4.37-9.867 9.8-.001 2.128.561 4.21 1.63 6.026l-.991 3.623 3.734-.949z"/>
                  </svg>
                </a>
              </div>
            </div>

            {/* Featured Image */}
            <div className="article-featured-img">
              {article.image_url ? (
                <img src={article.image_url} alt={article.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                'Featured Image (1200x630)'
              )}
            </div>

            {/* Meta Description in Bold */}
            {article.meta_description && (
              <div className="article-meta-desc" style={{ 
                fontWeight: 'bold', 
                lineHeight: '1.7', 
                color: '#111827', 
                marginTop: '1.5rem', 
                marginBottom: '1.5rem'
              }}>
                {article.meta_description}
              </div>
            )}

            {/* Article Body with Mid Ad & Internal Related Links */}
            <ArticleContentWithAd
              content={article.content || ''}
              midAds={midAds}
              relatedArticles={related.length > 0 ? related : moreArticles}
            />



            {/* Article Tags */}
            {tags.length > 0 && (
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '3rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border-color)', flexWrap: 'wrap', alignItems: 'center' }}>
                <span style={{ fontWeight: 'bold', marginRight: '1rem' }}>Tags:</span>
                {tags.map((tag: string) => (
                  <span key={tag} style={{ backgroundColor: '#f3f4f6', padding: '0.3rem 0.8rem', borderRadius: '4px', fontSize: '0.85rem' }}>{tag}</span>
                ))}
              </div>
            )}

            {/* Author Transparency Box (E-E-A-T) */}
            <div style={{ backgroundColor: '#f8fafc', borderRadius: '8px', padding: '1.25rem', marginTop: '2rem', border: '1px solid #e2e8f0', display: 'flex', gap: '1rem', alignItems: 'center' }}>
              <Link href={`/author/${encodeURIComponent(authorProfile.slug)}`} style={{ flexShrink: 0, display: 'inline-flex', textDecoration: 'none' }}>
                {authorProfile.avatar_url ? (
                  <img
                    src={authorProfile.avatar_url}
                    alt={authorName}
                    style={{ width: '56px', height: '56px', borderRadius: '50%', objectFit: 'cover', objectPosition: 'center top', backgroundColor: '#ffffff', border: '2px solid #e2e8f0' }}
                  />
                ) : (
                  <div style={{ width: '52px', height: '52px', borderRadius: '50%', backgroundColor: 'var(--primary-color)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '1.2rem' }}>
                    {authorName.charAt(0)}
                  </div>
                )}
              </Link>
              <div>
                <h4 style={{ margin: '0 0 0.25rem 0', fontSize: '1rem', fontWeight: 'bold', color: 'var(--text-dark)' }}>
                  Reported by <Link href={`/author/${encodeURIComponent(authorProfile.slug)}`} style={{ color: 'var(--text-dark)', textDecoration: 'underline' }}>{authorName}</Link>
                </h4>
                <p style={{ margin: '0 0 0.25rem 0', fontSize: '0.8rem', color: 'var(--primary-color)', fontWeight: '600' }}>
                  {authorProfile.role}
                </p>
                <p style={{ margin: 0, fontSize: '0.85rem', color: '#64748b', lineHeight: '1.5' }}>
                  {authorProfile.bio} Verified under Bolta Gurugram&apos;s <Link href="/editorial-policy" style={{ color: 'var(--primary-color)', fontWeight: '600' }}>Editorial Policy</Link>.
                </p>
              </div>
            </div>

            {/* Bottom Ad */}
            <AdBanner position="article_bottom" articleDate={article.created_at} />
          </article>

          {/* Right Sidebar */}
          <aside style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            <div style={{ backgroundColor: 'white', borderRadius: '8px', padding: '1.5rem', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 'bold', marginBottom: '1rem', borderBottom: '2px solid var(--primary-color)', paddingBottom: '0.5rem' }}>Related News</h3>
              <ul style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {(related.length > 0 ? related : moreArticles).map((item: any, idx: number, arr: any[]) => (
                  <li key={item.id}>
                    <Link href={`/article/${item.slug}`}>
                      <div style={{ display: 'flex', gap: '0.75rem', borderBottom: idx !== arr.length - 1 ? '1px solid #f3f4f6' : 'none', paddingBottom: idx !== arr.length - 1 ? '1rem' : '0', cursor: 'pointer' }}>
                        <div style={{ width: '80px', height: '60px', backgroundColor: '#e5e7eb', borderRadius: '4px', flexShrink: 0, overflow: 'hidden' }}>
                          {item.image_url && <img src={item.image_url} alt={item.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                        </div>
                        <h4 style={{ fontSize: '0.9rem', fontWeight: 'bold', lineHeight: '1.3' }}>{item.title}</h4>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
              {/* Advertisement */}
              <AdBanner position="sidebar" articleDate={article.created_at} />
            </div>

            {/* Newsletter box */}
            <NewsletterBox variant="sidebar" />

            <div style={{ backgroundColor: 'white', borderRadius: '8px', padding: '1rem', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
              <AdBanner position="sidebar" articleDate={article.created_at} />
            </div>
          </aside>
        </div>

        {/* More from category */}
        <section style={{ marginTop: '4rem', padding: '2rem', backgroundColor: 'white', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
          <h3 style={{ fontSize: '1.5rem', fontWeight: '900', borderBottom: '2px solid var(--text-dark)', paddingBottom: '0.5rem', marginBottom: '1.5rem' }}>More from {article.category_name}</h3>
          <div className="grid-4col">
            {moreArticles.map((item: any) => (
              <Link key={item.id} href={`/article/${item.slug}`}>
                <div style={{ cursor: 'pointer' }}>
                  <div style={{ height: '160px', backgroundColor: '#e5e7eb', borderRadius: '6px', marginBottom: '0.75rem', overflow: 'hidden' }}>
                    {item.image_url && <img src={item.image_url} alt={item.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                  </div>
                  <h4 style={{ fontSize: '1.1rem', fontWeight: 'bold', lineHeight: '1.3', marginBottom: '0.25rem' }}>{item.title}</h4>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-light)' }}>{item.date}</span>
                </div>
              </Link>
            ))}
          </div>
        </section>

      </main>
      <Footer />
    </div>
  );
}
