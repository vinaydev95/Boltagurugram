'use client';

import ArticleEditorForm from '@/components/ArticleEditorForm';

export default function EditArticlePage({ params }: { params: { slug: string } }) {
  return <ArticleEditorForm mode="edit" slug={params.slug} />;
}
