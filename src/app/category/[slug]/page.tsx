import { Metadata } from 'next';
import CategoryFeedView, { buildCategoryMetadata } from '@/components/CategoryFeedView';

export const revalidate = 300;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  return buildCategoryMetadata(params.slug, 1);
}

export default async function CategoryPage({ params }: { params: { slug: string } }) {
  return <CategoryFeedView rawSlug={params.slug} requestedPage={1} />;
}
