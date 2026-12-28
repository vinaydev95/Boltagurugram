import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import ts from 'typescript';

const source = await readFile(new URL('../src/lib/slug.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ES2020 },
}).outputText;
const { createArticleSlug, truncateUtf8ByBytes } = await import(
  `data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`
);

test('truncateUtf8ByBytes keeps Devanagari slugs within Linux filename limits without stripping matras', () => {
  const longHindi =
    'गुरुग्राम-में-भाजपा-कार्यकर्ता-सम्मेलन-अर्चना-गुप्ता-ने-दिया-संगठन-मजबूती-का-मंत्र-जिलाध्यक्ष-बदलने-की-चर्चाओं-को-बताया-अफवाह';
  assert.ok(Buffer.byteLength(longHindi, 'utf8') > 255);
  const clipped = truncateUtf8ByBytes(longHindi, 180);
  assert.ok(Buffer.byteLength(clipped, 'utf8') <= 180);
  assert.ok(!clipped.endsWith('-'));
  assert.equal(clipped, 'गुरुग्राम-में-भाजपा-कार्यकर्ता-सम्मेलन-अर्चना-गुप्ता-ने-दिया-संगठन');
});

test('createArticleSlug builds word-complete Hindi slugs from headlines, separates punctuation, and preserves vowel matras', () => {
  const slugFromHeadline = createArticleSlug(
    'राजीव चौक पहुंचे निगम कमिश्नर, मानसून से पहले जल निकासी की व्यवस्था का लिया जायजा',
    null,
    180,
    123456,
  );
  assert.ok(Buffer.byteLength(slugFromHeadline, 'utf8') <= 180);
  assert.equal(slugFromHeadline, 'राजीव-चौक-पहुंचे-निगम-कमिश्नर-मानसून-से-पहले-जल-निकासी-की-व्यवस्था');

  const commaNoSpace = createArticleSlug(
    'बोर्ड परीक्षाओं के लिए धारा 163 लागू,परीक्षा केंद्रों के बाहर सख्ती',
    null,
    180,
    123456,
  );
  assert.equal(commaNoSpace, 'बोर्ड-परीक्षाओं-के-लिए-धारा-163-लागू-परीक्षा-केंद्रों-के-बाहर-सख्ती');

  const numbersSlug = createArticleSlug(
    '2 दिन में 2,421 मामले पकड़े, 9.42 करोड़ की चोरी उजागर',
    null,
    180,
    123456,
  );
  assert.equal(numbersSlug, '2-दिन-में-2421-मामले-पकड़े-9-42-करोड़-की-चोरी-उजागर');

  const customOverride = createArticleSlug(
    'गुरुग्राम में आज बड़ी बैठक',
    'गुरुग्राम-बैठक-अपडेट',
    180,
    123456,
  );
  assert.equal(customOverride, 'गुरुग्राम-बैठक-अपडेट');

  const numericSlug = createArticleSlug('105', null, 180, 9999);
  assert.equal(numericSlug, 'news-105-9999');

  const emptySlug = createArticleSlug('!!! ???', null, 180, 8888);
  assert.equal(emptySlug, 'article-8888');
});
