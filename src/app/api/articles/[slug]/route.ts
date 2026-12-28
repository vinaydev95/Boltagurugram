import { NextRequest, NextResponse } from 'next/server';
import pool from '@/lib/db';
import { normalizeAuthorDisplayName } from '@/lib/author';
import { createArticleSlug, truncateUtf8ByBytes } from '@/lib/slug';
import { revalidateArticleRoutes } from '@/lib/revalidation';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

// GET /api/articles/[slug] — Fetch single article by slug
export async function GET(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const decodedSlug = decodeURIComponent(params.slug);

    // Fetch article with category info
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT a.*, c.name as category_name, c.slug as category_slug, c.color as category_color
       FROM articles a
       LEFT JOIN categories c ON a.category_id = c.id
       WHERE a.slug = ?`,
      [decodedSlug]
    );

    if (rows.length === 0) {
      return NextResponse.json({ error: 'Article not found' }, { status: 404 });
    }

    const article = rows[0];

    // Fetch all category IDs from junction table
    const [catRows] = await pool.query<RowDataPacket[]>(
      'SELECT category_id FROM article_categories WHERE article_id = ?',
      [article.id]
    );
    article.category_ids = catRows.map(row => row.category_id);


    // Fetch related articles (same category, exclude current)
    const [related] = await pool.query<RowDataPacket[]>(
      `SELECT a.slug, a.title, a.excerpt, a.views, a.read_time, a.created_at,
              c.name as category_name, c.slug as category_slug
       FROM articles a
       LEFT JOIN categories c ON a.category_id = c.id
       WHERE a.category_id = ? AND a.slug != ? AND a.status = 'Published'
       ORDER BY a.created_at DESC LIMIT 4`,
      [article.category_id, decodedSlug]
    );

    return NextResponse.json({ article, related });
  } catch (error: any) {
    console.error('GET /api/articles/[slug] error:', error);
    return NextResponse.json({ error: error.message || 'Failed to fetch article' }, { status: 500 });
  }
}

// PUT /api/articles/[slug] — Update article
export async function PUT(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const decodedSlug = decodeURIComponent(params.slug);
    const body = await request.json();
    const { title, excerpt, content, image_url, meta_title, url_slug, meta_description, category_ids, author, status, tags, featured, read_time } = body;
    const category_id = Array.isArray(category_ids) && category_ids.length > 0 ? category_ids[0] : null;

    // Check if article exists (and capture previous title and category slug for revalidation)
    const [existing] = await pool.query<RowDataPacket[]>(
      `SELECT a.id, a.title, c.slug as category_slug
       FROM articles a LEFT JOIN categories c ON a.category_id = c.id
       WHERE a.slug = ?`,
      [decodedSlug]
    );

    if (existing.length === 0) {
      return NextResponse.json({ error: 'Article not found' }, { status: 404 });
    }

    // Build update query dynamically
    const updates: string[] = [];
    const updateParams: (string | number | boolean | null)[] = [];
    let finalSlug = decodedSlug;

    if (typeof url_slug === 'string' && url_slug.trim().length > 0) {
      const requestedSlug = createArticleSlug(title || existing[0].title, url_slug.trim(), 180);
      if (requestedSlug !== decodedSlug) {
        const [conflict] = await pool.query<RowDataPacket[]>(
          'SELECT id FROM articles WHERE slug = ? AND id != ?',
          [requestedSlug, existing[0].id]
        );
        finalSlug =
          conflict.length > 0
            ? `${truncateUtf8ByBytes(requestedSlug, 165)}-${existing[0].id}`
            : requestedSlug;
        updates.push('slug = ?');
        updateParams.push(finalSlug);
      }
    }

    if (title !== undefined) {
      updates.push('title = ?');
      updateParams.push(title);
      // NOTE: Slug stays stable when only headline changes unless url_slug is explicitly sent.
    }
    if (excerpt !== undefined) { updates.push('excerpt = ?'); updateParams.push(excerpt); }
    if (content !== undefined) { updates.push('content = ?'); updateParams.push(content); }
    if (image_url !== undefined) { updates.push('image_url = ?'); updateParams.push(image_url); }
    if (meta_title !== undefined) { updates.push('meta_title = ?'); updateParams.push(meta_title); }
    if (meta_description !== undefined) { updates.push('meta_description = ?'); updateParams.push(meta_description); }
    if (category_id !== undefined) { updates.push('category_id = ?'); updateParams.push(category_id); }
    if (author !== undefined) { updates.push('author = ?'); updateParams.push(normalizeAuthorDisplayName(author)); }
    if (status !== undefined) { updates.push('status = ?'); updateParams.push(status); }
    if (tags !== undefined) { updates.push('tags = ?'); updateParams.push(tags); }
    if (featured !== undefined) { updates.push('featured = ?'); updateParams.push(featured); }
    if (read_time !== undefined) { updates.push('read_time = ?'); updateParams.push(read_time); }

    if (updates.length === 0) {
      return NextResponse.json({ error: 'No fields to update' }, { status: 400 });
    }

    updateParams.push(decodedSlug);
    await pool.query<ResultSetHeader>(
      `UPDATE articles SET ${updates.join(', ')} WHERE slug = ?`,
      updateParams
    );

    if (finalSlug !== decodedSlug) {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS article_redirects (
          old_slug VARCHAR(255) PRIMARY KEY,
          target_slug VARCHAR(255) NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      await pool.query(
        'INSERT INTO article_redirects (old_slug, target_slug) VALUES (?, ?) ON DUPLICATE KEY UPDATE target_slug = VALUES(target_slug)',
        [decodedSlug, finalSlug]
      );
      await pool.query(
        'UPDATE article_redirects SET target_slug = ? WHERE target_slug = ?',
        [finalSlug, decodedSlug]
      );
      await pool.query('DELETE FROM article_redirects WHERE old_slug = target_slug');
    }

    // Sync article_categories table
    if (Array.isArray(category_ids)) {
      await pool.query('DELETE FROM article_categories WHERE article_id = ?', [existing[0].id]);
      if (category_ids.length > 0) {
        for (const catId of category_ids) {
          await pool.query('INSERT IGNORE INTO article_categories (article_id, category_id) VALUES (?, ?)', [existing[0].id, catId]);
        }
      }
    }

    // Fetch updated article
    const [updated] = await pool.query<RowDataPacket[]>(
      `SELECT a.*, c.name as category_name, c.slug as category_slug
       FROM articles a LEFT JOIN categories c ON a.category_id = c.id
       WHERE a.id = ?`,
      [existing[0].id]
    );

    revalidateArticleRoutes(decodedSlug, [existing[0].category_slug, updated[0]?.category_slug]);
    if (finalSlug !== decodedSlug) {
      revalidateArticleRoutes(finalSlug, [existing[0].category_slug, updated[0]?.category_slug]);
    }

    return NextResponse.json({ success: true, article: updated[0] });
  } catch (error: any) {
    console.error('PUT /api/articles/[slug] error:', error);
    return NextResponse.json({ error: error.message || 'Failed to update article' }, { status: 500 });
  }
}

// DELETE /api/articles/[slug] — Delete article
export async function DELETE(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const decodedSlug = decodeURIComponent(params.slug);

    // Secure DELETE: Allow only admin role
    const token = request.cookies.get('auth_token')?.value;
    let isAdmin = false;
    if (token) {
      try {
        const decoded = Buffer.from(token, 'base64').toString('utf-8');
        const role = decoded.split(':')[1];
        if (role === 'admin') {
          isAdmin = true;
        }
      } catch (err) {}
    }

    if (!isAdmin) {
      return NextResponse.json({ error: 'Permission denied: Only admin can delete articles' }, { status: 403 });
    }

    const [existing] = await pool.query<RowDataPacket[]>(
      `SELECT c.slug as category_slug
       FROM articles a LEFT JOIN categories c ON a.category_id = c.id
       WHERE a.slug = ?`,
      [decodedSlug]
    );

    const [result] = await pool.query<ResultSetHeader>(
      'DELETE FROM articles WHERE slug = ?',
      [decodedSlug]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json({ error: 'Article not found' }, { status: 404 });
    }

    revalidateArticleRoutes(decodedSlug, [existing[0]?.category_slug]);

    return NextResponse.json({ success: true, message: 'Article deleted' });
  } catch (error: any) {
    console.error('DELETE /api/articles/[slug] error:', error);
    return NextResponse.json({ error: error.message || 'Failed to delete article' }, { status: 500 });
  }
}
