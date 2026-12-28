import { NextRequest, NextResponse } from 'next/server';
import { incrementArticleViewsDB } from '@/lib/db-queries';
import { isBotUserAgent } from '@/lib/bot-filter';

export const dynamic = 'force-dynamic';

function safeDecodeSlug(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    if (isBotUserAgent(request.headers.get('user-agent'))) {
      return new NextResponse(null, {
        status: 204,
        headers: { 'Cache-Control': 'no-store' },
      });
    }

    await incrementArticleViewsDB(safeDecodeSlug(params.slug));
    return new NextResponse(null, {
      status: 204,
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    console.error('Article view tracking failed:', error);
    return NextResponse.json(
      { error: 'View tracking temporarily unavailable' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
