import { executeStatement, queryRows } from '@/lib/db';
import { QueryCache } from '@/lib/query-cache';
import {
  AuthorProfile,
  authorNameToSlug,
  buildAuthorProfile,
  getAuthorAliases,
  normalizeAuthorDisplayName,
} from '@/lib/author';

const queryCache = new QueryCache({
  onError: (key, error) => console.error(`Public content query failed (${key}):`, error),
});

// ============================================
// SERVER-SIDE DATA FUNCTIONS
// These fetch directly from MySQL for server components
// ============================================

export interface DBArticle {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  image_url: string | null;
  meta_title?: string | null;
  meta_description?: string | null;
  category_id: number;
  category_name: string;
  category_slug: string;
  category_color: string;
  author: string;
  status: string;
  tags: string;
  featured: boolean;
  views: number;
  read_time: string;
  created_at: string;
  updated_at: string;
}

export interface DBCategory {
  id: number;
  name: string;
  slug: string;
  color: string;
  article_count: number;
  created_at: string;
}

// Format date to readable string
function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

// Format views to readable string (e.g., 45200 -> "45.2K")
function formatViews(views: number): string {
  if (views >= 1000) {
    return (views / 1000).toFixed(1) + 'K';
  }
  return String(views);
}

// Normalize article row from DB for frontend
function normalizeArticle(row: any) {
  return {
    ...row,
    date: formatDate(row.created_at),
    viewsFormatted: formatViews(row.views || 0),
    tagsArray: row.tags ? row.tags.split(',').map((t: string) => t.trim()) : [],
  };
}

// ------- ARTICLE QUERIES -------

export async function getLatestArticlesDB(count: number = 14) {
  return queryCache.get(`latest_${count}`, async () => {
    const rows = await queryRows(
      `SELECT a.*, c.name as category_name, c.slug as category_slug, c.color as category_color
       FROM articles a
       LEFT JOIN categories c ON a.category_id = c.id
       WHERE a.status = 'Published'
       ORDER BY a.created_at DESC LIMIT ?`, [count]
    );
    return rows.map(normalizeArticle);
  });
}

export async function getTrendingArticlesDB(count: number = 5) {
  return queryCache.get(`trending_${count}`, async () => {
    const rows = await queryRows(
      `SELECT a.*, c.name as category_name, c.slug as category_slug, c.color as category_color
       FROM articles a
       LEFT JOIN categories c ON a.category_id = c.id
       WHERE a.status = 'Published'
       ORDER BY a.views DESC LIMIT ?`, [count]
    );
    return rows.map(normalizeArticle);
  });
}

export async function getArticlesByCategoryDB(
  categorySlug: string,
  count: number = 10,
  offset: number = 0,
) {
  return queryCache.get(`cat_${categorySlug}_${count}_${offset}`, async () => {
    const rows = await queryRows(
      `SELECT a.*, c_primary.name as category_name, c_primary.slug as category_slug, c_primary.color as category_color
       FROM articles a
       JOIN article_categories ac ON a.id = ac.article_id
       JOIN categories c_search ON ac.category_id = c_search.id
       LEFT JOIN categories c_primary ON a.category_id = c_primary.id
       WHERE c_search.slug = ? AND a.status = 'Published'
       ORDER BY a.created_at DESC LIMIT ? OFFSET ?`, [categorySlug, count, offset]
    );
    return rows.map(normalizeArticle);
  });
}

export async function getArticlesByCategoryCountDB(categorySlug: string): Promise<number> {
  return queryCache.get(`cat_count_${categorySlug}`, async () => {
    const rows = await queryRows(
      `SELECT COUNT(*) as total
       FROM articles a
       JOIN article_categories ac ON a.id = ac.article_id
       JOIN categories c_search ON ac.category_id = c_search.id
       WHERE c_search.slug = ? AND a.status = 'Published'`,
      [categorySlug]
    );
    return Number(rows[0]?.total ?? 0);
  });
}

export async function incrementArticleViewsDB(slug: string) {
  await executeStatement(
    "UPDATE articles SET views = views + 1 WHERE slug = ? AND status = 'Published'",
    [slug]
  );
}

export async function getArticleBySlugDB(slug: string) {
  return queryCache.get(`article_${slug}`, async () => {
    const rows = await queryRows(
      `SELECT a.*, c.name as category_name, c.slug as category_slug, c.color as category_color
       FROM articles a
       LEFT JOIN categories c ON a.category_id = c.id
       WHERE a.slug = ? AND a.status = 'Published'`, [slug]
    );
    return rows.length === 0 ? null : normalizeArticle(rows[0]);
  }, 120000);
}

export async function getRelatedArticlesDB(slug: string, categoryId: number, count: number = 4) {
  return queryCache.get(`related_${categoryId}_${slug}_${count}`, async () => {
    const rows = await queryRows(
      `SELECT a.*, c.name as category_name, c.slug as category_slug, c.color as category_color
       FROM articles a
       LEFT JOIN categories c ON a.category_id = c.id
       WHERE a.category_id = ? AND a.slug != ? AND a.status = 'Published'
       ORDER BY a.created_at DESC LIMIT ?`, [categoryId, slug, count]
    );
    return rows.map(normalizeArticle);
  });
}

export async function getFeaturedArticlesDB() {
  return queryCache.get('featured', async () => {
    const rows = await queryRows(
      `SELECT a.*, c.name as category_name, c.slug as category_slug, c.color as category_color
       FROM articles a
       LEFT JOIN categories c ON a.category_id = c.id
       WHERE a.featured = TRUE AND a.status = 'Published'
       ORDER BY a.created_at DESC`
    );
    return rows.map(normalizeArticle);
  });
}

export async function getArticlesBySearchDB(query: string, count: number = 20) {
  return queryCache.get(`search_${query}_${count}`, async () => {
    const searchTerm = `%${query}%`;
    const rows = await queryRows(
      `SELECT a.*, c.name as category_name, c.slug as category_slug, c.color as category_color
       FROM articles a
       LEFT JOIN categories c ON a.category_id = c.id
       WHERE a.status = 'Published' AND (a.title LIKE ? OR a.excerpt LIKE ? OR a.tags LIKE ?)
       ORDER BY a.created_at DESC LIMIT ?`, [searchTerm, searchTerm, searchTerm, count]
    );
    return rows.map(normalizeArticle);
  });
}

// ------- CATEGORY QUERIES -------

export async function getCategoriesDB(): Promise<DBCategory[]> {
  return queryCache.get('all_categories', async () => {
    const rows = await queryRows(
      `SELECT c.*, COUNT(a.id) as article_count
       FROM categories c
       LEFT JOIN article_categories ac ON c.id = ac.category_id
       LEFT JOIN articles a ON ac.article_id = a.id AND a.status = 'Published'
       GROUP BY c.id
       ORDER BY c.sort_order ASC, c.name ASC`
    );
    return rows as unknown as DBCategory[];
  }, 300000);
}

export async function getCategoryBySlugDB(slug: string) {
  return queryCache.get(`cat_slug_${slug}`, async () => {
    const rows = await queryRows('SELECT * FROM categories WHERE slug = ?', [slug]);
    return rows.length === 0 ? null : rows[0];
  }, 300000);
}

export async function getAllArticleSlugsForSitemapDB() {
  return queryCache.get('sitemap_articles', () => queryRows(
    'SELECT slug, updated_at, created_at FROM articles WHERE status = "Published" ORDER BY created_at DESC LIMIT 50000'
  ), 300000);
}

// ------- AUTHOR / REPORTER & REDIRECT QUERIES -------

/** Fetch public author profiles combining reporters table and normalized published counts. */
export async function getAuthorsDB(): Promise<AuthorProfile[]> {
  return queryCache.get('all_authors', async () => {
    const [reporterRows, articleAuthorRows] = await Promise.all([
      queryRows('SELECT id, name, email, role, avatar_url, bio FROM reporters ORDER BY name ASC'),
      queryRows(
        `SELECT author, COUNT(*) as cnt
         FROM articles
         WHERE status = 'Published'
         GROUP BY author`
      ),
    ]);

    const bySlug = new Map<string, AuthorProfile>();

    for (const r of reporterRows as any[]) {
      const profile = buildAuthorProfile(r);
      const existing = bySlug.get(profile.slug);
      if (!existing) {
        bySlug.set(profile.slug, { ...profile, article_count: 0 });
      }
    }

    for (const row of articleAuthorRows as any[]) {
      const displayName = normalizeAuthorDisplayName(row.author);
      const slug = authorNameToSlug(displayName);
      const count = Number(row.cnt || 0);
      const current = bySlug.get(slug);
      if (current) {
        current.article_count = (current.article_count || 0) + count;
      } else {
        bySlug.set(slug, buildAuthorProfile({ name: displayName, article_count: count }));
      }
    }

    return Array.from(bySlug.values())
      .filter((a) => (a.article_count || 0) > 0)
      .sort((a, b) => (b.article_count || 0) - (a.article_count || 0));
  }, 300000);
}

/** Resolve a single public author profile by URL slug or raw author name. */
export async function getAuthorBySlugDB(slugOrName: string): Promise<AuthorProfile | null> {
  const targetSlug = authorNameToSlug(slugOrName);
  const authors = await getAuthorsDB();
  const matched = authors.find((a) => a.slug === targetSlug);
  if (matched) return matched;

  // Fallback for a newly added reporter without published articles yet.
  const reporterRows = await queryRows('SELECT name, email, role, avatar_url, bio FROM reporters');
  for (const r of reporterRows as any[]) {
    if (authorNameToSlug(r.name) === targetSlug) {
      return buildAuthorProfile({ ...r, article_count: 0 });
    }
  }
  return null;
}

export async function getArticlesByAuthorDB(
  authorNameOrSlug: string,
  count: number = 15,
  offset: number = 0,
) {
  const aliases = getAuthorAliases(authorNameOrSlug);
  const cacheKey = `author_arts_${authorNameToSlug(authorNameOrSlug)}_${count}_${offset}`;
  return queryCache.get(cacheKey, async () => {
    const placeholders = aliases.map(() => '?').join(', ');
    const rows = await queryRows(
      `SELECT a.*, c.name as category_name, c.slug as category_slug, c.color as category_color
       FROM articles a
       LEFT JOIN categories c ON a.category_id = c.id
       WHERE a.author IN (${placeholders}) AND a.status = 'Published'
       ORDER BY a.created_at DESC LIMIT ? OFFSET ?`,
      [...aliases, count, offset]
    );
    return rows.map(normalizeArticle);
  });
}

export async function getArticlesByAuthorCountDB(authorNameOrSlug: string): Promise<number> {
  const aliases = getAuthorAliases(authorNameOrSlug);
  const cacheKey = `author_count_${authorNameToSlug(authorNameOrSlug)}`;
  return queryCache.get(cacheKey, async () => {
    const placeholders = aliases.map(() => '?').join(', ');
    const rows = await queryRows(
      `SELECT COUNT(*) as total
       FROM articles
       WHERE author IN (${placeholders}) AND status = 'Published'`,
      aliases
    );
    return Number(rows[0]?.total ?? 0);
  });
}

/** Look up an optional article slug redirect target in DB (returns null if table absent or not mapped). */
export async function getArticleRedirectTargetDB(oldSlug: string): Promise<string | null> {
  return queryCache.get(`redirect_${oldSlug}`, async () => {
    try {
      const rows = await queryRows(
        'SELECT target_slug FROM article_redirects WHERE old_slug = ? LIMIT 1',
        [oldSlug]
      );
      return rows.length > 0 ? String(rows[0].target_slug) : null;
    } catch {
      return null;
    }
  }, 300000);
}

// ------- ADVERTISEMENT & CACHE INVALIDATION HELPERS -------

/** Fetch live active advertisements using QueryCache + safe JS filtering by position/date. */
export async function getActiveAdsDB(position?: string, articleDate?: Date | string | null) {
  const allActiveAds = await queryCache.get('active_ads_live', () => queryRows(
    `SELECT * FROM advertisements
     WHERE active = 1
       AND (expires_at IS NULL OR expires_at > NOW())
       AND (starts_at IS NULL OR starts_at <= NOW())
     ORDER BY id DESC`
  ), 60000);

  const cutoffMs = articleDate ? new Date(articleDate).getTime() : null;

  return allActiveAds.filter((ad: any) => {
    if (position) {
      const posList = (ad.position || '').split(',').map((p: string) => p.trim()).filter(Boolean);
      if (posList.length > 0 && !posList.includes(position)) {
        return false;
      }
    }
    if (cutoffMs !== null && !Number.isNaN(cutoffMs)) {
      const adDateVal = ad.starts_at ?? ad.created_at;
      if (adDateVal && new Date(adDateVal).getTime() > cutoffMs) {
        return false;
      }
    }
    return true;
  });
}

export function invalidateArticleCache(slug?: string): void {
  if (slug) {
    queryCache.delete(`article_${slug}`);
  }
  queryCache.invalidatePrefix(
    'latest_',
    'trending_',
    'cat_',
    'related_',
    'featured',
    'search_',
    'all_categories',
    'sitemap_articles',
  );
}

export function invalidateCategoryCache(): void {
  queryCache.invalidatePrefix('all_categories', 'cat_', 'sitemap_articles');
}

export function invalidateAdsCache(): void {
  queryCache.invalidatePrefix('active_ads_');
}

export function invalidateReporterCache(): void {
  queryCache.invalidatePrefix('all_authors', 'author_arts_', 'author_count_');
}
