#!/usr/bin/env node
/**
 * Phase B database cleanup & Hindi slug migration script.
 * Migrates legacy English, broken vowel-stripped Hindi, numeric, article-ID, and oversized (>180B)
 * article slugs to clean word-bounded Hindi slugs (<=180 UTF-8 bytes) with 1-hop 301 redirects.
 *
 * Usage:
 *   node scripts/phase-b-cleanup.mjs            (dry-run preview; makes no changes)
 *   node scripts/phase-b-cleanup.mjs --apply    (applies DB updates & writes src/lib/article-redirects.ts)
 */
import fs from 'node:fs';
import path from 'node:path';
import mysql from 'mysql2/promise';

const apply = process.argv.includes('--apply');
const MAX_SLUG_BYTES = 180;
const TRAILING_DANGLING_HALANT_OR_DASH = /[\u094D-]+$/g;
const DISALLOWED_SLUG_CHARS = /[^\p{L}\p{N}\p{M}\s-]/gu;
const ZERO_WIDTH_CHARS = /[\u200B-\u200D\uFEFF]/g;
const SEPARATOR_PUNCTUATION = /[।|,;:!?/\\()[\]{}"'“”‘’–—.]+/g;

// Duplicate stories verified during editorial audit: draftId -> canonical winnerId.
const DUPLICATE_CONSOLIDATIONS = new Map([
  [30, 31],
  [214, 260],
]);

function loadEnv() {
  const env = { ...process.env };
  const envFile = path.join(process.cwd(), '.env.local');
  if (fs.existsSync(envFile)) {
    for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([^#=]+?)\s*=\s*(.*)\s*$/);
      if (m && !env[m[1]]) env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
    }
  }
  return env;
}

function truncateUtf8ByBytes(text, maxBytes) {
  if (!text || maxBytes <= 0) return '';
  const normalized = text.normalize('NFC');
  if (Buffer.byteLength(normalized, 'utf8') <= maxBytes) return normalized;

  let result = '';
  let byteCount = 0;
  for (const ch of normalized) {
    const chBytes = Buffer.byteLength(ch, 'utf8');
    if (byteCount + chBytes > maxBytes) break;
    result += ch;
    byteCount += chBytes;
  }
  return result.replace(TRAILING_DANGLING_HALANT_OR_DASH, '').replace(/^-+|-+$/g, '');
}

function createHindiSlug(title, maxBytes = MAX_SLUG_BYTES) {
  const cleaned = (title || '')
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
  if (Buffer.byteLength(cleaned, 'utf8') > maxBytes && cleaned[truncated.length] !== '-') {
    const lastHyphen = truncated.lastIndexOf('-');
    if (lastHyphen > truncated.length * 0.35) {
      truncated = truncated.slice(0, lastHyphen).replace(/^-+|-+$/g, '');
    }
  }
  return truncated;
}

function isCleanExistingHindiSlug(slug) {
  if (!slug) return false;
  const hasDeva = /[\u0900-\u097F]/.test(slug);
  const hasMatra = /[\u093E-\u094F\u0901-\u0903\u093C]/.test(slug);
  const hasNonAsciiNonDeva = /[^\x00-\x7F\u0900-\u097F]/.test(slug);
  return hasDeva && hasMatra && !hasNonAsciiNonDeva && Buffer.byteLength(slug, 'utf8') <= MAX_SLUG_BYTES;
}

async function run() {
  const env = loadEnv();
  const pool = mysql.createPool({
    host: env.DB_HOST,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    database: env.DB_NAME,
    port: Number(env.DB_PORT || 3306),
  });

  console.log(`Phase B DB Cleanup mode: ${apply ? 'APPLY' : 'DRY-RUN'}`);

  const [adminRows] = await pool.query('SELECT COUNT(*) as cnt FROM articles WHERE author = "Admin"');
  console.log(`Articles authored by "Admin" -> "Editorial Desk": ${adminRows[0].cnt}`);

  const [rows] = await pool.query('SELECT id, slug, title, status FROM articles ORDER BY id ASC');
  const usedSlugs = new Map();
  const finalSlugById = new Map();

  // Pass 1: preserve existing clean byte-bounded Hindi slugs on non-duplicate articles.
  for (const row of rows) {
    if (DUPLICATE_CONSOLIDATIONS.has(row.id)) continue;
    if (isCleanExistingHindiSlug(row.slug) && !usedSlugs.has(row.slug)) {
      usedSlugs.set(row.slug, row.id);
      finalSlugById.set(row.id, row.slug);
    }
  }

  // Pass 2: assign Hindi slugs to all remaining canonical articles.
  for (const row of rows) {
    if (DUPLICATE_CONSOLIDATIONS.has(row.id) || finalSlugById.has(row.id)) continue;

    let base = createHindiSlug(row.title, MAX_SLUG_BYTES);
    if (!base || !/[\u0900-\u097F]/.test(base)) {
      base = `news-${row.id}`;
    }

    let candidate = base;
    if (usedSlugs.has(candidate)) {
      candidate = `${truncateUtf8ByBytes(base, MAX_SLUG_BYTES - 12)}-${row.id}`;
    }
    while (usedSlugs.has(candidate)) {
      candidate = `${candidate}-v2`;
    }

    usedSlugs.set(candidate, row.id);
    finalSlugById.set(row.id, candidate);
  }

  // Pass 3: give consolidated duplicate Drafts a distinct draft slug so canonical winners keep clean URLs.
  for (const row of rows) {
    if (!DUPLICATE_CONSOLIDATIONS.has(row.id)) continue;
    let base = createHindiSlug(row.title, MAX_SLUG_BYTES - 12);
    if (!base) base = 'duplicate-article';
    const draftSlug = `${base}-draft-${row.id}`;
    usedSlugs.set(draftSlug, row.id);
    finalSlugById.set(row.id, draftSlug);
  }

  const slugUpdates = [];
  const dupUpdates = [];
  let maxTargetBytes = 0;

  for (const row of rows) {
    const nextSlug = finalSlugById.get(row.id);
    const bytes = Buffer.byteLength(nextSlug, 'utf8');
    if (bytes > maxTargetBytes) maxTargetBytes = bytes;

    if (DUPLICATE_CONSOLIDATIONS.has(row.id)) {
      const winnerId = DUPLICATE_CONSOLIDATIONS.get(row.id);
      const winnerSlug = finalSlugById.get(winnerId);
      dupUpdates.push({
        id: row.id,
        fromSlug: row.slug,
        draftSlug: nextSlug,
        winnerId,
        winnerSlug,
        status: row.status,
      });
    } else if (nextSlug !== row.slug) {
      slugUpdates.push({ id: row.id, from: row.slug, to: nextSlug, bytes });
    }
  }

  console.log(`Total articles scanned: ${rows.length}`);
  console.log(`Already clean Hindi slugs unchanged: ${rows.length - slugUpdates.length - dupUpdates.length}`);
  console.log(`Planned Hindi slug migrations: ${slugUpdates.length} (max target UTF-8 bytes: ${maxTargetBytes})`);
  console.log(`Planned duplicate consolidations: ${dupUpdates.length}`);

  if (apply) {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS article_redirects (
        old_slug VARCHAR(255) PRIMARY KEY,
        target_slug VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      await conn.query(
        `UPDATE reporters
         SET bio = COALESCE(NULLIF(bio, ''), 'Over 5 years of local reporting experience covering Gurugram administration, civic issues, police beat, and Haryana political developments.'),
             avatar_url = COALESCE(NULLIF(avatar_url, ''), '/images/authors/sahil-manchanda.jpg')
         WHERE name = 'Sahil Manchanda'`
      );

      await conn.query("UPDATE articles SET author = 'Editorial Desk' WHERE author = 'Admin'");

      const redirectPairs = [];
      for (const dup of dupUpdates) {
        await conn.query("UPDATE articles SET status = 'Draft', slug = ? WHERE id = ?", [dup.draftSlug, dup.id]);
        if (dup.fromSlug && dup.fromSlug !== dup.winnerSlug) {
          redirectPairs.push([dup.fromSlug, dup.winnerSlug]);
        }
      }

      // Park any current slugs in RDS that collide with target slugs in this batch before bulk rename.
      const currentIdBySlug = new Map(rows.map((r) => [r.slug, r.id]));
      const remainingIds = new Set(slugUpdates.map((u) => u.id));
      const blockerIds = [];
      const runnableUpdates = [];

      for (const item of slugUpdates) {
        const holderId = currentIdBySlug.get(item.to);
        if (holderId !== undefined && holderId !== item.id) {
          if (remainingIds.has(holderId)) {
            blockerIds.push(holderId);
          } else {
            console.warn(`SKIPPED slug rename for ID ${item.id}: target ${item.to} already held by ID ${holderId}`);
            continue;
          }
        }
        runnableUpdates.push(item);
      }

      if (blockerIds.length > 0) {
        await conn.query(
          "UPDATE articles SET slug = CONCAT('__pending-slug-', id) WHERE id IN (?)",
          [blockerIds]
        );
      }

      const CHUNK_SIZE = 100;
      for (let i = 0; i < runnableUpdates.length; i += CHUNK_SIZE) {
        const chunk = runnableUpdates.slice(i, i + CHUNK_SIZE);
        const caseSql = chunk.map(() => 'WHEN ? THEN ?').join(' ');
        const params = [];
        for (const item of chunk) {
          params.push(item.id, item.to);
          if (item.from && item.from !== item.to) {
            redirectPairs.push([item.from, item.to]);
          }
        }
        params.push(chunk.map((item) => item.id));
        await conn.query(
          `UPDATE articles SET slug = CASE id ${caseSql} END WHERE id IN (?)`,
          params
        );
      }

      for (let i = 0; i < redirectPairs.length; i += CHUNK_SIZE) {
        const chunk = redirectPairs.slice(i, i + CHUNK_SIZE);
        await conn.query(
          'INSERT INTO article_redirects (old_slug, target_slug) VALUES ? ON DUPLICATE KEY UPDATE target_slug = VALUES(target_slug)',
          [chunk]
        );
      }

      await conn.query('DELETE FROM article_redirects WHERE old_slug = target_slug OR old_slug LIKE "__pending-slug-%"');

      // Flatten any multi-hop chains in DB before writing static edge map.
      const [allRedirects] = await conn.query('SELECT old_slug, target_slug FROM article_redirects ORDER BY old_slug');
      const redirectMap = new Map(allRedirects.map((r) => [r.old_slug, r.target_slug]));
      const flattened = [];
      const chainUpdates = [];

      for (const [oldSlug] of redirectMap.entries()) {
        let cur = redirectMap.get(oldSlug);
        const seen = new Set([oldSlug]);
        while (cur && redirectMap.has(cur) && !seen.has(cur)) {
          seen.add(cur);
          cur = redirectMap.get(cur);
        }
        if (cur && cur !== oldSlug) {
          flattened.push([oldSlug, cur]);
          if (cur !== redirectMap.get(oldSlug)) {
            chainUpdates.push([oldSlug, cur]);
          }
        }
      }

      for (let i = 0; i < chainUpdates.length; i += CHUNK_SIZE) {
        const chunk = chainUpdates.slice(i, i + CHUNK_SIZE);
        await conn.query(
          'INSERT INTO article_redirects (old_slug, target_slug) VALUES ? ON DUPLICATE KEY UPDATE target_slug = VALUES(target_slug)',
          [chunk]
        );
      }

      await conn.commit();
      console.log(`Updated ${runnableUpdates.length} article slugs in RDS.`);

      const entries = flattened
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([oldSlug, targetSlug]) => `  ${JSON.stringify(oldSlug)}: ${JSON.stringify(targetSlug)},`)
        .join('\n');

      const tsOut = `/**
 * Static edge-safe 301 redirect map for cleaned/consolidated article slugs.
 * Populate entries here in lockstep with \`node scripts/phase-b-cleanup.mjs --apply\`
 * so legacy slugs issue an HTTP 301 permanent redirect immediately at middleware.
 */
export const ARTICLE_SLUG_REDIRECTS: Record<string, string> = {
${entries}
};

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
  return \`/article/\${encodeURIComponent(target)}\`;
}
`;
      fs.writeFileSync(path.join(process.cwd(), 'src/lib/article-redirects.ts'), tsOut, 'utf8');
      console.log(`Synced ${flattened.length} 1-hop redirects into src/lib/article-redirects.ts`);
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  } else {
    console.log('Sample planned migrations (first 5):');
    for (const s of slugUpdates.slice(0, 5)) {
      console.log(`  ID ${s.id}: ${s.from} -> ${s.to} (${s.bytes}B)`);
    }
  }

  await pool.end();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
