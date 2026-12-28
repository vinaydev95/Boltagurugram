/**
 * Static edge-safe 301 redirect map for cleaned/consolidated article slugs.
 * Populate entries here in lockstep with `node scripts/phase-b-cleanup.mjs --apply`
 * so legacy slugs issue an HTTP 301 permanent redirect immediately at middleware.
 */
export const ARTICLE_SLUG_REDIRECTS: Record<string, string> = {};

/** Resolve a permanent redirect target path for legacy article URLs, if mapped. */
export function resolveArticleSlugRedirectPath(pathname: string): string | null {
  if (!pathname.startsWith('/article/')) return null;
  const rawSegment = pathname.slice('/article/'.length);
  if (!rawSegment || rawSegment.includes('/')) return null;

  let decodedSlug: string;
  try {
    decodedSlug = decodeURIComponent(rawSegment);
  } catch {
    decodedSlug = rawSegment;
  }

  const target = ARTICLE_SLUG_REDIRECTS[decodedSlug] || ARTICLE_SLUG_REDIRECTS[rawSegment];
  if (!target || target === decodedSlug) return null;
  return `/article/${encodeURIComponent(target)}`;
}
