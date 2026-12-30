const VARIANT_SUFFIXES = new Set(['free', 'batch', 'tee']);

function round6(value) {
  return Math.round(value * 1e6) / 1e6;
}

export function extractProvider(name, id) {
  if (typeof name === 'string') {
    const idx = name.indexOf(':');
    if (idx > 0) {
      const prefix = name.slice(0, idx).trim();
      if (prefix) return prefix;
    }
  }
  const fallback = typeof id === 'string' ? id.split('/')[0] : '';
  return fallback;
}

export function toPricePerM(value) {
  if (value === null || value === undefined || value === '') return NaN;
  const num = Number(value);
  if (!Number.isFinite(num)) return NaN;
  return round6(num * 1e6);
}

function modelVariant(id) {
  const idx = id.lastIndexOf(':');
  if (idx === -1) return 'standard';
  const suffix = id.slice(idx + 1);
  return VARIANT_SUFFIXES.has(suffix) ? suffix : 'standard';
}

export function normalizeModel(raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (typeof raw.id !== 'string' || !raw.id) return null;
  if (typeof raw.name !== 'string' || !raw.name) return null;

  const outputModalities = Array.isArray(raw.architecture?.output_modalities)
    ? raw.architecture.output_modalities
    : [];
  if (!outputModalities.includes('text')) return null;

  const inputModalities = Array.isArray(raw.architecture?.input_modalities)
    ? raw.architecture.input_modalities
    : [];

  const pricing = raw.pricing || {};
  const inputPerM = toPricePerM(pricing.prompt);
  const outputPerM = toPricePerM(pricing.completion);
  if (!Number.isFinite(inputPerM) || inputPerM < 0) return null;
  if (!Number.isFinite(outputPerM) || outputPerM < 0) return null;

  let cacheReadPerM = null;
  if (pricing.input_cache_read !== null && pricing.input_cache_read !== undefined && pricing.input_cache_read !== '') {
    const cache = toPricePerM(pricing.input_cache_read);
    if (Number.isFinite(cache) && cache >= 0) cacheReadPerM = cache;
  }

  const contextLength = Number(raw.context_length);
  if (!Number.isFinite(contextLength) || contextLength < 0) return null;

  const maxOutputNum = Number(raw.top_provider?.max_completion_tokens);
  const maxOutput = Number.isFinite(maxOutputNum) && maxOutputNum >= 0 ? maxOutputNum : null;

  let created = null;
  if (raw.created !== null && raw.created !== undefined && raw.created !== '' && Number.isFinite(Number(raw.created))) {
    const date = new Date(Number(raw.created) * 1000);
    if (!Number.isNaN(date.getTime())) created = date.toISOString().slice(0, 10);
  }
  if (created === null) return null;

  const supported = Array.isArray(raw.supported_parameters) ? raw.supported_parameters : [];
  const aa = raw.benchmarks?.artificial_analysis;
  const benchmarkScore = (value) => {
    const n = Number(value);
    return value !== null && value !== undefined && value !== '' && Number.isFinite(n) && n >= 0
      ? n
      : null;
  };
  const benchmarks = {
    intelligenceIndex: benchmarkScore(aa?.intelligence_index),
    codingAgentIndex: benchmarkScore(aa?.coding_agent_index),
  };
  const id = raw.id;

  return {
    id,
    name: raw.name,
    provider: extractProvider(raw.name, id),
    url: `https://openrouter.ai/${id}`,
    created,
    contextLength,
    maxOutput,
    inputModalities,
    outputModalities,
    pricing: {
      inputPerM,
      outputPerM,
      cacheReadPerM,
      blendedPerM: round6(inputPerM * 0.75 + outputPerM * 0.25),
    },
    isOpenWeights: Boolean(raw.is_open_weight),
    supportsTools: supported.includes('tools'),
    supportsReasoning: supported.includes('reasoning') || supported.includes('include_reasoning'),
    benchmarks,
    usage: null,
    canonicalSlug: typeof raw.canonical_slug === 'string' && raw.canonical_slug ? raw.canonical_slug : id,
    variant: modelVariant(id),
  };
}

export function normalizeModels(rawModels) {
  if (!Array.isArray(rawModels)) return [];
  return rawModels
    .map(normalizeModel)
    .filter(Boolean)
    .sort((a, b) => a.id.localeCompare(b.id));
}

export function normalizeHuggingFace(rawModels, limit = 30) {
  if (!Array.isArray(rawModels)) return [];
  const nonNeg = (value) => {
    const n = Number(value);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  };
  return rawModels
    .filter((item) => item && typeof item.id === 'string' && item.id)
    .map((item) => ({
      id: item.id,
      url: `https://huggingface.co/${item.id}`,
      author: typeof item.author === 'string' && item.author ? item.author : item.id.split('/')[0] || '',
      likes: nonNeg(item.likes),
      downloads: nonNeg(item.downloads),
      trendingScore: nonNeg(item.trendingScore),
      pipelineTag: item.pipeline_tag ?? null,
      lastModified: item.lastModified ?? null,
    }))
    .sort((a, b) => b.trendingScore - a.trendingScore || a.id.localeCompare(b.id))
    .slice(0, limit);
}

export function aggregateUsage(statsRecords, models) {
  if (!Array.isArray(statsRecords) || statsRecords.length === 0) {
    return { usageById: {}, window: null };
  }

  const lookup = new Map();
  for (const model of models) {
    const canonicalKey = `${model.canonicalSlug}|${model.variant}`;
    const idKey = `${model.id}|${model.variant}`;
    if (!lookup.has(canonicalKey)) lookup.set(canonicalKey, model.id);
    if (!lookup.has(idKey)) lookup.set(idKey, model.id);
  }

  const totals = new Map();
  let start = null;
  let end = null;

  for (const record of statsRecords) {
    if (!record || typeof record !== 'object') continue;
    const date = typeof record.date === 'string' ? record.date.slice(0, 10) : null;
    if (date) {
      if (start === null || date < start) start = date;
      if (end === null || date > end) end = date;
    }

    const slug = record.model_permaslug;
    const variant = record.variant || 'standard';
    if (typeof slug !== 'string') continue;
    const id = lookup.get(`${slug}|${variant}`);
    if (!id) continue;

    const prompt = Number(record.total_prompt_tokens);
    const completion = Number(record.total_completion_tokens);
    const requests = Number(record.count);
    if (![prompt, completion, requests].every((n) => Number.isFinite(n) && n >= 0)) continue;

    const current = totals.get(id) || { tokens: 0, requests: 0 };
    current.tokens += prompt + completion;
    current.requests += requests;
    totals.set(id, current);
  }

  const usageById = {};
  for (const [id, value] of totals) usageById[id] = value;

  return {
    usageById,
    window: start !== null && end !== null ? { start, end } : null,
  };
}
