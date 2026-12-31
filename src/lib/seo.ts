const DEVANAGARI_RE = /[\u0900-\u097F]/;

export interface EditorialQualityReport {
  wordCount: number;
  hasSubheadings: boolean;
  hasFeaturedImage: boolean;
  hasMetaDescription: boolean;
  excerptDiffersFromHeadline: boolean;
  metaTitleLanguageMismatch: boolean;
  warnings: string[];
}

/** Return true when text contains Hindi Devanagari script characters. */
export function hasDevanagari(text?: string | null): boolean {
  if (!text) return false;
  return DEVANAGARI_RE.test(text);
}

/** Convert rich HTML article content into clean plain text for accurate word counting. */
export function stripHtmlToText(html?: string | null): string {
  if (!html) return '';
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&[a-z]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Count visible words inside an HTML or plain-text article body. */
export function countPlainTextWords(html?: string | null): number {
  const plain = stripHtmlToText(html);
  if (!plain) return 0;
  return plain.split(/\s+/).length;
}

/**
 * Prevent English slug-seed meta_title values from overriding Hindi article <title> tags
 * when the headline itself is written in Hindi Devanagari.
 */
export function resolveSeoArticleTitle(article: {
  title: string;
  meta_title?: string | null;
}): string {
  const headline = (article.title || '').trim();
  const metaTitle = (article.meta_title || '').trim();

  if (!metaTitle) {
    return `${headline} | Bolta Gurugram`;
  }

  if (hasDevanagari(headline) && !hasDevanagari(metaTitle)) {
    return `${headline} | Bolta Gurugram`;
  }

  return metaTitle.includes('Bolta Gurugram') ? metaTitle : `${metaTitle} | Bolta Gurugram`;
}

/** Resolve lead description without duplicating the headline. */
export function resolveArticleDescription(article: {
  title: string;
  excerpt?: string | null;
  meta_description?: string | null;
}): string {
  const metaDesc = (article.meta_description || '').trim();
  const excerpt = (article.excerpt || '').trim();
  const title = (article.title || '').trim();

  if (metaDesc && (!hasDevanagari(title) || hasDevanagari(metaDesc))) {
    return metaDesc;
  }
  if (excerpt && excerpt !== title) {
    return excerpt;
  }
  return metaDesc || excerpt || `${title} - Bolta Gurugram`;
}

/** Normalize relative image paths into absolute HTTPS URLs for OpenGraph, schema, and RSS. */
export function resolveAbsoluteAssetUrl(
  assetUrl?: string | null,
  fallbackPath: string = '/logo.png',
  baseUrl: string = 'https://boltagurugram.com',
): string {
  const raw = (assetUrl || '').trim() || fallbackPath;
  if (/^https?:\/\//i.test(raw)) return raw;
  const normalizedPath = raw.startsWith('/') ? raw : `/${raw}`;
  return `${baseUrl}${normalizedPath}`;
}

/** Evaluate AdSense / SEO readiness signals for CMS editors before publishing. */
export function evaluateArticleQuality(input: {
  headline: string;
  excerpt?: string;
  content: string;
  imageUrl?: string;
  metaTitle?: string;
  metaDesc?: string;
}): EditorialQualityReport {
  const wordCount = countPlainTextWords(input.content);
  const hasSubheadings = /<h[2-4]\b/i.test(input.content || '');
  const hasFeaturedImage = Boolean((input.imageUrl || '').trim());
  const hasMetaDescription = Boolean((input.metaDesc || '').trim());
  const excerptDiffersFromHeadline =
    Boolean((input.excerpt || '').trim()) &&
    (input.excerpt || '').trim() !== (input.headline || '').trim();
  const metaTitleLanguageMismatch =
    hasDevanagari(input.headline) &&
    Boolean((input.metaTitle || '').trim()) &&
    !hasDevanagari(input.metaTitle);

  const warnings: string[] = [];
  if (wordCount < 300) {
    warnings.push(`Short article (${wordCount} words). Aim for 350–500+ words with full context.`);
  }
  if (!hasSubheadings && wordCount >= 200) {
    warnings.push('Add at least one H2/H3 subheading to improve readability.');
  }
  if (!hasFeaturedImage) {
    warnings.push('Add a featured image.');
  }
  if (!hasMetaDescription) {
    warnings.push('Add a concise Hindi Meta Description (120–150 chars).');
  }
  if (!excerptDiffersFromHeadline) {
    warnings.push('Write a distinct Excerpt instead of repeating the headline.');
  }
  if (metaTitleLanguageMismatch) {
    warnings.push('Meta Title appears to be in English for a Hindi headline; write Meta Title in Hindi.');
  }

  return {
    wordCount,
    hasSubheadings,
    hasFeaturedImage,
    hasMetaDescription,
    excerptDiffersFromHeadline,
    metaTitleLanguageMismatch,
    warnings,
  };
}

/** Derive a distinct excerpt from article copy when editors leave Excerpt blank or duplicate the headline. */
export function resolveFallbackExcerpt(
  input: {
    excerpt?: string | null;
    metaDesc?: string | null;
    content?: string | null;
    headline?: string | null;
  },
  maxLength: number = 180,
): string {
  const headline = (input.headline || '').trim();
  const explicit = (input.excerpt || '').trim();
  if (explicit && explicit !== headline) {
    return explicit;
  }

  const metaDesc = (input.metaDesc || '').trim();
  if (metaDesc && metaDesc !== headline && (!hasDevanagari(headline) || hasDevanagari(metaDesc))) {
    return metaDesc.length <= maxLength ? metaDesc : `${metaDesc.slice(0, maxLength - 1).trimEnd()}…`;
  }

  const plainBody = stripHtmlToText(input.content)
    .replace(/^gurugram\s*[-–—:]\s*/i, '')
    .trim();

  if (plainBody) {
    const firstSentenceMatch = plainBody.match(/^(.{40,}?[।.!?])\s*/);
    if (firstSentenceMatch && firstSentenceMatch[1].length <= maxLength && firstSentenceMatch[1] !== headline) {
      return firstSentenceMatch[1];
    }
    if (plainBody.length <= maxLength && plainBody !== headline) {
      return plainBody;
    }
    const sliced = plainBody.slice(0, maxLength);
    const lastSpace = sliced.lastIndexOf(' ');
    const clipped = (lastSpace > 40 ? sliced.slice(0, lastSpace) : sliced).trim();
    if (clipped && clipped !== headline) {
      return `${clipped}…`;
    }
  }

  return explicit || metaDesc || headline.slice(0, maxLength);
}
