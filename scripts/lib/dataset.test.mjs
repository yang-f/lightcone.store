import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDataset, validateDataset } from './dataset.mjs';

const NOW = '2026-12-30T02:15:00.000Z';

function rawModel(index, overrides = {}) {
  const id = `provider${index}/model-${String(index).padStart(2, '0')}`;
  const zeroPrice = index === 0;
  return {
    id,
    name: `Provider${index}: Model ${index}`,
    canonical_slug: `${id}-20261201`,
    created: 1796083200 - index * 86400,
    context_length: 1000 + index * 100,
    architecture: { input_modalities: ['text'], output_modalities: ['text'] },
    pricing: zeroPrice
      ? { prompt: '0', completion: '0' }
      : { prompt: String(0.000001 * (index + 1)), completion: String(0.000002 * (index + 1)) },
    top_provider: { max_completion_tokens: 1000 + index * 10 },
    is_open_weight: index % 2 === 0,
    supported_parameters: index % 2 === 0 ? ['tools', 'reasoning'] : ['tools'],
    ...overrides,
  };
}

function makeModels(count = 50) {
  return Array.from({ length: count }, (_, i) => rawModel(i));
}

function makeUsage() {
  return [
    {
      date: '2026-12-28 00:00:00',
      model_permaslug: 'provider0/model-00-20261201',
      variant: 'standard',
      total_prompt_tokens: 100,
      total_completion_tokens: 20,
      count: 5,
    },
    {
      date: '2026-12-29 00:00:00',
      model_permaslug: 'provider1/model-01-20261201',
      variant: 'standard',
      total_prompt_tokens: 300,
      total_completion_tokens: 80,
      count: 2,
    },
  ];
}

function makeHf() {
  return [
    {
      id: 'org/hf-a',
      author: 'org',
      likes: 10,
      downloads: 100,
      trendingScore: 10,
      pipeline_tag: 'text-generation',
      lastModified: '2026-12-01T00:00:00.000Z',
    },
    {
      id: 'org/hf-b',
      likes: 5,
      downloads: 50,
      trendingScore: 50,
      pipeline_tag: 'text-generation',
      lastModified: '2026-12-02T00:00:00.000Z',
    },
  ];
}

test('buildDataset builds a valid fresh dataset', () => {
  const ds = buildDataset({
    openRouterModels: makeModels(),
    usageStats: makeUsage(),
    huggingFace: makeHf(),
    now: NOW,
  });

  assert.equal(ds.schemaVersion, 1);
  assert.equal(ds.updatedAt, NOW);
  assert.equal(ds.models.length, 50);
  assert.deepEqual(
    ds.sources.map((s) => [s.id, s.status, s.fetchedAt]),
    [
      ['openrouter-models', 'ok', NOW],
      ['openrouter-usage', 'ok', NOW],
      ['huggingface-trending', 'ok', NOW],
    ],
  );
  assert.deepEqual(ds.usageWindow, { start: '2026-12-28', end: '2026-12-29' });

  const m1 = ds.models.find((m) => m.id === 'provider1/model-01');
  assert.deepEqual(m1.usage, { tokens: 380, requests: 2 });
  assert.equal('canonicalSlug' in m1, false);
  assert.equal('variant' in m1, false);
  assert.equal(m1.pricing.inputPerM, 2);
  assert.equal(m1.pricing.outputPerM, 4);
  assert.deepEqual(m1.benchmarks, { intelligenceIndex: null, codingAgentIndex: null });

  const m2 = ds.models.find((m) => m.id === 'provider2/model-02');
  assert.equal(m2.usage, null);

  assert.ok(ds.rankings.usage.includes('provider1/model-01'));
  assert.ok(ds.rankings.usage.includes('provider0/model-00'));
  assert.equal(ds.rankings.openSourceTrending[0], 'org/hf-b');
  assert.ok(ds.rankings.free.includes('provider0/model-00'));

  const ids = new Set(ds.models.map((m) => m.id));
  for (const key of ['usage', 'lowPrice', 'free', 'longContext', 'newest']) {
    for (const id of ds.rankings[key]) assert.ok(ids.has(id), `${key} has ${id}`);
  }
  for (const id of ds.rankings.openSourceTrending) {
    assert.ok(ds.openSourceTrending.some((h) => h.id === id));
  }

  assert.equal(validateDataset(ds), true);
  assert.doesNotThrow(() => JSON.stringify(ds));
});

test('buildDataset reuses previous optional sections and marks them stale', () => {
  const first = buildDataset({
    openRouterModels: makeModels(),
    usageStats: makeUsage(),
    huggingFace: makeHf(),
    now: '2026-12-30T02:15:00.000Z',
  });
  const later = '2026-12-31T02:15:00.000Z';
  const changed = makeModels();
  changed[0] = rawModel(0, { pricing: { prompt: '0.000009', completion: '0.00001' } });

  const second = buildDataset({
    openRouterModels: changed,
    usageStats: null,
    huggingFace: [],
    previous: first,
    now: later,
  });

  assert.equal(second.updatedAt, later);
  assert.deepEqual(
    second.sources.map((s) => [s.id, s.status, s.fetchedAt]),
    [
      ['openrouter-models', 'ok', later],
      ['openrouter-usage', 'stale', '2026-12-30T02:15:00.000Z'],
      ['huggingface-trending', 'stale', '2026-12-30T02:15:00.000Z'],
    ],
  );
  assert.deepEqual(
    second.models.find((m) => m.id === 'provider1/model-01').usage,
    { tokens: 380, requests: 2 },
  );
  assert.equal(second.models.find((m) => m.id === 'provider0/model-00').pricing.inputPerM, 9);
  assert.deepEqual(second.openSourceTrending, first.openSourceTrending);
  assert.deepEqual(second.usageWindow, first.usageWindow);
  assert.ok(second.rankings.lowPrice.includes('provider0/model-00'));
  assert.equal(validateDataset(second), true);
});

test('buildDataset handles missing optional sources without previous data', () => {
  const ds = buildDataset({
    openRouterModels: makeModels(),
    usageStats: null,
    huggingFace: null,
    previous: null,
    now: NOW,
  });

  assert.deepEqual(
    ds.sources.map((s) => [s.id, s.status, s.fetchedAt]),
    [
      ['openrouter-models', 'ok', NOW],
      ['openrouter-usage', 'stale', null],
      ['huggingface-trending', 'stale', null],
    ],
  );
  assert.ok(ds.models.every((m) => m.usage === null));
  assert.equal(ds.usageWindow, null);
  assert.deepEqual(ds.openSourceTrending, []);
  assert.deepEqual(ds.rankings.openSourceTrending, []);
  assert.equal(validateDataset(ds), true);
});

test('buildDataset throws when required model source is missing or insufficient', () => {
  assert.throws(() => buildDataset({ openRouterModels: null, now: NOW }));
  assert.throws(() => buildDataset({ openRouterModels: makeModels(10), now: NOW }));
  assert.throws(() =>
    buildDataset({
      openRouterModels: makeModels(50).map((m) => ({ ...m, pricing: { prompt: '-1', completion: '-1' } })),
      now: NOW,
    }),
  );
  assert.throws(() =>
    buildDataset({
      openRouterModels: makeModels(50).map((m) => ({
        ...m,
        architecture: { input_modalities: ['text'], output_modalities: ['image'] },
      })),
      now: NOW,
    }),
  );
});

test('validateDataset rejects negative prices and unknown ranking ids', () => {
  const ds = buildDataset({
    openRouterModels: makeModels(),
    usageStats: makeUsage(),
    huggingFace: makeHf(),
    now: NOW,
  });

  const badPrice = structuredClone(ds);
  badPrice.models[0].pricing.inputPerM = -1;
  assert.throws(() => validateDataset(badPrice), /price|inputPerM|negative/i);

  const badRanking = structuredClone(ds);
  badRanking.rankings.usage[0] = 'missing/model';
  assert.throws(() => validateDataset(badRanking), /ranking|unknown|missing/i);

  const badBenchmark = structuredClone(ds);
  badBenchmark.models[0].benchmarks.intelligenceIndex = -5;
  assert.throws(() => validateDataset(badBenchmark), /benchmarks|intelligence/i);
});
