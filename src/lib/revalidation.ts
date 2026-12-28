import { revalidatePath } from 'next/cache';
import {
  invalidateAdsCache,
  invalidateArticleCache,
  invalidateCategoryCache,
  invalidateReporterCache,
} from '@/lib/db-queries';

function safeRevalidatePath(path: string, type?: 'page' | 'layout'): void {
  try {
    if (type) {
      revalidatePath(path, type);
    } else {
      revalidatePath(path);
    }
  } catch (error) {
    console.error(`revalidatePath failed for ${path}:`, error);
  }
}

/** Purge in-memory caches and Next.js ISR caches affected by an article change. */
export function revalidateArticleRoutes(slug?: string, categorySlugs: Array<string | null | undefined> = []): void {
  invalidateArticleCache(slug);
  invalidateReporterCache();

  safeRevalidatePath('/');
  safeRevalidatePath('/authors');
  safeRevalidatePath('/author', 'layout');
  safeRevalidatePath('/sitemap.xml');
  safeRevalidatePath('/feed.xml');
  safeRevalidatePath('/rss.xml');

  if (slug) {
    safeRevalidatePath(`/article/${slug}`);
    const encoded = encodeURIComponent(slug);
    if (encoded !== slug) {
      safeRevalidatePath(`/article/${encoded}`);
    }
  }

  for (const catSlug of categorySlugs) {
    if (!catSlug) continue;
    safeRevalidatePath(`/category/${catSlug}`, 'layout');
    const encodedCat = encodeURIComponent(catSlug);
    if (encodedCat !== catSlug) {
      safeRevalidatePath(`/category/${encodedCat}`, 'layout');
    }
  }
}

/** Purge in-memory caches and Next.js ISR caches affected by category edits. */
export function revalidateCategoryRoutes(categorySlugs: Array<string | null | undefined> = []): void {
  invalidateCategoryCache();
  safeRevalidatePath('/', 'layout');
  safeRevalidatePath('/sitemap.xml');

  for (const catSlug of categorySlugs) {
    if (!catSlug) continue;
    safeRevalidatePath(`/category/${catSlug}`, 'layout');
  }
}

/** Purge cached ad queries and public layout caches after ad mutations. */
export function revalidateAdRoutes(): void {
  invalidateAdsCache();
  safeRevalidatePath('/', 'layout');
}

/** Purge author directory and author profile pages after reporter CRUD. */
export function revalidateReporterRoutes(): void {
  invalidateReporterCache();
  invalidateArticleCache();
  safeRevalidatePath('/authors');
  safeRevalidatePath('/author', 'layout');
  safeRevalidatePath('/article', 'layout');
  safeRevalidatePath('/sitemap.xml');
}
