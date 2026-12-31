import { Metadata } from 'next';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import AdSenseScript from '@/components/AdSenseScript';
import { ADSENSE_META_OTHER } from '@/lib/adsense';
import { getAuthorsDB, getCategoriesDB, getLatestArticlesDB } from '@/lib/db-queries';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Editorial Team & Authors | Bolta Gurugram',
  description: 'Meet the journalists, reporters, and editorial desk behind Bolta Gurugram.',
  other: ADSENSE_META_OTHER,
  alternates: { canonical: '/authors' },
};

export default async function AuthorsPage() {
  const [authors, categories, latest] = await Promise.all([
    getAuthorsDB(),
    getCategoriesDB().catch(() => []),
    getLatestArticlesDB(3).catch(() => []),
  ]);

  const initialBreakingNews =
    latest.length > 0
      ? latest.map((a: any) => a.title).filter(Boolean).join(' || ') + ' || '
      : undefined;

  return (
    <div style={{ backgroundColor: 'var(--bg-color)', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <AdSenseScript />
      <Header
        initialCategories={categories}
        initialBreakingNews={initialBreakingNews}
      />

      <main style={{ maxWidth: '1000px', margin: '3rem auto', padding: '0 1.5rem', flex: 1, width: '100%', boxSizing: 'border-box' }}>
        <div style={{ backgroundColor: 'white', padding: '2.5rem', borderRadius: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
          <div style={{ borderBottom: '2px solid #f3f4f6', paddingBottom: '1.5rem', marginBottom: '2rem' }}>
            <span style={{ backgroundColor: 'var(--primary-color)', color: 'white', padding: '0.35rem 1rem', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '1px' }}>
              Newsroom
            </span>
            <h1 style={{ fontSize: '2.25rem', fontWeight: '900', color: 'var(--text-dark)', marginTop: '0.9rem', marginBottom: '0.5rem' }}>
              Editorial Team &amp; Authors
            </h1>
            <p style={{ color: 'var(--text-light)', margin: 0, lineHeight: '1.6' }}>
              Verified journalists and editors reporting on Gurugram civic governance, law and order, infrastructure, and Haryana affairs under our{' '}
              <Link href="/editorial-policy" style={{ color: 'var(--primary-color)', fontWeight: '600' }}>Editorial Policy</Link>.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>
            {authors.map((author) => {
              const initials = author.name
                .split(' ')
                .filter(Boolean)
                .slice(0, 2)
                .map((p) => p[0].toUpperCase())
                .join('');

              return (
                <div key={author.slug} style={{ border: '1px solid #e5e7eb', borderRadius: '10px', padding: '1.5rem', backgroundColor: '#f9fafb', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1rem' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
                      {author.avatar_url ? (
                        <img
                          src={author.avatar_url}
                          alt={author.name}
                          style={{ width: '56px', height: '56px', borderRadius: '50%', objectFit: 'cover', objectPosition: 'center top', backgroundColor: '#ffffff', border: '2px solid #e5e7eb', flexShrink: 0 }}
                        />
                      ) : (
                        <div style={{ width: '56px', height: '56px', borderRadius: '50%', backgroundColor: 'var(--primary-color)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '1.2rem', flexShrink: 0 }}>
                          {initials}
                        </div>
                      )}
                      <div>
                        <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: '800', color: 'var(--text-dark)' }}>{author.name}</h2>
                        <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.85rem', color: 'var(--primary-color)', fontWeight: '600' }}>{author.role}</p>
                      </div>
                    </div>
                    <p style={{ color: '#4b5563', fontSize: '0.92rem', lineHeight: '1.6', margin: 0 }}>
                      {author.bio}
                    </p>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '1rem', borderTop: '1px solid #e5e7eb' }}>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-light)' }}>
                      <strong>{author.article_count || 0}</strong> Articles
                    </span>
                    <Link
                      href={`/author/${author.slug}`}
                      style={{ color: 'var(--primary-color)', fontWeight: '700', fontSize: '0.9rem' }}
                    >
                      View Articles →
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
