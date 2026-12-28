const MAX_ARTICLE_SLUG_BYTES = 180;
const TRAILING_DANGLING_HALANT_OR_DASH = new RegExp('[\\u094D-]+$', 'g');
const DISALLOWED_SLUG_CHARS = new RegExp('[^\\p{L}\\p{N}\\p{M}\\s-]', 'gu');
const ZERO_WIDTH_CHARS = /[\u200B-\u200D\uFEFF]/g;
const SEPARATOR_PUNCTUATION = /[।|,;:!?/\\()[\]{}"'“”‘’–—.]+/g;
const utf8Encoder = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;

function utf8ByteLength(text: string): number {
  if (utf8Encoder) return utf8Encoder.encode(text).length;
  return Buffer.byteLength(text, 'utf8');
}

/**
 * Truncate UTF-8 text so its byte length stays within maxBytes without
 * splitting multi-byte characters or stripping Hindi vowel signs (matras).
 */
export function truncateUtf8ByBytes(text: string, maxBytes: number): string {
  if (!text || maxBytes <= 0) return '';

  const normalized = text.normalize('NFC');
  if (utf8ByteLength(normalized) <= maxBytes) return normalized;

  let result = '';
  let byteCount = 0;

  for (const char of normalized) {
    const charBytes = utf8ByteLength(char);
    if (byteCount + charBytes > maxBytes) break;
    result += char;
    byteCount += charBytes;
  }

  // Drop only trailing hyphens or dangling halant (्), never valid Hindi vowel matras.
  return result.replace(TRAILING_DANGLING_HALANT_OR_DASH, '').replace(/^-+|-+$/g, '');
}

/**
 * Build a URL-safe, Linux filename-safe Hindi URL slug from title (or an explicit customSlug).
 * Truncates long headlines cleanly at complete hyphenated word boundaries within maxBytes.
 */
export function createArticleSlug(
  title: string,
  customSlug?: string | null,
  maxBytes: number = MAX_ARTICLE_SLUG_BYTES,
  fallbackTimestamp: number = Date.now(),
): string {
  const slugSource = customSlug && customSlug.trim().length > 0 ? customSlug : title;
  const cleaned = slugSource
    .normalize('NFC')
    .replace(ZERO_WIDTH_CHARS, '')
    .replace(/(\d),(?=\d)/g, '$1')
    .replace(/(\d)\.(?=\d)/g, '$1-')
    .replace(SEPARATOR_PUNCTUATION, ' ')
    .toLowerCase()
    .replace(DISALLOWED_SLUG_CHARS, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');

  let truncated = truncateUtf8ByBytes(cleaned, maxBytes);
  if (utf8ByteLength(cleaned) > maxBytes && cleaned[truncated.length] !== '-') {
    const lastHyphen = truncated.lastIndexOf('-');
    if (lastHyphen > truncated.length * 0.35) {
      truncated = truncated.slice(0, lastHyphen).replace(/^-+|-+$/g, '');
    }
  }

  if (!truncated || truncated.replace(/-/g, '').length === 0) {
    return `article-${fallbackTimestamp}`;
  }

  // Avoid bare numeric slugs like /article/105.
  if (/^\d+$/.test(truncated)) {
    return truncateUtf8ByBytes(`news-${truncated}-${fallbackTimestamp}`, maxBytes);
  }

  return truncated;
}
