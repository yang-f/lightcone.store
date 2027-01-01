import test from 'node:test';
import assert from 'node:assert/strict';
import {
  decodeXmlEntities,
  canonicalUrl,
  parseFeed,
  normalizeNewsItems,
  selectCandidates,
  buildTranslationPrompt,
  buildChineseSummaryPrompt,
  extractOpencodeText,
  parseTranslationOutput,
  parseSummaryOutput,
  buildFallbackItems,
  buildNewsDataset,
  validateNewsDataset,
} from './news.mjs';

test('decodeXmlEntities and canonicalUrl clean data', () => {
  assert.equal(decodeXmlEntities('A &amp; B &#8217; &#x4e2d;'), 'A & B ’ 中');
  assert.equal(
    canonicalUrl('https://example.com/post/?utm_source=x&id=1#frag'),
    'https://example.com/post/?id=1',
  );
  assert.equal(canonicalUrl('javascript:alert(1)'), '');
  assert.equal(canonicalUrl('not a url'), '');
});

test('parseFeed parses RSS and Atom feeds', () => {
  const rss = `<rss><channel><item>
    <title><![CDATA[OpenAI &amp; new model]]></title>
    <link>https://example.com/a?utm_source=rss</link>
    <description><![CDATA[<p>Hello <b>world</b></p>]]></description>
    <pubDate>Wed, 30 Dec 2026 10:00:00 GMT</pubDate>
  </item></channel></rss>`;
  const rssItems = parseFeed(rss, 'Test RSS');
  assert.equal(rssItems.length, 1);
  assert.equal(rssItems[0].title, 'OpenAI & new model');
  assert.equal(rssItems[0].url, 'https://example.com/a');
  assert.equal(rssItems[0].summary, 'Hello world');
  assert.equal(rssItems[0].source, 'Test RSS');
  assert.equal(rssItems[0].publishedAt, '2026-12-30T10:00:00.000Z');

  const atom = `<feed><entry>
    <title>Atom Post</title>
    <link rel="alternate" href="https://example.com/atom" />
    <summary>Atom summary</summary>
    <updated>2026-12-30T12:00:00Z</updated>
  </entry></feed>`;
  const atomItems = parseFeed(atom, 'Test Atom');
  assert.equal(atomItems.length, 1);
  assert.equal(atomItems[0].title, 'Atom Post');
  assert.equal(atomItems[0].url, 'https://example.com/atom');
  assert.equal(atomItems[0].summary, 'Atom summary');
  assert.equal(atomItems[0].source, 'Test Atom');
});

test('normalizeNewsItems filters window and deduplicates', () => {
  const now = new Date('2026-12-31T00:00:00.000Z');
  const items = [
    { title: 'Fresh', url: 'https://a.com/1?utm_source=x', source: 'A', publishedAt: '2026-12-30T20:00:00Z' },
    { title: 'Fresh duplicate', url: 'https://a.com/1', source: 'A', publishedAt: '2026-12-30T21:00:00Z' },
    { title: 'Old', url: 'https://a.com/old', source: 'A', publishedAt: '2026-12-20T20:00:00Z' },
    { title: 'Fresh', url: 'https://b.com/2', source: 'B', publishedAt: '2026-12-30T19:00:00Z' },
  ];
  const result = normalizeNewsItems(items, { now, windowHours: 48 });
  assert.equal(result.length, 1);
  assert.equal(result[0].title, 'Fresh');
  assert.equal(result[0].url, 'https://a.com/1');
});

test('selectCandidates limits per source and total', () => {
  const make = (source, index) => ({
    title: `t${index}`,
    url: `https://example.com/${source}/${index}`,
    summary: '',
    source,
    publishedAt: new Date(2026, 11, 30, 0, index).toISOString(),
  });
  const items = [
    ...Array.from({ length: 5 }, (_, i) => make('A', i)),
    ...Array.from({ length: 3 }, (_, i) => make('B', i + 10)),
    ...Array.from({ length: 3 }, (_, i) => make('C', i + 20)),
  ];
  const selected = selectCandidates(items, { limit: 5, maxPerSource: 2 });
  assert.equal(selected.length, 5);
  assert.equal(selected.filter((x) => x.source === 'A').length, 2);
  assert.equal(selected.filter((x) => x.source === 'B').length, 2);
  assert.equal(selected.filter((x) => x.source === 'C').length, 1);
});

test('two-step prompts require translation first then a 100-120 character Chinese summary', () => {
  const candidates = [
    { title: 'Model launch', source: 'OpenAI', summary: 'Summary' },
  ];
  const translatePrompt = buildTranslationPrompt(candidates);
  assert.match(translatePrompt, /translate/i);
  assert.match(translatePrompt, /"id": 1/);
  assert.match(translatePrompt, /Model launch/);
  assert.match(translatePrompt, /Return ONLY a valid JSON array/);

  const summaryPrompt = buildChineseSummaryPrompt([
    { id: 1, titleZh: '模型发布', translationZh: '某公司发布了新的开源模型，支持多模态。' },
  ]);
  assert.match(summaryPrompt, /100-120 Chinese characters/);
  assert.match(summaryPrompt, /ALREADY been translated/);
  assert.match(summaryPrompt, /模型发布/);
});

test('parse translation and summary outputs from NDJSON text events', () => {
  const candidates = [
    { title: 'A', url: 'https://a.com', source: 'S', publishedAt: '2026-12-30T10:00:00Z', summary: 'sa' },
    { title: 'B', url: 'https://b.com', source: 'S', publishedAt: '2026-12-30T09:00:00Z', summary: 'sb' },
  ];
  const translationStdout = [
    JSON.stringify({ type: 'step_start' }),
    JSON.stringify({
      type: 'text',
      part: {
        text: '```json\n[{"id":2,"titleZh":"中文标题B","translationZh":"中文翻译B","category":"模型"},{"id":99,"titleZh":"无效","translationZh":"无效","category":"其他"}]\n```',
      },
    }),
  ].join('\n');
  assert.match(extractOpencodeText(translationStdout), /中文标题B/);
  const translated = parseTranslationOutput(translationStdout, candidates);
  assert.equal(translated.length, 1);
  assert.equal(translated[0].titleZh, '中文标题B');
  assert.equal(translated[0].translationZh, '中文翻译B');
  assert.equal(translated[0].url, 'https://b.com');
  assert.equal(translated[0].category, '模型');
  assert.equal(translated[0].summaryEn, 'sb');
  assert.equal(parseTranslationOutput('not json', candidates), null);

  const summaryStdout = JSON.stringify({
    type: 'text',
    part: { text: '[{"id":2,"summaryZh":"中文摘要B"}]' },
  });
  const summarized = parseSummaryOutput(summaryStdout, translated);
  assert.equal(summarized.length, 1);
  assert.equal(summarized[0].summaryZh, '中文摘要B');
  assert.equal(summarized[0].translationZh, undefined);
  assert.equal(summarized[0].titleZh, '中文标题B');
  assert.equal(parseSummaryOutput('bad', translated), null);
});

test('buildFallbackItems and dataset validation', () => {
  const candidates = [
    { title: 'A', url: 'https://a.com', source: 'S', publishedAt: '2026-12-30T10:00:00Z', summary: 'sa' },
  ];
  const fallback = buildFallbackItems(candidates);
  assert.equal(fallback.length, 1);
  assert.equal(fallback[0].titleZh, 'A');
  const ds = buildNewsDataset({
    date: '2026-12-31',
    now: '2026-12-31T00:00:00Z',
    items: fallback,
    sources: [{ id: 's', status: 'ok' }],
    mode: 'fallback',
  });
  assert.equal(validateNewsDataset(ds), true);
  const bad = structuredClone(ds);
  bad.items[0].url = 'javascript:alert(1)';
  assert.throws(() => validateNewsDataset(bad), /url/i);
});
