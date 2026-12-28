import { Metadata } from 'next';
import AuthorProfileView, { buildAuthorMetadata } from '@/components/AuthorProfileView';

export const revalidate = 300;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  return buildAuthorMetadata(params.slug, 1);
}

export default async function AuthorPage({ params }: { params: { slug: string } }) {
  return <AuthorProfileView rawSlug={params.slug} requestedPage={1} />;
}
