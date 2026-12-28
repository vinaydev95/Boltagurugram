import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import ts from 'typescript';

const source = await readFile(new URL('../src/lib/bot-filter.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ES2020 },
}).outputText;
const { isBotUserAgent } = await import(
  `data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`
);

test('isBotUserAgent identifies search crawlers and social previewers', () => {
  assert.equal(isBotUserAgent('Mediapartners-Google'), true);
  assert.equal(isBotUserAgent('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'), true);
  assert.equal(isBotUserAgent('AdsBot-Google (+http://www.google.com/adsbot.html)'), true);
  assert.equal(isBotUserAgent('facebookexternalhit/1.1'), true);
  assert.equal(isBotUserAgent('curl/8.4.0'), true);
});

test('isBotUserAgent allows normal mobile and desktop browser agents', () => {
  assert.equal(
    isBotUserAgent('Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36'),
    false,
  );
  assert.equal(
    isBotUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36'),
    false,
  );
  assert.equal(isBotUserAgent(''), false);
  assert.equal(isBotUserAgent(null), false);
});
