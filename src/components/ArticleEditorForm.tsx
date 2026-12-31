'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import MediaPicker from '@/components/MediaPicker';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/AuthContext';
import { normalizeAuthorDisplayName } from '@/lib/author';
import { evaluateArticleQuality, resolveFallbackExcerpt } from '@/lib/seo';
import { createArticleSlug } from '@/lib/slug';

function decodeSlugSafe(raw?: string): string {
  if (!raw) return '';
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

interface Category {
  id: number;
  name: string;
  slug: string;
}

interface ReporterOption {
  id: number;
  name: string;
}

interface ArticleEditorFormProps {
  mode: 'create' | 'edit';
  slug?: string;
}

/** Shared rich-text article editor used by both Create and Edit CMS workflows. */
export default function ArticleEditorForm({ mode, slug }: ArticleEditorFormProps) {
  const router = useRouter();
  const { user } = useAuth();
  const isEdit = mode === 'edit';

  const [activeTab, setActiveTab] = useState<'write' | 'preview'>('write');
  const [headline, setHeadline] = useState('');
  const [content, setContent] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [categoryIds, setCategoryIds] = useState<number[]>([]);
  const [tags, setTags] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [urlSlug, setUrlSlug] = useState('');
  const [initialSlug, setInitialSlug] = useState('');
  const [metaTitle, setMetaTitle] = useState('');
  const [metaDesc, setMetaDesc] = useState('');
  const [author, setAuthor] = useState('Editorial Desk');
  const [categories, setCategories] = useState<Category[]>([]);
  const [reporters, setReporters] = useState<ReporterOption[]>([]);
  const [duplicateTitles, setDuplicateTitles] = useState<{ id: number; title: string; slug: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(isEdit);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [watermarkImage, setWatermarkImage] = useState(true);
  const [message, setMessage] = useState('');
  const [showMediaPicker, setShowMediaPicker] = useState(false);
  const [showInlineImagePicker, setShowInlineImagePicker] = useState(false);
  const editorRef = useRef<HTMLDivElement>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  const [activeFormats, setActiveFormats] = useState({
    b: false,
    i: false,
    u: false,
    h2: false,
    h3: false,
    quote: false,
    link: false,
  });

  const quality = useMemo(
    () =>
      evaluateArticleQuality({
        headline,
        excerpt,
        content,
        imageUrl,
        metaTitle,
        metaDesc,
      }),
    [headline, excerpt, content, imageUrl, metaTitle, metaDesc]
  );

  const updateActiveFormats = () => {
    const editor = editorRef.current;
    if (!editor) return;

    const isAncestorTag = (tagName: string) => {
      const selection = window.getSelection();
      if (!selection || selection.rangeCount === 0) return false;
      let node: Node | null = selection.anchorNode;
      while (node && node !== editor) {
        if (node.nodeName === tagName) return true;
        node = node.parentNode;
      }
      return false;
    };

    setActiveFormats({
      b: document.queryCommandState('bold'),
      i: document.queryCommandState('italic'),
      u: document.queryCommandState('underline'),
      h2: document.queryCommandValue('formatBlock') === 'h2' || isAncestorTag('H2'),
      h3: document.queryCommandValue('formatBlock') === 'h3' || isAncestorTag('H3'),
      quote: document.queryCommandValue('formatBlock') === 'blockquote' || isAncestorTag('BLOCKQUOTE'),
      link: isAncestorTag('A'),
    });
  };

  const handleEditorInput = () => {
    if (editorRef.current) {
      setContent(editorRef.current.innerHTML);
    }
  };

  useEffect(() => {
    async function loadInitialData() {
      try {
        const [catRes, repRes] = await Promise.all([
          fetch('/api/categories'),
          fetch('/api/reporters'),
        ]);
        const catData = await catRes.json();
        const repData = await repRes.json();
        setCategories(catData.categories || []);
        setReporters(repData.reporters || []);

        if (isEdit && slug) {
          const safeSlug = decodeSlugSafe(slug);
          const artRes = await fetch(`/api/articles/${encodeURIComponent(safeSlug)}`);
          const artData = await artRes.json();
          if (artData.article) {
            const a = artData.article;
            setHeadline(a.title || '');
            setExcerpt(a.excerpt || '');
            setContent(a.content || '');
            setCategoryIds(a.category_ids || []);
            setTags(a.tags || '');
            setImageUrl(a.image_url || '');
            setUrlSlug(a.slug || '');
            setInitialSlug(a.slug || '');
            setMetaTitle(a.meta_title || '');
            setMetaDesc(a.meta_description || '');
            setAuthor(normalizeAuthorDisplayName(a.author));
          } else {
            alert('Article not found');
            router.push('/dashboard/articles');
          }
        }
      } catch (err) {
        console.error('Failed to initialize editor:', err);
      } finally {
        setLoading(false);
      }
    }
    loadInitialData();
  }, [isEdit, slug, router]);

  useEffect(() => {
    if (!isEdit && user?.name) {
      setAuthor(normalizeAuthorDisplayName(user.name));
    }
  }, [isEdit, user?.name]);

  useEffect(() => {
    if (editorRef.current && !isInitialized && (!isEdit || !loading)) {
      editorRef.current.innerHTML = content;
      setIsInitialized(true);
    }
  }, [content, isInitialized, isEdit, loading]);

  // Check for overlapping headlines as editor types.
  useEffect(() => {
    const q = headline.trim();
    if (q.length < 12) {
      setDuplicateTitles([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/articles?search=${encodeURIComponent(q.slice(0, 60))}&limit=5`);
        const data = await res.json();
        const activeSlug = decodeSlugSafe(slug);
        const matches = (data.articles || []).filter(
          (a: any) => (!activeSlug || a.slug !== activeSlug) && a.title?.trim() === q
        );
        setDuplicateTitles(matches.map((m: any) => ({ id: m.id, title: m.title, slug: m.slug })));
      } catch {
        setDuplicateTitles([]);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [headline, slug]);

  const insertInlineImage = (url: string) => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();
    const imgHtml = `<figure style="margin: 1.5rem 0; text-align: center;"><img src="${url}" alt="Article image" style="max-width: 100%; border-radius: 8px; display: block; margin: 0 auto;" /></figure><p><br></p>`;
    document.execCommand('insertHTML', false, imgHtml);
    handleEditorInput();
  };

  const applyFormat = (tag: string) => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();

    if (tag === 'b') document.execCommand('bold', false);
    else if (tag === 'i') document.execCommand('italic', false);
    else if (tag === 'u') document.execCommand('underline', false);
    else if (tag === 'h2') {
      const block = document.queryCommandValue('formatBlock');
      document.execCommand('formatBlock', false, block === 'h2' ? 'div' : 'h2');
    } else if (tag === 'h3') {
      const block = document.queryCommandValue('formatBlock');
      document.execCommand('formatBlock', false, block === 'h3' ? 'div' : 'h3');
    } else if (tag === 'quote') {
      const block = document.queryCommandValue('formatBlock');
      document.execCommand('formatBlock', false, block === 'blockquote' ? 'div' : 'blockquote');
    } else if (tag === 'link') {
      const url = window.prompt('Enter URL:', 'https://');
      if (url) document.execCommand('createLink', false, url);
    }

    handleEditorInput();
    updateActiveFormats();
  };

  const saveArticle = async (status: 'Draft' | 'Published') => {
    if (!headline.trim()) {
      alert('Please enter a headline.');
      return;
    }
    if (status === 'Published' && (!content || categoryIds.length === 0)) {
      alert('Please fill in Content and select at least one Category before publishing.');
      return;
    }
    if (status === 'Published' && duplicateTitles.length > 0) {
      const proceed = confirm('An article with this exact headline already exists. Publish anyway?');
      if (!proceed) return;
    }

    setSaving(true);
    setMessage('');

    try {
      const currentSlug = decodeSlugSafe(slug);
      const endpoint = isEdit && currentSlug ? `/api/articles/${encodeURIComponent(currentSlug)}` : '/api/articles';
      const method = isEdit ? 'PUT' : 'POST';
      const payload: Record<string, any> = {
        title: headline,
        excerpt: resolveFallbackExcerpt({ excerpt, metaDesc, content, headline }),
        content,
        category_ids: categoryIds,
        image_url: imageUrl || null,
        meta_title: metaTitle || null,
        meta_description: metaDesc || null,
        author: normalizeAuthorDisplayName(author),
        status,
        tags: tags || null,
        featured: false,
        read_time: `${Math.max(1, Math.ceil(quality.wordCount / 200))} min`,
      };
      const trimmedSlug = urlSlug.trim();
      if (trimmedSlug && (!isEdit || trimmedSlug !== initialSlug)) {
        payload.url_slug = trimmedSlug;
      }

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (data.success) {
        setMessage(
          isEdit
            ? (status === 'Published' ? '✓ Article updated!' : '✓ Draft updated!')
            : (status === 'Published' ? '✓ Article published!' : '✓ Draft saved!')
        );
        setTimeout(() => {
          router.push('/dashboard/articles');
        }, 1200);
      } else {
        alert(data.error || 'Failed to save article');
      }
    } catch (err: any) {
      console.error('Error saving article:', err);
      alert(`Error saving article: ${err?.message || err || 'Unknown error'}`);
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImage(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('watermark', watermarkImage ? 'true' : 'false');

    try {
      const res = await fetch('/api/media', { method: 'POST', body: formData });
      const data = await res.json();
      if (data.success) {
        setImageUrl(data.media.file_path);
      } else {
        alert(data.error || 'Failed to upload image');
      }
    } catch {
      alert('Error uploading image');
    } finally {
      setUploadingImage(false);
    }
  };

  if (loading) {
    return <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-light)' }}>Loading article data...</div>;
  }

  const authorOptions = Array.from(
    new Set([
      'Editorial Desk',
      ...reporters.map((r) => normalizeAuthorDisplayName(r.name)),
      normalizeAuthorDisplayName(author),
    ])
  ).sort((a, b) => a.localeCompare(b));

  const wordBadgeBg =
    quality.wordCount >= 350 ? '#dcfce7' : quality.wordCount >= 250 ? '#fef3c7' : '#fee2e2';
  const wordBadgeColor =
    quality.wordCount >= 350 ? '#166534' : quality.wordCount >= 250 ? '#92400e' : '#991b1b';

  return (
    <div style={{ maxWidth: '1080px', margin: '0 auto' }}>
      <div className="dashboard-header-actions" style={{ marginBottom: '2rem' }}>
        <div>
          <Link href="/dashboard/articles" style={{ color: 'var(--text-light)', fontSize: '0.9rem', marginBottom: '0.5rem', display: 'inline-block' }}>← Back to Articles</Link>
          <h1 style={{ fontSize: '2rem', fontWeight: 'bold' }}>{isEdit ? 'Edit Article' : 'Create New Article'}</h1>
        </div>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
          {message && <span style={{ color: '#10b981', fontWeight: 'bold', fontSize: '0.9rem' }}>{message}</span>}
          <button onClick={() => saveArticle('Draft')} disabled={saving} style={{ padding: '0.75rem 1.5rem', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: 'white', fontWeight: 'bold', cursor: saving ? 'not-allowed' : 'pointer', opacity: saving ? 0.6 : 1 }}>
            {saving ? 'Saving...' : isEdit ? 'Save as Draft' : 'Save Draft'}
          </button>
          <button onClick={() => saveArticle('Published')} disabled={saving} style={{ padding: '0.75rem 1.5rem', borderRadius: '6px', border: 'none', backgroundColor: 'var(--primary-color)', color: 'white', fontWeight: 'bold', cursor: saving ? 'not-allowed' : 'pointer', boxShadow: '0 4px 6px rgba(229, 9, 20, 0.2)', opacity: saving ? 0.6 : 1 }}>
            {saving ? 'Publishing...' : isEdit ? 'Update & Publish' : 'Publish Article'}
          </button>
        </div>
      </div>

      <div className="dashboard-editor-grid">
        {/* Main Editor Section */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: 'var(--text-dark)' }}>Headline (H1)</label>
            <input
              type="text"
              placeholder="Enter headline..."
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              style={{ width: '100%', padding: '1rem', fontSize: '1.5rem', border: '1px solid var(--border-color)', borderRadius: '6px', outline: 'none', boxSizing: 'border-box' }}
            />
            {duplicateTitles.length > 0 && (
              <div style={{ marginTop: '0.75rem', padding: '0.75rem 1rem', borderRadius: '6px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', fontSize: '0.85rem' }}>
                Duplicate headline detected! Existing article: <Link href={`/article/${duplicateTitles[0].slug}`} target="_blank" style={{ fontWeight: 'bold', textDecoration: 'underline' }}>{duplicateTitles[0].slug}</Link>
              </div>
            )}
          </div>

          <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: 'var(--text-dark)' }}>Excerpt (Short description — should summarize, not copy Headline)</label>
            <textarea
              placeholder="Brief 1-2 sentence summary shown in listings..."
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              style={{ width: '100%', minHeight: '80px', padding: '0.75rem', border: '1px solid var(--border-color)', borderRadius: '6px', resize: 'vertical', fontFamily: 'inherit', fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box' }}
            />
          </div>

          <div style={{ backgroundColor: 'white', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', overflow: 'hidden' }}>
            <div style={{ display: 'flex', borderBottom: '1px solid var(--border-color)', backgroundColor: '#f9fafb' }}>
              <button
                onClick={() => setActiveTab('write')}
                style={{ flex: 1, padding: '1rem', border: 'none', background: activeTab === 'write' ? 'white' : 'transparent', borderBottom: activeTab === 'write' ? '2px solid var(--primary-color)' : '2px solid transparent', fontWeight: activeTab === 'write' ? 'bold' : 'normal', cursor: 'pointer' }}
              >
                Write Content
              </button>
              <button
                onClick={() => setActiveTab('preview')}
                style={{ flex: 1, padding: '1rem', border: 'none', background: activeTab === 'preview' ? 'white' : 'transparent', borderBottom: activeTab === 'preview' ? '2px solid var(--primary-color)' : '2px solid transparent', fontWeight: activeTab === 'preview' ? 'bold' : 'normal', cursor: 'pointer' }}
              >
                Preview
              </button>
            </div>

            {activeTab === 'write' ? (
              <div style={{ padding: '1.5rem' }}>
                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border-color)', flexWrap: 'wrap', alignItems: 'center' }}>
                  {[
                    { label: 'B', tag: 'b', title: 'Bold', style: { fontWeight: 'bold' } },
                    { label: 'I', tag: 'i', title: 'Italic', style: { fontStyle: 'italic' } },
                    { label: 'U', tag: 'u', title: 'Underline', style: { textDecoration: 'underline' } },
                    { label: 'H2', tag: 'h2', title: 'Heading 2', style: { fontWeight: 'bold' } },
                    { label: 'H3', tag: 'h3', title: 'Heading 3', style: { fontWeight: 'bold' } },
                    { label: '"', tag: 'quote', title: 'Blockquote', style: {} },
                    { label: '🔗', tag: 'link', title: 'Insert Link', style: {} },
                  ].map((tool) => {
                    const isActive = activeFormats[tool.tag as keyof typeof activeFormats];
                    return (
                      <button
                        key={tool.tag}
                        type="button"
                        title={tool.title}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          applyFormat(tool.tag);
                        }}
                        style={{
                          width: '32px',
                          height: '32px',
                          border: isActive ? '1px solid var(--primary-color)' : '1px solid var(--border-color)',
                          borderRadius: '4px',
                          background: isActive ? '#fef2f2' : 'white',
                          color: isActive ? 'var(--primary-color)' : 'inherit',
                          cursor: 'pointer',
                          fontWeight: 'bold',
                          ...tool.style,
                        }}
                      >
                        {tool.label}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    title="Insert image between paragraphs"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setShowInlineImagePicker(true);
                    }}
                    style={{ padding: '0 10px', height: '32px', border: '1px solid var(--primary-color)', borderRadius: '4px', background: '#fef2f2', cursor: 'pointer', fontWeight: 'bold', color: 'var(--primary-color)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '4px' }}
                  >
                    📷 Insert Image
                  </button>
                </div>
                <style dangerouslySetInnerHTML={{
                  __html: `
                  .rich-editor:empty:before { content: attr(data-placeholder); color: #9ca3af; cursor: text; }
                  .rich-editor blockquote { border-left: 4px solid #e50914; padding: 0.5rem 1rem; margin: 1rem 0; background: #fef2f2; font-style: italic; }
                  .rich-editor h2 { font-size: 1.5rem; font-weight: bold; margin: 1rem 0 0.5rem 0; }
                  .rich-editor h3 { font-size: 1.25rem; font-weight: bold; margin: 1rem 0 0.5rem 0; }
                `,
                }} />
                <div
                  ref={editorRef}
                  className="rich-editor"
                  contentEditable
                  data-placeholder="Write the article content here"
                  onInput={handleEditorInput}
                  onSelect={updateActiveFormats}
                  onKeyUp={updateActiveFormats}
                  onMouseUp={updateActiveFormats}
                  style={{
                    width: '100%',
                    minHeight: '400px',
                    padding: '1rem',
                    border: '1px solid var(--border-color)',
                    borderRadius: '6px',
                    resize: 'vertical',
                    fontFamily: 'inherit',
                    fontSize: '1rem',
                    lineHeight: '1.6',
                    outline: 'none',
                    boxSizing: 'border-box',
                    backgroundColor: 'white',
                    overflowY: 'auto',
                  }}
                />
              </div>
            ) : (
              <div style={{ padding: '2rem', minHeight: '400px' }}>
                {content ? (
                  <div>
                    <h1 style={{ fontSize: '2rem', fontWeight: 'bold', marginBottom: '1rem' }}>{headline || 'Untitled'}</h1>
                    <div style={{ fontSize: '1.1rem', lineHeight: '1.8', color: '#374151' }} dangerouslySetInnerHTML={{ __html: content.includes('<') ? content : `<p>${content.replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br/>')}</p>` }} />
                  </div>
                ) : (
                  <p style={{ color: 'var(--text-light)', fontStyle: 'italic', textAlign: 'center', marginTop: '4rem' }}>Start writing to see a preview...</p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar Settings */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Editorial Quality Checklist */}
          <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 'bold', margin: 0 }}>Editorial Quality Check</h3>
              <span style={{ backgroundColor: wordBadgeBg, color: wordBadgeColor, padding: '0.2rem 0.6rem', borderRadius: '9999px', fontSize: '0.8rem', fontWeight: '700' }}>
                {quality.wordCount} words
              </span>
            </div>
            {quality.warnings.length === 0 ? (
              <p style={{ margin: 0, color: '#166534', fontSize: '0.85rem', fontWeight: '600' }}>
                ✓ Meets all length, structure, image, and metadata checks.
              </p>
            ) : (
              <ul style={{ margin: 0, paddingLeft: '1.1rem', listStyle: 'disc', display: 'flex', flexDirection: 'column', gap: '0.4rem', color: '#92400e', fontSize: '0.82rem' }}>
                {quality.warnings.map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
              </ul>
            )}
          </div>

          <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 'bold', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>Article Settings</h3>

            <div style={{ marginBottom: '1.25rem' }}>
              <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: '500', fontSize: '0.9rem' }}>Author Byline</label>
              <select
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid var(--border-color)', backgroundColor: 'white', boxSizing: 'border-box' }}
              >
                {authorOptions.map((name) => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500', fontSize: '0.9rem' }}>Categories (Check multiple, first is Primary)</label>
              <div style={{ maxHeight: '200px', overflowY: 'auto', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.5rem', backgroundColor: 'white' }}>
                {categories.map((c) => (
                  <label key={c.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem', cursor: 'pointer', borderBottom: '1px solid #f3f4f6' }}>
                    <input
                      type="checkbox"
                      checked={categoryIds.includes(c.id)}
                      onChange={(e) => {
                        if (e.target.checked) setCategoryIds((prev) => [...prev, c.id]);
                        else setCategoryIds((prev) => prev.filter((id) => id !== c.id));
                      }}
                    />
                    <span>{c.name}</span>
                    {categoryIds[0] === c.id && (
                      <span style={{ fontSize: '0.7rem', backgroundColor: 'var(--primary-color)', color: 'white', padding: '0.1rem 0.3rem', borderRadius: '4px', marginLeft: 'auto' }}>Primary</span>
                    )}
                  </label>
                ))}
                {categories.length === 0 && <div style={{ padding: '0.5rem', color: '#6b7280', fontSize: '0.9rem' }}>No categories available</div>}
              </div>
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500', fontSize: '0.9rem' }}>Tags (Comma separated)</label>
              <input type="text" placeholder="e.g. Gurugram news, civic, police" value={tags} onChange={(e) => setTags(e.target.value)} style={{ width: '100%', padding: '0.75rem', borderRadius: '6px', border: '1px solid var(--border-color)', boxSizing: 'border-box' }} />
            </div>
          </div>

          <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 'bold', margin: 0 }}>Featured Image</h3>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', cursor: 'pointer', color: 'var(--text-dark)', userSelect: 'none' }} title="Apply news logo watermark on upload">
                <input type="checkbox" checked={watermarkImage} onChange={(e) => setWatermarkImage(e.target.checked)} />
                <span style={{ fontWeight: 500 }}>💧 Watermark Logo</span>
              </label>
            </div>

            <input type="file" accept="image/*" id="featured-image-upload" style={{ display: 'none' }} onChange={handleImageUpload} disabled={uploadingImage} />

            {imageUrl ? (
              <div style={{ position: 'relative', borderRadius: '6px', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
                <img src={imageUrl} alt="Featured preview" style={{ width: '100%', display: 'block' }} />
                <button
                  onClick={() => setImageUrl('')}
                  style={{ position: 'absolute', top: '0.5rem', right: '0.5rem', background: 'rgba(0,0,0,0.6)', color: 'white', border: 'none', borderRadius: '50%', width: '30px', height: '30px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}
                >
                  ✕
                </button>
              </div>
            ) : (
              <label htmlFor="featured-image-upload" style={{ display: 'block', border: '2px dashed var(--border-color)', borderRadius: '6px', padding: '2rem', textAlign: 'center', backgroundColor: '#f9fafb', cursor: uploadingImage ? 'not-allowed' : 'pointer', opacity: uploadingImage ? 0.6 : 1 }}>
                <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>{uploadingImage ? '⏳' : '📸'}</div>
                <p style={{ color: 'var(--text-light)', fontSize: '0.9rem' }}>{uploadingImage ? 'Uploading image...' : 'Click to upload featured image'}</p>
                <p style={{ color: '#9ca3af', fontSize: '0.75rem', marginTop: '0.5rem' }}>Recommended size: 1200x630px</p>
              </label>
            )}

            <button
              onClick={() => setShowMediaPicker(true)}
              style={{ width: '100%', marginTop: '1rem', padding: '0.75rem', backgroundColor: 'white', border: '1px solid var(--border-color)', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', color: 'var(--text-dark)' }}
            >
              🖼️ Choose from Media Library
            </button>
          </div>

          <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 'bold', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>SEO Settings</h3>
            <div style={{ marginBottom: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <label style={{ fontWeight: '500', fontSize: '0.9rem' }}>
                  {isEdit ? 'URL Slug (Hindi — edits add 301 redirect)' : 'URL Slug (Hindi — auto from headline)'}
                </label>
                <button
                  type="button"
                  onClick={() => {
                    if (headline.trim()) setUrlSlug(createArticleSlug(headline, null, 180));
                  }}
                  style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem', borderRadius: '4px', border: '1px solid var(--border-color)', backgroundColor: '#f9fafb', cursor: 'pointer', fontWeight: '600' }}
                >
                  Use Headline
                </button>
              </div>
              <input
                type="text"
                placeholder="Auto-generated in Hindi from headline"
                value={urlSlug}
                onChange={(e) => setUrlSlug(e.target.value)}
                style={{ width: '100%', padding: '0.75rem', borderRadius: '6px', border: '1px solid var(--border-color)', boxSizing: 'border-box' }}
              />
              {!isEdit && !urlSlug.trim() && headline.trim() && (
                <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.35rem', wordBreak: 'break-all' }}>
                  Auto slug: /article/{createArticleSlug(headline, null, 180)}
                </div>
              )}
            </div>
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500', fontSize: '0.9rem' }}>
                Meta Title in Article Language <span style={{ color: '#9ca3af', fontSize: '0.8rem' }}>({metaTitle.length}/70)</span>
              </label>
              <input type="text" placeholder="Hindi SEO title (max 70 chars)" value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)} maxLength={70} style={{ width: '100%', padding: '0.75rem', borderRadius: '6px', border: '1px solid var(--border-color)', boxSizing: 'border-box' }} />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500', fontSize: '0.9rem' }}>
                Meta Description <span style={{ color: '#9ca3af', fontSize: '0.8rem' }}>({metaDesc.length}/160)</span>
              </label>
              <textarea placeholder="150-160 characters summary in Hindi" value={metaDesc} onChange={(e) => setMetaDesc(e.target.value)} maxLength={160} style={{ width: '100%', padding: '0.75rem', borderRadius: '6px', border: '1px solid var(--border-color)', resize: 'vertical', minHeight: '80px', boxSizing: 'border-box' }} />
            </div>
          </div>
        </div>
      </div>

      {showMediaPicker && (
        <MediaPicker
          onSelect={(url) => { setImageUrl(url); setShowMediaPicker(false); }}
          onClose={() => setShowMediaPicker(false)}
        />
      )}
      {showInlineImagePicker && (
        <MediaPicker
          onSelect={(url) => { insertInlineImage(url); setShowInlineImagePicker(false); }}
          onClose={() => setShowInlineImagePicker(false)}
        />
      )}
    </div>
  );
}
