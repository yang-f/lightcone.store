function byId(a, b) {
  return a.id.localeCompare(b.id);
}

function ranked(models, comparator, limit) {
  return [...models]
    .sort((a, b) => comparator(a, b) || byId(a, b))
    .slice(0, limit)
    .map((m) => m.id);
}

export function buildRankings(models, openSourceTrending, limit = 20) {
  const list = Array.isArray(models) ? models : [];
  const hf = Array.isArray(openSourceTrending) ? openSourceTrending : [];

  return {
    usage: ranked(
      list.filter((m) => m.usage && m.usage.tokens > 0),
      (a, b) => b.usage.tokens - a.usage.tokens,
      limit,
    ),
    lowPrice: ranked(
      list.filter((m) => !(m.pricing.inputPerM === 0 && m.pricing.outputPerM === 0)),
      (a, b) => a.pricing.blendedPerM - b.pricing.blendedPerM,
      limit,
    ),
    free: ranked(
      list.filter((m) => m.pricing.inputPerM === 0 && m.pricing.outputPerM === 0),
      (a, b) => (b.usage?.tokens ?? -1) - (a.usage?.tokens ?? -1),
      limit,
    ),
    longContext: ranked(
      list,
      (a, b) => b.contextLength - a.contextLength,
      limit,
    ),
    newest: ranked(
      list,
      (a, b) => (b.created || '').localeCompare(a.created || ''),
      limit,
    ),
    openSourceTrending: ranked(
      hf,
      (a, b) => b.trendingScore - a.trendingScore,
      limit,
    ),
    intelligence: ranked(
      list.filter((m) => typeof m.benchmarks?.intelligenceIndex === 'number'),
      (a, b) => b.benchmarks.intelligenceIndex - a.benchmarks.intelligenceIndex,
      limit,
    ),
    coding: ranked(
      list.filter((m) => typeof m.benchmarks?.codingAgentIndex === 'number'),
      (a, b) => b.benchmarks.codingAgentIndex - a.benchmarks.codingAgentIndex,
      limit,
    ),
  };
}
