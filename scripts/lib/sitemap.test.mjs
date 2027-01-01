import test from 'node:test';
import assert from 'node:assert/strict';
import { renderSitemap, STATIC_PAGES } from './sitemap.mjs';

test('renderSitemap includes static tool pages, model pages, and extra pages', () => {
  const xml = renderSitemap(
    '2027-01-01T02:21:04.402Z',
    [
      { slug: 'openai-gpt-6-3-astra' },
      { slug: 'anthropic-claude-fable-5-2' },
    ],
    [{ path: '/compare/a-vs-b.html', priority: '0.7' }],
  );
  assert.match(xml, /<loc>https:\/\/lightcone\.store\/<\/loc>/);
  assert.match(xml, /<loc>https:\/\/lightcone\.store\/tools\.html<\/loc>/);
  assert.match(xml, /<loc>https:\/\/lightcone\.store\/best-llm\.html<\/loc>/);
  assert.match(xml, /<loc>https:\/\/lightcone\.store\/llm-cost-calculator\.html<\/loc>/);
  assert.match(xml, /<loc>https:\/\/lightcone\.store\/free-llm-api\.html<\/loc>/);
  assert.match(xml, /<loc>https:\/\/lightcone\.store\/vram-calculator\.html<\/loc>/);
  assert.match(xml, /<loc>https:\/\/lightcone\.store\/models\.html<\/loc>/);
  assert.match(xml, /<loc>https:\/\/lightcone\.store\/news\.html<\/loc>/);
  assert.match(xml, /<loc>https:\/\/lightcone\.store\/open-source\.html<\/loc>/);
  assert.match(
    xml,
    /<loc>https:\/\/lightcone\.store\/models\/openai-gpt-6-3-astra\.html<\/loc>/,
  );
  assert.match(
    xml,
    /<loc>https:\/\/lightcone\.store\/models\/anthropic-claude-fable-5-2\.html<\/loc>/,
  );
  assert.match(xml, /<loc>https:\/\/lightcone\.store\/compare\/a-vs-b\.html<\/loc>/);
  assert.equal((xml.match(/<url>/g) || []).length, STATIC_PAGES.length + 3);
  assert.equal(
    (xml.match(/<lastmod>2027-01-01<\/lastmod>/g) || []).length,
    STATIC_PAGES.length + 3,
  );
});
