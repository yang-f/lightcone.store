import test from 'node:test';
import assert from 'node:assert/strict';
import { renderSitemap } from './sitemap.mjs';

test('renderSitemap includes homepage, models, open source, news, and model detail pages', () => {
  const xml = renderSitemap('2027-01-01T02:21:04.402Z', [
    { slug: 'openai-gpt-6-3-astra' },
    { slug: 'anthropic-claude-fable-5-2' },
  ]);
  assert.match(xml, /<loc>https:\/\/lightcone\.store\/<\/loc>/);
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
  assert.equal((xml.match(/<url>/g) || []).length, 6);
  assert.equal((xml.match(/<lastmod>2027-01-01<\/lastmod>/g) || []).length, 6);
});
