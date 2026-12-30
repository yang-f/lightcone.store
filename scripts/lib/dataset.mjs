import { normalizeModels, normalizeHuggingFace, aggregateUsage } from './models.mjs';
import { buildRankings } from './rankings.mjs';

export const SOURCE_DEFS = [
  {
    id: 'openrouter-models',
    name: 'OpenRouter Models API',
    url: 'https://openrouter.ai/api/v1/models',
  },
  {
    id: 'openrouter-usage',
    name: 'OpenRouter Usage Stats',
    url: 'https://openrouter.ai/api/frontend/v1/public/stats/rankings/models',
  },
  {
    id: 'huggingface-trending',
    name: 'Hugging Face Trending Models',
    url: 'https://huggingface.co/api/models?sort=trendingScore&limit=30',
  },
];

function previousFetchedAt(previous, sourceId) {
  const source = previous?.sources?.find((s) => s.id === sourceId);
  return source?.fetchedAt ?? null;
}

function toPublicModel(model) {
  return {
    id: model.id,
    name: model.name,
    provider: model.provider,
    url: model.url,
    created: model.created,
    contextLength: model.contextLength,
    maxOutput: model.maxOutput,
    inputModalities: model.inputModalities,
    outputModalities: model.outputModalities,
    pricing: model.pricing,
    isOpenWeights: model.isOpenWeights,
    supportsTools: model.supportsTools,
    supportsReasoning: model.supportsReasoning,
    benchmarks: model.benchmarks,
    usage: model.usage,
  };
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function isFiniteNonNegative(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function isValidIso(value) {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value));
}

export function buildDataset({
  openRouterModels,
  usageStats,
  huggingFace,
  previous = null,
  now = new Date(),
} = {}) {
  const nowIso = new Date(now).toISOString();

  assert(Array.isArray(openRouterModels), 'Required source openrouter-models failed: expected array');
  const models = normalizeModels(openRouterModels);
  assert(
    models.length >= 50,
    `Required source openrouter-models returned too few usable models: ${models.length} (need >= 50)`,
  );

  const usageFresh = Array.isArray(usageStats) && usageStats.length > 0;
  let usageWindow;
  if (usageFresh) {
    const { usageById, window } = aggregateUsage(usageStats, models);
    for (const model of models) model.usage = usageById[model.id] ?? null;
    usageWindow = window;
  } else {
    const previousUsage = new Map((previous?.models ?? []).map((m) => [m.id, m.usage]));
    for (const model of models) {
      const usage = previousUsage.get(model.id);
      model.usage = usage && typeof usage === 'object'
        ? { tokens: usage.tokens, requests: usage.requests }
        : null;
    }
    usageWindow = previous?.usageWindow ?? null;
  }

  const normalizedHf = Array.isArray(huggingFace) ? normalizeHuggingFace(huggingFace) : [];
  const hfFresh = normalizedHf.length > 0;
  const openSourceTrending = hfFresh
    ? normalizedHf
    : Array.isArray(previous?.openSourceTrending)
      ? previous.openSourceTrending.map((item) => ({ ...item }))
      : [];

  const publicModels = models.map(toPublicModel);
  const rankings = buildRankings(publicModels, openSourceTrending);

  const sources = [
    { ...SOURCE_DEFS[0], fetchedAt: nowIso, status: 'ok' },
    {
      ...SOURCE_DEFS[1],
      fetchedAt: usageFresh ? nowIso : previousFetchedAt(previous, SOURCE_DEFS[1].id),
      status: usageFresh ? 'ok' : 'stale',
    },
    {
      ...SOURCE_DEFS[2],
      fetchedAt: hfFresh ? nowIso : previousFetchedAt(previous, SOURCE_DEFS[2].id),
      status: hfFresh ? 'ok' : 'stale',
    },
  ];

  const dataset = {
    schemaVersion: 1,
    updatedAt: nowIso,
    sources,
    models: publicModels,
    usageWindow,
    openSourceTrending,
    rankings,
  };

  validateDataset(dataset);
  return dataset;
}

export function validateDataset(dataset) {
  assert(dataset && typeof dataset === 'object', 'Dataset must be an object');
  assert(dataset.schemaVersion === 1, 'schemaVersion must be 1');
  assert(isValidIso(dataset.updatedAt), 'updatedAt must be a valid ISO date string');
  assert(Array.isArray(dataset.models), 'models must be an array');
  assert(dataset.models.length >= 50, `models must contain at least 50 entries, got ${dataset.models.length}`);

  const modelIds = new Set();
  for (const model of dataset.models) {
    assert(model && typeof model === 'object', 'model must be an object');
    for (const key of ['id', 'name', 'provider', 'url']) {
      assert(typeof model[key] === 'string' && model[key].length > 0, `model.${key} must be a non-empty string`);
    }
    assert(!modelIds.has(model.id), `duplicate model id: ${model.id}`);
    modelIds.add(model.id);
    assert(
      typeof model.created === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(model.created),
      `model.created invalid for ${model.id}`,
    );
    assert(isFiniteNonNegative(model.contextLength), `model.contextLength invalid for ${model.id}`);
    assert(
      model.maxOutput === null || isFiniteNonNegative(model.maxOutput),
      `model.maxOutput invalid for ${model.id}`,
    );
    assert(
      Array.isArray(model.inputModalities) &&
        Array.isArray(model.outputModalities) &&
        model.outputModalities.includes('text'),
      `model modalities invalid for ${model.id}`,
    );
    assert(model.pricing && typeof model.pricing === 'object', `model.pricing missing for ${model.id}`);
    for (const key of ['inputPerM', 'outputPerM', 'blendedPerM']) {
      assert(
        isFiniteNonNegative(model.pricing[key]),
        `model.pricing.${key} must be a finite non-negative number for ${model.id}`,
      );
    }
    assert(
      model.pricing.cacheReadPerM === null || isFiniteNonNegative(model.pricing.cacheReadPerM),
      `model.pricing.cacheReadPerM invalid for ${model.id}`,
    );
    assert(
      typeof model.isOpenWeights === 'boolean' &&
        typeof model.supportsTools === 'boolean' &&
        typeof model.supportsReasoning === 'boolean',
      `model flags invalid for ${model.id}`,
    );
    assert(
      model.benchmarks && typeof model.benchmarks === 'object',
      `model.benchmarks invalid for ${model.id}`,
    );
    for (const key of ['intelligenceIndex', 'codingAgentIndex']) {
      const value = model.benchmarks[key];
      assert(
        value === null || isFiniteNonNegative(value),
        `model.benchmarks.${key} invalid for ${model.id}`,
      );
    }
    if (model.usage !== null) {
      assert(model.usage && typeof model.usage === 'object', `model.usage invalid for ${model.id}`);
      assert(
        isFiniteNonNegative(model.usage.tokens) && isFiniteNonNegative(model.usage.requests),
        `model.usage values invalid for ${model.id}`,
      );
    }
  }

  if (dataset.usageWindow !== null) {
    assert(
      dataset.usageWindow &&
        typeof dataset.usageWindow.start === 'string' &&
        typeof dataset.usageWindow.end === 'string',
      'usageWindow invalid',
    );
  }

  assert(Array.isArray(dataset.openSourceTrending), 'openSourceTrending must be an array');
  const hfIds = new Set();
  for (const item of dataset.openSourceTrending) {
    assert(item && typeof item.id === 'string' && item.id, 'openSourceTrending.id invalid');
    assert(!hfIds.has(item.id), `duplicate openSourceTrending id: ${item.id}`);
    hfIds.add(item.id);
    assert(typeof item.url === 'string' && typeof item.author === 'string', `openSourceTrending fields invalid for ${item.id}`);
    for (const key of ['likes', 'downloads', 'trendingScore']) {
      assert(isFiniteNonNegative(item[key]), `openSourceTrending.${key} invalid for ${item.id}`);
    }
  }

  assert(dataset.rankings && typeof dataset.rankings === 'object', 'rankings missing');
  const rankingKeys = [
    'usage',
    'lowPrice',
    'free',
    'longContext',
    'newest',
    'openSourceTrending',
    'intelligence',
    'coding',
  ];
  for (const key of rankingKeys) {
    const ids = dataset.rankings[key];
    assert(Array.isArray(ids), `rankings.${key} must be an array`);
    assert(ids.length <= 20, `rankings.${key} exceeds 20 entries`);
    const validSet = key === 'openSourceTrending' ? hfIds : modelIds;
    for (const id of ids) {
      assert(typeof id === 'string' && validSet.has(id), `rankings.${key} references unknown id: ${id}`);
    }
  }

  assert(Array.isArray(dataset.sources), 'sources must be an array');
  for (const def of SOURCE_DEFS) {
    const source = dataset.sources.find((s) => s.id === def.id);
    assert(source, `sources missing ${def.id}`);
    assert(source.status === 'ok' || source.status === 'stale', `sources.${def.id}.status invalid`);
    assert(
      source.fetchedAt === null || isValidIso(source.fetchedAt),
      `sources.${def.id}.fetchedAt invalid`,
    );
    assert(
      typeof source.name === 'string' && typeof source.url === 'string',
      `sources.${def.id} metadata invalid`,
    );
  }

  return true;
}
