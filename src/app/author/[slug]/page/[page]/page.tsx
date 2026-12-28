import { Metadata } from 'next';
import { redirect } from 'next/navigation';
import AuthorProfileView, {
  buildAuthorMetadata,
  parseAuthorPageNumber,
} from '@/components/AuthorProfileView';
import { authorNameToSlug } from '@/lib/author';

export const revalidate = 300;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string; page: string };
}): Promise<Metadata> {
  const page = parseAuthorPageNumber(params.page);
  return buildAuthorMetadata(params.slug, page);
}

export default async function AuthorPaginatedPage({
  params,
}: {
  params: { slug: string; page: string };
}) {
  const page = parseAuthorPageNumber(params.page);
  if (page <= 1) {
    redirect(`/author/${encodeURIComponent(authorNameToSlug(decodeURIComponent(params.slug)))}`);
  }
  return <AuthorProfileView rawSlug={params.slug} requestedPage={page} />;
}
