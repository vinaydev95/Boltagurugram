import { MetadataRoute } from 'next';
import { getAllArticleSlugsForSitemapDB, getAuthorsDB, getCategoriesDB } from '@/lib/db-queries';

export const dynamic = 'force-dynamic';
export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://boltagurugram.com';

  const staticEntries: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'always' as const,
      priority: 1.0,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority: 0.5,
    },
    {
      url: `${baseUrl}/authors`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: 0.6,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority: 0.5,
    },
    {
      url: `${baseUrl}/privacy-policy`,
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority: 0.5,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority: 0.5,
    },
    {
      url: `${baseUrl}/disclaimer`,
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority: 0.5,
    },
    {
      url: `${baseUrl}/editorial-policy`,
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority: 0.5,
    },
  ];

  // Propagate a cold database failure so ISR retains the previous full sitemap.
  const [articles, categories, authors] = await Promise.all([
    getAllArticleSlugsForSitemapDB(),
    getCategoriesDB(),
    getAuthorsDB().catch(() => []),
  ]);

  const articleEntries: MetadataRoute.Sitemap = articles.map((art: any) => ({
    url: `${baseUrl}/article/${encodeURIComponent(art.slug)}`,
    lastModified: art.updated_at ? new Date(art.updated_at) : new Date(art.created_at || Date.now()),
    changeFrequency: 'daily' as const,
    priority: 0.8,
  }));

  const categoryEntries: MetadataRoute.Sitemap = categories
    .filter((cat: any) => Number(cat.article_count) > 0)
    .map((cat: any) => ({
      url: `${baseUrl}/category/${encodeURIComponent(cat.slug)}`,
      lastModified: new Date(),
      changeFrequency: 'daily' as const,
      priority: 0.8,
    }));

  const authorEntries: MetadataRoute.Sitemap = authors.map((author) => ({
    url: `${baseUrl}/author/${encodeURIComponent(author.slug)}`,
    lastModified: new Date(),
    changeFrequency: 'weekly' as const,
    priority: 0.6,
  }));

  return [...staticEntries, ...categoryEntries, ...authorEntries, ...articleEntries];
}
