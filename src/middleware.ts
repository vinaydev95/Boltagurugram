import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { resolveArticleSlugRedirectPath } from '@/lib/article-redirects';

export function middleware(request: NextRequest) {
  const host = request.headers.get('host') || '';
  const redirectPath = resolveArticleSlugRedirectPath(request.nextUrl.pathname);

  if (redirectPath) {
    const url = request.nextUrl.clone();
    url.pathname = redirectPath;
    if (host.startsWith('www.')) {
      url.host = host.replace(/^www\./, '');
      url.protocol = 'https:';
      url.port = '';
    }
    return NextResponse.redirect(url, 301);
  }

  const userAgent = request.headers.get('user-agent') || '';

  // Never redirect Google crawlers for host canonicalization inside Next.js middleware
  if (/Mediapartners-Google|Googlebot|AdsBot-Google/i.test(userAgent)) {
    return NextResponse.next();
  }

  // Clean 301 redirect for www -> non-www (avoids 308 code which AdSense crawler drops)
  if (host.startsWith('www.')) {
    const newHost = host.replace(/^www\./, '');
    const url = request.nextUrl.clone();
    url.host = newHost;
    url.protocol = 'https:';
    url.port = '';
    return NextResponse.redirect(url, 301);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, images, html verification files, robots.txt, sitemap.xml, etc.
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)',
  ],
};
