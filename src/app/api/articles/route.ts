import { NextRequest, NextResponse } from 'next/server';
import pool from '@/lib/db';
import { getAuthorAliases, normalizeAuthorDisplayName } from '@/lib/author';
import { countPlainTextWords } from '@/lib/seo';
import { createArticleSlug, truncateUtf8ByBytes } from '@/lib/slug';
import { revalidateArticleRoutes } from '@/lib/revalidation';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

function buildFilterWhereClause(params: {
  category: string | null;
  status: string | null;
  featured: string | null;
  search: string | null;
  author: string | null;
}): { whereSql: string; values: (string | number | boolean)[] } {
  let whereSql = ' WHERE 1=1';
  const values: (string | number | boolean)[] = [];

  if (params.category) {
    whereSql += ' AND c.slug = ?';
    values.push(params.category);
  }
  if (params.status) {
    whereSql += ' AND a.status = ?';
    values.push(params.status);
  }
  if (params.featured === 'true') {
    whereSql += ' AND a.featured = TRUE';
  }
  if (params.search) {
    whereSql += ' AND (a.title LIKE ? OR a.excerpt LIKE ? OR a.tags LIKE ?)';
    const searchTerm = `%${params.search}%`;
    values.push(searchTerm, searchTerm, searchTerm);
  }
  if (params.author) {
    const aliases = getAuthorAliases(params.author);
    whereSql += ` AND a.author IN (${aliases.map(() => '?').join(', ')})`;
    values.push(...aliases);
  }

  return { whereSql, values };
}

// GET /api/articles — Fetch all articles (with optional filters)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const status = searchParams.get('status');
    const featured = searchParams.get('featured');
    const search = searchParams.get('search');
    const author = searchParams.get('author');
    const quality = searchParams.get('quality');
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '50', 10) || 50));
    const offset = Math.max(0, parseInt(searchParams.get('offset') || '0', 10) || 0);
    const sort = searchParams.get('sort') || 'created_at';
    const order = searchParams.get('order') || 'DESC';

    const { whereSql, values } = buildFilterWhereClause({
      category,
      status: quality === 'thin' && !status ? 'Published' : status,
      featured,
      search,
      author,
    });

    if (quality === 'thin') {
      // Compute plain-text word count in Node so Devanagari HTML counts stay accurate across MySQL versions.
      const [allRows] = await pool.query<RowDataPacket[]>(
        `SELECT a.id, a.slug, a.title, a.excerpt, a.author, a.status, a.views, a.read_time,
                a.created_at, a.updated_at, a.content, c.name as category_name, c.slug as category_slug
         FROM articles a
         LEFT JOIN categories c ON a.category_id = c.id
         ${whereSql}
         ORDER BY a.created_at DESC`,
        values
      );

      const thinRows = allRows
        .map((row) => ({
          ...row,
          word_count: countPlainTextWords(row.content),
          content: undefined,
        }))
        .filter((row) => row.word_count < 300)
        .sort((a, b) => a.word_count - b.word_count);

      const total = thinRows.length;
      return NextResponse.json({
        articles: thinRows.slice(offset, offset + limit),
        pagination: { total, limit, offset, pages: Math.ceil(total / limit) },
      });
    }

    const allowedSorts = ['created_at', 'views', 'title', 'updated_at'];
    const safeSort = allowedSorts.includes(sort) ? sort : 'created_at';
    const safeOrder = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT a.*, c.name as category_name, c.slug as category_slug, c.color as category_color
       FROM articles a
       LEFT JOIN categories c ON a.category_id = c.id
       ${whereSql}
       ORDER BY a.${safeSort} ${safeOrder} LIMIT ? OFFSET ?`,
      [...values, limit, offset]
    );

    const articlesWithWords = rows.map((row) => ({
      ...row,
      word_count: countPlainTextWords(row.content),
    }));

    const [countResult] = await pool.query<RowDataPacket[]>(
      `SELECT COUNT(*) as total
       FROM articles a
       LEFT JOIN categories c ON a.category_id = c.id
       ${whereSql}`,
      values
    );
    const total = countResult[0].total;

    return NextResponse.json({
      articles: articlesWithWords,
      pagination: { total, limit, offset, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error('GET /api/articles error:', error);
    return NextResponse.json({ error: 'Failed to fetch articles' }, { status: 500 });
  }
}

// POST /api/articles — Create a new article
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      title,
      excerpt,
      content,
      image_url,
      meta_title,
      url_slug,
      meta_description,
      category_ids,
      author,
      status,
      tags,
      featured,
      read_time,
    } = body;
    const category_id = Array.isArray(category_ids) && category_ids.length > 0 ? category_ids[0] : null;

    if (!title) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    const slugSeed =
      typeof url_slug === 'string' && url_slug.trim().length > 0
        ? url_slug.trim()
        : undefined;

    // Generate a UTF-8 byte-bounded Hindi URL slug from the headline unless explicitly overridden.
    const baseSlug = createArticleSlug(title, slugSeed, 180);

    // Check slug uniqueness
    const [existing] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM articles WHERE slug = ?',
      [baseSlug]
    );

    const finalSlug =
      existing.length > 0
        ? `${truncateUtf8ByBytes(baseSlug, 165)}-${Date.now()}`
        : baseSlug;

    const normalizedAuthor = normalizeAuthorDisplayName(author);

    const [result] = await pool.query<ResultSetHeader>(
      `INSERT INTO articles (slug, title, excerpt, content, image_url, meta_title, meta_description, category_id, author, status, tags, featured, read_time)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        finalSlug,
        title,
        excerpt || null,
        content || null,
        image_url || null,
        meta_title || null,
        meta_description || null,
        category_id || null,
        normalizedAuthor,
        status || 'Draft',
        tags || null,
        featured || false,
        read_time || '3 min',
      ]
    );

    // Insert into article_categories junction table
    if (Array.isArray(category_ids) && category_ids.length > 0) {
      for (const catId of category_ids) {
        await pool.query('INSERT IGNORE INTO article_categories (article_id, category_id) VALUES (?, ?)', [result.insertId, catId]);
      }
    }

    // Fetch the created article
    const [newArticle] = await pool.query<RowDataPacket[]>(
      `SELECT a.*, c.name as category_name, c.slug as category_slug
       FROM articles a LEFT JOIN categories c ON a.category_id = c.id
       WHERE a.id = ?`,
      [result.insertId]
    );

    revalidateArticleRoutes(finalSlug, [newArticle[0]?.category_slug]);

    return NextResponse.json({ success: true, article: newArticle[0] }, { status: 201 });
  } catch (error) {
    console.error('POST /api/articles error:', error);
    return NextResponse.json({ error: 'Failed to create article' }, { status: 500 });
  }
}
