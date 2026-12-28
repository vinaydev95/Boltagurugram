import { Metadata } from 'next';
import { redirect } from 'next/navigation';
import CategoryFeedView, {
  buildCategoryMetadata,
  parseCategoryPageNumber,
} from '@/components/CategoryFeedView';

export const revalidate = 300;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string; page: string };
}): Promise<Metadata> {
  const page = parseCategoryPageNumber(params.page);
  return buildCategoryMetadata(params.slug, page);
}

export default async function CategoryPaginatedPage({
  params,
}: {
  params: { slug: string; page: string };
}) {
  const page = parseCategoryPageNumber(params.page);
  if (page <= 1) {
    redirect(`/category/${encodeURIComponent(decodeURIComponent(params.slug))}`);
  }
  return <CategoryFeedView rawSlug={params.slug} requestedPage={page} />;
}
