import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import ts from 'typescript';

async function loadTsModule(relativePath) {
  const source = await readFile(new URL(relativePath, import.meta.url), 'utf8');
  const compiled = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ES2020 },
  }).outputText;
  return import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);
}

const authorMod = await loadTsModule('../src/lib/author.ts');
const seoMod = await loadTsModule('../src/lib/seo.ts');
const redirectsMod = await loadTsModule('../src/lib/article-redirects.ts');

test('normalizeAuthorDisplayName maps Admin and blank authors to Editorial Desk', () => {
  assert.equal(authorMod.normalizeAuthorDisplayName('Admin'), 'Editorial Desk');
  assert.equal(authorMod.normalizeAuthorDisplayName('admin'), 'Editorial Desk');
  assert.equal(authorMod.normalizeAuthorDisplayName(''), 'Editorial Desk');
  assert.equal(authorMod.normalizeAuthorDisplayName(null), 'Editorial Desk');
  assert.equal(authorMod.normalizeAuthorDisplayName('Bolta Gurugram Editorial Desk'), 'Editorial Desk');
  assert.equal(authorMod.normalizeAuthorDisplayName('Sahil Manchanda'), 'Sahil Manchanda');
});

test('authorNameToSlug and getAuthorAliases map profiles consistently', () => {
  assert.equal(authorMod.authorNameToSlug('Sahil Manchanda'), 'sahil-manchanda');
  assert.equal(authorMod.authorNameToSlug('Admin'), 'editorial-desk');
  assert.deepEqual(authorMod.getAuthorAliases('Editorial Desk'), [
    'Editorial Desk',
    'Admin',
    'Bolta Gurugram Editorial Desk',
  ]);
  assert.deepEqual(authorMod.getAuthorAliases('Sahil Manchanda'), ['Sahil Manchanda']);
});

test('buildAuthorProfile enriches Sahil Manchanda and Editorial Desk defaults', () => {
  const sahil = authorMod.buildAuthorProfile({ name: 'Sahil Manchanda', role: 'Reporter', bio: null });
  assert.equal(sahil.slug, 'sahil-manchanda');
  assert.equal(sahil.role, 'Editor-in-Chief & Lead Reporter');
  assert.equal(sahil.avatar_url, '/images/authors/sahil-manchanda.jpg');
  assert.ok(sahil.bio.includes('Gurugram'));

  const custom = authorMod.buildAuthorProfile({
    name: 'Priya Sharma',
    role: 'Senior Civic Correspondent',
    bio: 'Covers MCG and urban infrastructure in Gurugram.',
  });
  assert.equal(custom.role, 'Senior Civic Correspondent');
  assert.equal(custom.bio, 'Covers MCG and urban infrastructure in Gurugram.');
});

test('resolveSeoArticleTitle overrides English slug-seed meta_title for Hindi headlines', () => {
  const hiHeadline = 'गुरुग्राम नगर निगम की नई स्वच्छता योजना शुरू';
  assert.equal(
    seoMod.resolveSeoArticleTitle({ title: hiHeadline, meta_title: 'Gurugram MCG cleanliness drive' }),
    `${hiHeadline} | Bolta Gurugram`
  );
  assert.equal(
    seoMod.resolveSeoArticleTitle({ title: hiHeadline, meta_title: 'गुरुग्राम स्वच्छता अभियान: नगर निगम का नया फैसला' }),
    'गुरुग्राम स्वच्छता अभियान: नगर निगम का नया फैसला | Bolta Gurugram'
  );
  assert.equal(
    seoMod.resolveSeoArticleTitle({ title: 'Gurugram traffic advisory', meta_title: 'Gurugram Traffic Advisory Today' }),
    'Gurugram Traffic Advisory Today | Bolta Gurugram'
  );
});

test('resolveArticleDescription avoids English meta_description for Hindi headline when excerpt differs', () => {
  const title = 'गुरुग्राम में आज से नए ट्रैफिक नियम लागू';
  const excerpt = 'शहर के प्रमुख चौराहों पर यातायात पुलिस ने विशेष जांच अभियान शुरू किया।';
  assert.equal(
    seoMod.resolveArticleDescription({
      title,
      excerpt,
      meta_description: 'New traffic rules in Gurugram from today',
    }),
    excerpt
  );
});

test('countPlainTextWords and evaluateArticleQuality detect short articles and missing signals', () => {
  const html = '<p>गुरुग्राम पुलिस ने <strong>विशेष अभियान</strong> शुरू किया।&nbsp;अधिक जानकारी जारी।</p>';
  assert.equal(seoMod.countPlainTextWords(html), 10);

  const report = seoMod.evaluateArticleQuality({
    headline: 'गुरुग्राम में ट्रैफिक अभियान',
    excerpt: 'गुरुग्राम में ट्रैफिक अभियान',
    content: html,
    imageUrl: '',
    metaTitle: 'Gurugram traffic drive',
    metaDesc: '',
  });
  assert.equal(report.wordCount, 10);
  assert.equal(report.hasFeaturedImage, false);
  assert.equal(report.hasMetaDescription, false);
  assert.equal(report.excerptDiffersFromHeadline, false);
  assert.equal(report.metaTitleLanguageMismatch, true);
  assert.ok(!report.warnings.some((w) => w.includes('English keywords in URL Slug')));
  assert.ok(report.warnings.length >= 5);
});

test('resolveArticleSlugRedirectPath ignores unmapped or non-article paths safely', () => {
  assert.equal(redirectsMod.resolveArticleSlugRedirectPath('/authors'), null);
  assert.equal(redirectsMod.resolveArticleSlugRedirectPath('/article/some-article/extra'), null);
  assert.equal(redirectsMod.resolveArticleSlugRedirectPath('/article/valid-slug'), null);
});

test('resolveAbsoluteAssetUrl normalizes relative paths cleanly', () => {
  assert.equal(
    seoMod.resolveAbsoluteAssetUrl('/images/news-fallback.png'),
    'https://boltagurugram.com/images/news-fallback.png'
  );
  assert.equal(
    seoMod.resolveAbsoluteAssetUrl('https://rishteyncr.s3.eu-north-1.amazonaws.com/test.jpg'),
    'https://rishteyncr.s3.eu-north-1.amazonaws.com/test.jpg'
  );
  assert.equal(seoMod.resolveAbsoluteAssetUrl(null), 'https://boltagurugram.com/logo.png');
});

test('resolveFallbackExcerpt avoids cloning headline when excerpt is blank or identical', () => {
  const headline = 'गुरुग्राम में 100 नई इलेक्ट्रिक बसें शुरू';
  const body = '<p>Gurugram- जीएमसीबीएल ने शहर के 20 रूटों पर सुबह 5:40 बजे से नई एसी इलेक्ट्रिक बसों का संचालन शुरू कर दिया है। यात्रियों को यूपीआई भुगतान की सुविधा भी मिलेगी।</p>';

  // Explicit distinct excerpt stays unchanged
  assert.equal(
    seoMod.resolveFallbackExcerpt({
      excerpt: 'शहर के 20 रूटों पर नई बस सेवा शुरू।',
      metaDesc: 'मेटा विवरण',
      content: body,
      headline,
    }),
    'शहर के 20 रूटों पर नई बस सेवा शुरू।'
  );

  // Blank excerpt falls back to distinct Hindi metaDesc before body lead
  assert.equal(
    seoMod.resolveFallbackExcerpt({
      excerpt: '',
      metaDesc: 'जीएमसीबीएल ने 20 रूटों पर नई एसी इलेक्ट्रिक बस सेवा शुरू की।',
      content: body,
      headline,
    }),
    'जीएमसीबीएल ने 20 रूटों पर नई एसी इलेक्ट्रिक बस सेवा शुरू की।'
  );

  // Duplicate excerpt + blank metaDesc derives first clean sentence from body without "Gurugram-" prefix
  assert.equal(
    seoMod.resolveFallbackExcerpt({
      excerpt: headline,
      metaDesc: '',
      content: body,
      headline,
    }),
    'जीएमसीबीएल ने शहर के 20 रूटों पर सुबह 5:40 बजे से नई एसी इलेक्ट्रिक बसों का संचालन शुरू कर दिया है।'
  );

  // English metaDesc on Hindi headline is skipped in favor of Hindi body text
  assert.equal(
    seoMod.resolveFallbackExcerpt({
      excerpt: '',
      metaDesc: 'New electric buses started in Gurugram',
      content: body,
      headline,
    }),
    'जीएमसीबीएल ने शहर के 20 रूटों पर सुबह 5:40 बजे से नई एसी इलेक्ट्रिक बसों का संचालन शुरू कर दिया है।'
  );
});
