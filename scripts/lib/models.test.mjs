import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractProvider,
  toPricePerM,
  normalizeModel,
  normalizeModels,
  normalizeHuggingFace,
  aggregateUsage,
} from './models.mjs';

function rawModel(overrides = {}) {
  return {
    id: 'acme/test-1',
    name: 'Acme: Test 1',
    canonical_slug: 'acme/test-1-20261201',
    created: 1796083200,
    context_length: 128000,
    architecture: {
      input_modalities: ['text'],
      output_modalities: ['text'],
    },
    pricing: {
      prompt: '0.0000003',
      completion: '0.0000012',
      input_cache_read: '0.000000006',
    },
    top_provider: { max_completion_tokens: 64000 },
    is_open_weight: false,
    supported_parameters: ['tools', 'reasoning'],
    ...overrides,
  };
}

test('extractProvider uses name prefix then id prefix', () => {
  assert.equal(extractProvider('OpenAI: GPT-6', 'openai/gpt-6'), 'OpenAI');
  assert.equal(extractProvider('No colon', 'anthropic/claude'), 'anthropic');
  assert.equal(extractProvider(null, 'x/y'), 'x');
  assert.equal(extractProvider(': Empty', 'z/model'), 'z');
});

test('toPricePerM converts and rounds', () => {
  assert.equal(toPricePerM('0.0000003'), 0.3);
  assert.equal(toPricePerM('0'), 0);
  assert.equal(toPricePerM('-1'), -1000000);
  assert.ok(Number.isNaN(toPricePerM('abc')));
  assert.equal(toPricePerM('0.0000001234567'), 0.123457);
  assert.equal(toPricePerM(0.0000003), 0.3);
});

test('normalizeModel maps fields and blended price', () => {
  const m = normalizeModel(rawModel());
  assert.equal(m.id, 'acme/test-1');
  assert.equal(m.name, 'Acme: Test 1');
  assert.equal(m.provider, 'Acme');
  assert.equal(m.url, 'https://openrouter.ai/acme/test-1');
  assert.equal(m.created, '2026-12-01');
  assert.equal(m.contextLength, 128000);
  assert.equal(m.maxOutput, 64000);
  assert.deepEqual(m.inputModalities, ['text']);
  assert.deepEqual(m.outputModalities, ['text']);
  assert.deepEqual(m.pricing, {
    inputPerM: 0.3,
    outputPerM: 1.2,
    cacheReadPerM: 0.006,
    blendedPerM: 0.525,
  });
  assert.equal(m.isOpenWeights, false);
  assert.equal(m.supportsTools, true);
  assert.equal(m.supportsReasoning, true);
  assert.equal(m.usage, null);
  assert.equal(m.canonicalSlug, 'acme/test-1-20261201');
  assert.equal(m.variant, 'standard');
});

test('normalizeModel rejects negative, missing, invalid prices and non-text output', () => {
  assert.equal(normalizeModel(rawModel({ pricing: { prompt: '-1', completion: '-1' } })), null);
  assert.equal(normalizeModel(rawModel({ pricing: { completion: '0.000001' } })), null);
  assert.equal(normalizeModel(rawModel({ pricing: { prompt: 'abc', completion: '1' } })), null);
  assert.equal(
    normalizeModel(rawModel({ architecture: { input_modalities: ['text'], output_modalities: ['image'] } })),
    null,
  );
  assert.equal(normalizeModel(rawModel({ created: null })), null);
  assert.equal(normalizeModel(rawModel({ created: 'not-a-timestamp' })), null);
});

test('normalizeModel handles variants and reasoning parameter aliases', () => {
  const free = normalizeModel(rawModel({ id: 'acme/test-1:free', pricing: { prompt: '0', completion: '0' } }));
  assert.equal(free.variant, 'free');
  assert.equal(free.canonicalSlug, 'acme/test-1-20261201');

  const batch = normalizeModel(rawModel({ id: 'acme/test-1:batch' }));
  assert.equal(batch.variant, 'batch');
  const tee = normalizeModel(rawModel({ id: 'acme/test-1:tee' }));
  assert.equal(tee.variant, 'tee');

  const noReasoning = normalizeModel(rawModel({ id: 'acme/no-r', supported_parameters: ['tools'] }));
  assert.equal(noReasoning.supportsReasoning, false);
  const aliasReasoning = normalizeModel(rawModel({ id: 'acme/alias-r', supported_parameters: ['include_reasoning'] }));
  assert.equal(aliasReasoning.supportsReasoning, true);
  const noTools = normalizeModel(rawModel({ id: 'acme/no-tools', supported_parameters: [] }));
  assert.equal(noTools.supportsTools, false);

  const noSlug = normalizeModel(rawModel({ id: 'acme/no-slug', canonical_slug: null }));
  assert.equal(noSlug.canonicalSlug, 'acme/no-slug');
});

test('normalizeModel extracts capability benchmarks safely', () => {
  const withBenchmarks = normalizeModel(
    rawModel({
      benchmarks: {
        artificial_analysis: {
          intelligence_index: 52,
          coding_agent_index: 47.5,
        },
      },
    }),
  );
  assert.deepEqual(withBenchmarks.benchmarks, {
    intelligenceIndex: 52,
    codingAgentIndex: 47.5,
  });

  const missing = normalizeModel(rawModel());
  assert.deepEqual(missing.benchmarks, {
    intelligenceIndex: null,
    codingAgentIndex: null,
  });

  const invalid = normalizeModel(
    rawModel({
      benchmarks: {
        artificial_analysis: {
          intelligence_index: -3,
          coding_agent_index: 'n/a',
        },
      },
    }),
  );
  assert.deepEqual(invalid.benchmarks, {
    intelligenceIndex: null,
    codingAgentIndex: null,
  });
});

test('normalizeModels drops nulls and sorts by id', () => {
  const result = normalizeModels([
    rawModel({ id: 'zeta/model', canonical_slug: 'zeta/model' }),
    rawModel({ pricing: { prompt: '-1', completion: '-1' } }),
    rawModel({ id: 'alpha/model', canonical_slug: 'alpha/model' }),
  ]);
  assert.deepEqual(result.map((m) => m.id), ['alpha/model', 'zeta/model']);
});

test('normalizeHuggingFace maps, filters, sorts and limits', () => {
  const raw = [
    {
      id: 'org/low',
      likes: 5,
      downloads: 100,
      trendingScore: 10,
      pipeline_tag: 'text-generation',
      lastModified: '2026-12-01T00:00:00.000Z',
    },
    {
      id: 'org/high',
      likes: 50,
      downloads: 900,
      trendingScore: 90,
      pipeline_tag: 'image-text-to-text',
      lastModified: '2026-12-02T00:00:00.000Z',
    },
    { likes: 1, trendingScore: 999 },
    {
      id: 'org/tie',
      likes: 10,
      downloads: 500,
      trendingScore: 90,
    },
  ];
  const result = normalizeHuggingFace(raw, 2);
  assert.deepEqual(result.map((m) => m.id), ['org/high', 'org/tie']);
  assert.deepEqual(result[0], {
    id: 'org/high',
    url: 'https://huggingface.co/org/high',
    author: 'org',
    likes: 50,
    downloads: 900,
    trendingScore: 90,
    pipelineTag: 'image-text-to-text',
    lastModified: '2026-12-02T00:00:00.000Z',
  });
  assert.equal(result[1].pipelineTag, null);
  assert.equal(result[1].lastModified, null);
});

test('aggregateUsage matches canonical slugs, variants, exact ids and ignores unknown', () => {
  const models = normalizeModels([
    rawModel(),
    rawModel({ id: 'acme/test-1:free', canonical_slug: 'acme/test-1-20261201', pricing: { prompt: '0', completion: '0' } }),
    rawModel({ id: 'beta/model', name: 'Beta: Model', canonical_slug: 'beta/model' }),
    rawModel({ id: 'gamma/unused', name: 'Gamma: Unused', canonical_slug: 'gamma/unused' }),
  ]);
  const statsRecords = [
    {
      date: '2026-12-28 00:00:00',
      model_permaslug: 'acme/test-1-20261201',
      variant: 'standard',
      total_prompt_tokens: 100,
      total_completion_tokens: 20,
      count: 5,
    },
    {
      date: '2026-12-29 00:00:00',
      model_permaslug: 'acme/test-1-20261201',
      variant: 'standard',
      total_prompt_tokens: 300,
      total_completion_tokens: 80,
      count: 10,
    },
    {
      date: '2026-12-29 00:00:00',
      model_permaslug: 'acme/test-1-20261201',
      variant: 'free',
      total_prompt_tokens: 50,
      total_completion_tokens: 0,
      count: 2,
    },
    {
      date: '2026-12-29 00:00:00',
      model_permaslug: 'beta/model',
      variant: 'standard',
      total_prompt_tokens: 10,
      total_completion_tokens: 0,
      count: 1,
    },
    {
      date: '2026-12-29 00:00:00',
      model_permaslug: 'unknown/model-20260101',
      variant: 'standard',
      total_prompt_tokens: 9999,
      total_completion_tokens: 0,
      count: 1,
    },
  ];

  const { usageById, window } = aggregateUsage(statsRecords, models);
  assert.deepEqual(usageById['acme/test-1'], { tokens: 500, requests: 15 });
  assert.deepEqual(usageById['acme/test-1:free'], { tokens: 50, requests: 2 });
  assert.deepEqual(usageById['beta/model'], { tokens: 10, requests: 1 });
  assert.equal(usageById['gamma/unused'], undefined);
  assert.equal(usageById['unknown/model-20260101'], undefined);
  assert.deepEqual(window, { start: '2026-12-28', end: '2026-12-29' });

  assert.deepEqual(aggregateUsage([], models), { usageById: {}, window: null });
});
