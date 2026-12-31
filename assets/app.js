const RANKING_BOARDS = [
  { key: 'usage', label: '用量热度榜', note: '基于 OpenRouter 用量统计的 API 调用热度，仅反映该平台流量，不代表模型能力强弱。' },
  { key: 'intelligence', label: '能力榜', note: 'Artificial Analysis Intelligence Index（来自 OpenRouter 模型数据），仅覆盖部分模型，不是唯一标准。' },
  { key: 'coding', label: '编程榜', note: 'Artificial Analysis Coding Agent Index（来自 OpenRouter 模型数据），仅覆盖部分模型。' },
  { key: 'lowPrice', label: '低价榜', note: '按混合价（0.75 × 输入价 + 0.25 × 输出价）升序，排除免费模型。' },
  { key: 'free', label: '免费榜', note: '输入价与输出价均为 0 的模型，按 OpenRouter 用量降序。' },
  { key: 'longContext', label: '长上下文榜', note: '按上下文长度降序。' },
  { key: 'newest', label: '新模型榜', note: '按 OpenRouter 收录的模型发布时间降序。' },
];
const VALID_SORTS = ['usage', 'intelligence', 'coding', 'outputPrice', 'inputPrice', 'context', 'newest', 'name'];
const VALID_MODALITIES = ['all', 'text', 'image', 'audio', 'video'];
const MAX_COMPARE = 4;
const FAVORITES_KEY = 'lightcone.favorites';

const state = {
  dataset: null,
  search: '',
  inputModality: 'all',
  openOnly: false,
  freeOnly: false,
  toolsOnly: false,
  reasoningOnly: false,
  favoriteOnly: false,
  favorites: loadFavorites(),
  compareIds: [],
  costInput: 1,
  costOutput: 0.2,
  sort: 'usage',
  rankingKey: 'usage',
  theme: resolveInitialTheme(),
};

function loadFavorites() {
  try {
    const parsed = JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]');
    return new Set(Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : []);
  } catch {
    return new Set();
  }
}

function saveFavorites() {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify([...state.favorites]));
  } catch {
    // Ignore storage failures (private mode / quota).
  }
}

function resolveInitialTheme() {
  let saved = null;
  try {
    saved = localStorage.getItem('theme');
  } catch {
    saved = null;
  }
  if (saved === 'light' || saved === 'dark') return saved;
  const prefersDark =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  return prefersDark ? 'dark' : 'light';
}


const els = {
  themeToggle: document.getElementById('themeToggle'),
  updatedAt: document.getElementById('updatedAt'),
  sourceList: document.getElementById('sourceList'),
  loadError: document.getElementById('loadError'),
  retryBtn: document.getElementById('retryBtn'),
  content: document.getElementById('content'),
  rankingTabs: document.getElementById('rankingTabs'),
  rankingList: document.getElementById('rankingList'),
  rankingNote: document.getElementById('rankingNote'),
  rankingStatus: document.getElementById('rankingStatus'),
  compareCount: document.getElementById('compareCount'),
  compareGrid: document.getElementById('compareGrid'),
  costInputTokens: document.getElementById('costInputTokens'),
  costOutputTokens: document.getElementById('costOutputTokens'),
  openSourceList: document.getElementById('openSourceList'),
  openSourceStatus: document.getElementById('openSourceStatus'),
  modelStatus: document.getElementById('modelStatus'),
  modelSearch: document.getElementById('modelSearch'),
  modalitySelect: document.getElementById('modalitySelect'),
  sortSelect: document.getElementById('sortSelect'),
  openOnly: document.getElementById('openOnly'),
  freeOnly: document.getElementById('freeOnly'),
  toolsOnly: document.getElementById('toolsOnly'),
  reasoningOnly: document.getElementById('reasoningOnly'),
  favOnly: document.getElementById('favOnly'),
  resultCount: document.getElementById('resultCount'),
  modelsTableBody: document.getElementById('modelsTableBody'),
  statModels: document.getElementById('statModels'),
  statProviders: document.getElementById('statProviders'),
  statFree: document.getElementById('statFree'),
  statOpen: document.getElementById('statOpen'),
};

init();

function init() {
  document.documentElement.classList.add('has-reveal');
  applyTheme(state.theme);
  applyUrlState();
  attachEvents();
  initRevealObserver();
  initStarfield();
  loadData();
}

function applyUrlState() {
  const params = new URLSearchParams(window.location.search);
  const q = params.get('q') ?? params.get('search');
  if (q) {
    state.search = q.trim();
    els.modelSearch.value = state.search;
  }
  const modality = params.get('modality');
  if (VALID_MODALITIES.includes(modality)) {
    state.inputModality = modality;
    els.modalitySelect.value = modality;
  }
  const sort = params.get('sort');
  if (VALID_SORTS.includes(sort)) {
    state.sort = sort;
    els.sortSelect.value = sort;
  }
  const bool = (key) => params.get(key) === '1' || params.get(key) === 'true';
  if (bool('open')) {
    state.openOnly = true;
    els.openOnly.checked = true;
  }
  if (bool('free')) {
    state.freeOnly = true;
    els.freeOnly.checked = true;
  }
  if (bool('tools')) {
    state.toolsOnly = true;
    els.toolsOnly.checked = true;
  }
  if (bool('reasoning')) {
    state.reasoningOnly = true;
    els.reasoningOnly.checked = true;
  }
  if (bool('fav')) {
    state.favoriteOnly = true;
    els.favOnly.checked = true;
  }
  const compare = params.get('compare');
  if (compare) {
    state.compareIds = compare
      .split(',')
      .map((id) => id.trim())
      .filter(Boolean)
      .slice(0, MAX_COMPARE);
  }
  const ranking = params.get('ranking');
  if (RANKING_BOARDS.some((b) => b.key === ranking)) state.rankingKey = ranking;
  const tin = Number(params.get('tin'));
  if (params.has('tin') && Number.isFinite(tin) && tin >= 0) {
    state.costInput = tin;
    els.costInputTokens.value = String(tin);
  }
  const tout = Number(params.get('tout'));
  if (params.has('tout') && Number.isFinite(tout) && tout >= 0) {
    state.costOutput = tout;
    els.costOutputTokens.value = String(tout);
  }
}

function syncUrl() {
  const params = new URLSearchParams();
  if (state.search) params.set('q', state.search);
  if (state.inputModality !== 'all') params.set('modality', state.inputModality);
  if (state.sort !== 'usage') params.set('sort', state.sort);
  if (state.openOnly) params.set('open', '1');
  if (state.freeOnly) params.set('free', '1');
  if (state.toolsOnly) params.set('tools', '1');
  if (state.reasoningOnly) params.set('reasoning', '1');
  if (state.favoriteOnly) params.set('fav', '1');
  if (state.compareIds.length) params.set('compare', state.compareIds.join(','));
  if (state.rankingKey !== 'usage') params.set('ranking', state.rankingKey);
  if (state.costInput !== 1) params.set('tin', String(state.costInput));
  if (state.costOutput !== 0.2) params.set('tout', String(state.costOutput));
  const qs = params.toString();
  const next = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`;
  window.history.replaceState(null, '', next);
}

function initRevealObserver() {
  const panels = Array.from(document.querySelectorAll('.panel'));
  if (!panels.length) return;
  const reduceMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion || typeof IntersectionObserver !== 'function') {
    panels.forEach((panel) => panel.classList.add('is-visible'));
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      }
    },
    { threshold: 0, rootMargin: '0px 0px -20px 0px' },
  );
  panels.forEach((panel, index) => {
    panel.style.transitionDelay = `${index * 70}ms`;
    observer.observe(panel);
  });
}

function attachEvents() {
  els.themeToggle.addEventListener('click', () => {
    const next = state.theme === 'dark' ? 'light' : 'dark';
    state.theme = next;
    try {
      localStorage.setItem('theme', next);
    } catch {
      // Ignore storage failures (private mode / quota).
    }
    applyTheme(next);
  });

  els.modelSearch.addEventListener('input', () => {
    state.search = els.modelSearch.value.trim();
    syncUrl();
    renderModels();
  });
  els.modalitySelect.addEventListener('change', () => {
    state.inputModality = els.modalitySelect.value;
    syncUrl();
    renderModels();
  });
  els.sortSelect.addEventListener('change', () => {
    state.sort = els.sortSelect.value;
    syncUrl();
    renderModels();
  });
  els.openOnly.addEventListener('change', () => {
    state.openOnly = els.openOnly.checked;
    syncUrl();
    renderModels();
  });
  els.freeOnly.addEventListener('change', () => {
    state.freeOnly = els.freeOnly.checked;
    syncUrl();
    renderModels();
  });
  els.toolsOnly.addEventListener('change', () => {
    state.toolsOnly = els.toolsOnly.checked;
    syncUrl();
    renderModels();
  });
  els.reasoningOnly.addEventListener('change', () => {
    state.reasoningOnly = els.reasoningOnly.checked;
    syncUrl();
    renderModels();
  });
  els.favOnly.addEventListener('change', () => {
    state.favoriteOnly = els.favOnly.checked;
    syncUrl();
    renderModels();
  });
  els.costInputTokens.addEventListener('input', () => {
    state.costInput = parseTokenInput(els.costInputTokens.value);
    syncUrl();
    renderCompare();
  });
  els.costOutputTokens.addEventListener('input', () => {
    state.costOutput = parseTokenInput(els.costOutputTokens.value);
    syncUrl();
    renderCompare();
  });
  els.retryBtn.addEventListener('click', () => loadData());

}

function parseTokenInput(value) {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function clearElement(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  if (!els.themeToggle) return;
  const isDark = theme === 'dark';
  els.themeToggle.textContent = isDark ? '☀️' : '🌙';
  const label = isDark ? '切换到浅色模式' : '切换到深色模式';
  els.themeToggle.setAttribute('aria-label', label);
  els.themeToggle.title = label;
}

async function loadData() {
  showError(false);
  try {
    const res = await fetch('assets/models.json', { cache: 'no-store' });
    if (!res.ok) throw new Error(`加载数据失败：HTTP ${res.status}`);
    const json = await res.json();
    state.dataset = json;
    const knownIds = new Set((json.models || []).map((m) => m.id));
    state.compareIds = state.compareIds.filter((id) => knownIds.has(id)).slice(0, MAX_COMPARE);
    syncUrl();
    renderAll();
  } catch (err) {
    console.error(err);
    state.dataset = null;
    showError(true);
  }
}

function showError(show) {
  els.loadError.hidden = !show;
  els.content.hidden = show;
}

function getSource(dataset, id) {
  if (!dataset || !Array.isArray(dataset.sources)) return null;
  return dataset.sources.find((s) => s.id === id) || null;
}

function formatPrice(n) {
  if (typeof n !== 'number' || !Number.isFinite(n)) return '—';
  return `$${Number(n.toFixed(6)).toString()}`;
}

function formatCompact(n) {
  if (typeof n !== 'number' || !Number.isFinite(n)) return '—';
  if (n >= 1e12) return `${(n / 1e12).toFixed(2)}T`;
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return String(n);
}

function formatTokens(n) {
  return formatCompact(n);
}

function formatCount(n) {
  return formatCompact(n);
}

function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const pad = (v) => String(v).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function setSectionStatus(el, sources) {
  if (!el) return;
  const stale = (sources || []).filter((s) => s && s.status === 'stale');
  if (stale.length === 0) {
    el.hidden = true;
    el.textContent = '';
    return;
  }
  const detail = stale
    .map((s) => `${s.name} 上次成功更新 ${s.fetchedAt ? formatDateTime(s.fetchedAt) : '无'}`)
    .join('；');
  el.textContent = `数据陈旧 · ${detail}`;
  el.hidden = false;
}

function renderAll() {
  if (!state.dataset) return;
  renderSources();
  renderHeroStats();
  const modelsSource = getSource(state.dataset, 'openrouter-models');
  const usageSource = getSource(state.dataset, 'openrouter-usage');
  const hfSource = getSource(state.dataset, 'huggingface-trending');
  setSectionStatus(els.modelStatus, [modelsSource]);
  setSectionStatus(els.rankingStatus, [modelsSource, usageSource]);
  setSectionStatus(els.openSourceStatus, [hfSource]);
  renderRankingTabs();
  renderRankings();
  renderCompare();
  renderOpenSource();
  renderModels();
}

function renderRankingTabs() {
  clearElement(els.rankingTabs);
  for (const board of RANKING_BOARDS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip';
    btn.textContent = board.label;
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', String(board.key === state.rankingKey));
    if (board.key === state.rankingKey) btn.classList.add('active');
    btn.addEventListener('click', () => {
      state.rankingKey = board.key;
      syncUrl();
      renderRankingTabs();
      renderRankings();
    });
    els.rankingTabs.appendChild(btn);
  }
}

function rankingMetric(key, model) {
  switch (key) {
    case 'usage':
      return model.usage
        ? `${formatTokens(model.usage.tokens)} tokens · ${formatCount(model.usage.requests)} 请求`
        : '暂无数据';
    case 'lowPrice':
      return `混合价 ${formatPrice(model.pricing.blendedPerM)} / 1M · 输入 ${formatPrice(model.pricing.inputPerM)} · 输出 ${formatPrice(model.pricing.outputPerM)}`;
    case 'free':
      return `免费 · ${model.usage ? `${formatTokens(model.usage.tokens)} tokens` : '暂无用量'}`;
    case 'longContext':
      return `${formatTokens(model.contextLength)} 上下文`;
    case 'newest':
      return `发布于 ${model.created || '—'}`;
    case 'intelligence':
      return `AA 智能指数 ${formatScore(model.benchmarks?.intelligenceIndex)}`;
    case 'coding':
      return `AA 编程代理指数 ${formatScore(model.benchmarks?.codingAgentIndex)}`;
    default:
      return '';
  }
}

function formatScore(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function renderRankings() {
  const dataset = state.dataset;
  const models = new Map((dataset.models || []).map((m) => [m.id, m]));
  const ids = (dataset.rankings && dataset.rankings[state.rankingKey]) || [];
  const board = RANKING_BOARDS.find((b) => b.key === state.rankingKey);
  if (els.rankingNote) els.rankingNote.textContent = board?.note || '';
  clearElement(els.rankingList);

  if (ids.length === 0) {
    const li = document.createElement('li');
    li.className = 'empty-item';
    li.textContent = '暂无榜单数据。';
    els.rankingList.appendChild(li);
    return;
  }

  const frag = document.createDocumentFragment();
  ids.forEach((id, index) => {
    const model = models.get(id);
    if (!model) return;
    const li = document.createElement('li');
    li.className = index < 3 ? `ranking-item top-${index + 1}` : 'ranking-item';
    li.style.setProperty('--i', String(Math.min(index, 10)));

    const rank = document.createElement('span');
    rank.className = 'rank-no';
    rank.textContent = String(index + 1);

    const main = document.createElement('div');
    main.className = 'ranking-main';
    const link = document.createElement('a');
    link.className = 'ranking-name';
    link.href = model.url;
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = model.name;
    const meta = document.createElement('div');
    meta.className = 'ranking-meta';
    meta.textContent = `${model.provider} · ${model.id}`;
    main.appendChild(link);
    main.appendChild(meta);

    const metric = document.createElement('span');
    metric.className = 'ranking-metric';
    metric.textContent = rankingMetric(state.rankingKey, model);

    li.appendChild(rank);
    li.appendChild(main);
    li.appendChild(metric);
    frag.appendChild(li);
  });
  els.rankingList.appendChild(frag);
}

function renderOpenSource() {
  const dataset = state.dataset;
  const items = new Map((dataset.openSourceTrending || []).map((item) => [item.id, item]));
  const ids = (dataset.rankings && dataset.rankings.openSourceTrending) || [];
  clearElement(els.openSourceList);

  if (ids.length === 0) {
    const li = document.createElement('li');
    li.className = 'empty-item';
    li.textContent = '暂无开源趋势数据。';
    els.openSourceList.appendChild(li);
    return;
  }

  const frag = document.createDocumentFragment();
  ids.forEach((id, index) => {
    const item = items.get(id);
    if (!item) return;
    const li = document.createElement('li');
    li.className = 'os-item';
    li.style.setProperty('--i', String(Math.min(index, 10)));

    const rank = document.createElement('span');
    rank.className = 'rank-no';
    rank.textContent = String(index + 1);

    const main = document.createElement('div');
    main.className = 'os-main';
    const link = document.createElement('a');
    link.className = 'os-name';
    link.href = item.url;
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = item.id;
    const meta = document.createElement('div');
    meta.className = 'os-meta';
    const pipeline = item.pipelineTag ? ` · ${item.pipelineTag}` : '';
    meta.textContent =
      `${item.author} · 赞 ${formatCount(item.likes)} · 下载 ${formatCount(item.downloads)}` +
      `${pipeline} · 更新 ${formatDateTime(item.lastModified)}`;
    main.appendChild(link);
    main.appendChild(meta);

    li.appendChild(rank);
    li.appendChild(main);
    frag.appendChild(li);
  });
  els.openSourceList.appendChild(frag);
}

function renderSources() {
  const dataset = state.dataset;
  els.updatedAt.textContent = formatDateTime(dataset.updatedAt);
  els.updatedAt.setAttribute('datetime', dataset.updatedAt || '');
  clearElement(els.sourceList);

  const sources = Array.isArray(dataset.sources) ? dataset.sources : [];
  for (const source of sources) {
    const li = document.createElement('li');

    const link = document.createElement('a');
    link.href = source.url;
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = source.name;
    li.appendChild(link);

    const time = document.createElement('span');
    time.textContent = source.fetchedAt ? `更新于 ${formatDateTime(source.fetchedAt)}` : '无历史数据';
    li.appendChild(time);

    if (source.status === 'stale') {
      const stale = document.createElement('span');
      stale.className = 'source-stale';
      stale.textContent = '数据陈旧';
      li.appendChild(stale);
    }

    els.sourceList.appendChild(li);
  }
}

function isFreeModel(model) {
  return model.pricing.inputPerM === 0 && model.pricing.outputPerM === 0;
}

function toggleFavorite(id) {
  if (state.favorites.has(id)) {
    state.favorites.delete(id);
  } else {
    state.favorites.add(id);
  }
  saveFavorites();
  renderModels();
}

function toggleCompare(id) {
  const index = state.compareIds.indexOf(id);
  if (index >= 0) {
    state.compareIds.splice(index, 1);
  } else {
    if (state.compareIds.length >= MAX_COMPARE) return;
    state.compareIds.push(id);
  }
  syncUrl();
  renderCompare();
  renderModels();
}

function formatCost(cost) {
  if (typeof cost !== 'number' || !Number.isFinite(cost)) return '—';
  if (cost === 0) return '$0';
  const digits = cost < 0.01 ? 6 : cost < 1 ? 4 : 2;
  return `$${cost.toFixed(digits)}`;
}

function renderCompare() {
  const dataset = state.dataset;
  if (!dataset || !els.compareGrid) return;
  const byId = new Map((dataset.models || []).map((m) => [m.id, m]));
  const models = state.compareIds.map((id) => byId.get(id)).filter(Boolean);
  state.compareIds = models.map((m) => m.id);
  if (els.compareCount) els.compareCount.textContent = `已选 ${models.length} / ${MAX_COMPARE}`;
  clearElement(els.compareGrid);

  if (models.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-item';
    empty.textContent = '还没有选择模型。在下方模型表点击「+ 对比」添加，最多 4 个。';
    els.compareGrid.appendChild(empty);
    return;
  }

  const inTokens = Number.isFinite(state.costInput) && state.costInput >= 0 ? state.costInput : 0;
  const outTokens = Number.isFinite(state.costOutput) && state.costOutput >= 0 ? state.costOutput : 0;
  const costs = models.map(
    (model) => inTokens * model.pricing.inputPerM + outTokens * model.pricing.outputPerM,
  );
  const minCost = Math.min(...costs);

  const frag = document.createDocumentFragment();
  models.forEach((model, index) => {
    const card = document.createElement('article');
    card.className = costs[index] === minCost ? 'compare-card best' : 'compare-card';

    const head = document.createElement('div');
    head.className = 'compare-head';
    const heading = document.createElement('div');
    const link = document.createElement('a');
    link.className = 'compare-name';
    link.href = model.url;
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = model.name;
    const sub = document.createElement('div');
    sub.className = 'compare-sub';
    sub.textContent = `${model.provider} · ${model.id}`;
    heading.appendChild(link);
    heading.appendChild(sub);

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'compare-remove';
    remove.textContent = '移除';
    remove.addEventListener('click', () => toggleCompare(model.id));
    head.appendChild(heading);
    head.appendChild(remove);
    card.appendChild(head);

    if (costs[index] === minCost) {
      const badge = document.createElement('span');
      badge.className = 'compare-badge';
      badge.textContent = '最低成本';
      card.appendChild(badge);
    }

    const tags = [];
    if (isFreeModel(model)) tags.push('免费');
    if (model.isOpenWeights) tags.push('开源权重');
    if (model.supportsTools) tags.push('工具调用');
    if (model.supportsReasoning) tags.push('推理');

    const metrics = [
      ['输入价 / 1M', formatPrice(model.pricing.inputPerM)],
      ['输出价 / 1M', formatPrice(model.pricing.outputPerM)],
      ['混合价 / 1M', formatPrice(model.pricing.blendedPerM)],
      ['上下文', formatTokens(model.contextLength)],
      ['AI 能力指数', formatScore(model.benchmarks?.intelligenceIndex)],
      ['编程能力指数', formatScore(model.benchmarks?.codingAgentIndex)],
      ['输入模态', (model.inputModalities || []).join(' / ') || '—'],
      ['标签', tags.join(' / ') || '—'],
    ];
    const metricsEl = document.createElement('div');
    metricsEl.className = 'compare-metrics';
    for (const [label, value] of metrics) {
      const row = document.createElement('div');
      row.className = 'compare-metric';
      const labelEl = document.createElement('span');
      labelEl.className = 'label';
      labelEl.textContent = label;
      const valueEl = document.createElement('span');
      valueEl.className = 'value';
      valueEl.textContent = value;
      row.appendChild(labelEl);
      row.appendChild(valueEl);
      metricsEl.appendChild(row);
    }
    card.appendChild(metricsEl);

    const costEl = document.createElement('div');
    costEl.className = 'compare-cost';
    const costLabel = document.createElement('div');
    costLabel.className = 'label';
    costLabel.textContent = `预估成本（输入 ${inTokens}M / 输出 ${outTokens}M）`;
    const costValue = document.createElement('div');
    costValue.className = 'value';
    costValue.textContent = formatCost(costs[index]);
    costEl.appendChild(costLabel);
    costEl.appendChild(costValue);
    card.appendChild(costEl);

    frag.appendChild(card);
  });
  els.compareGrid.appendChild(frag);
}

function animateStat(el, target, reduceMotion) {
  if (!el) return;
  if (reduceMotion || target <= 0) {
    el.textContent = formatCount(target);
    return;
  }
  if (el._countRaf) cancelAnimationFrame(el._countRaf);
  const start = performance.now();
  const duration = 850;
  const step = (now) => {
    const progress = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = formatCount(Math.round(target * eased));
    if (progress < 1) {
      el._countRaf = requestAnimationFrame(step);
    } else {
      el.textContent = formatCount(target);
      el._countRaf = 0;
    }
  };
  el._countRaf = requestAnimationFrame(step);
}

function renderHeroStats() {
  const models = Array.isArray(state.dataset?.models) ? state.dataset.models : [];
  const providers = new Set(models.map((m) => m.provider));
  const free = models.filter(isFreeModel).length;
  const open = models.filter((m) => m.isOpenWeights).length;
  const reduceMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  animateStat(els.statModels, models.length, reduceMotion);
  animateStat(els.statProviders, providers.size, reduceMotion);
  animateStat(els.statFree, free, reduceMotion);
  animateStat(els.statOpen, open, reduceMotion);
}

function getFilteredModels() {
  const query = state.search.toLowerCase();
  const models = Array.isArray(state.dataset?.models) ? state.dataset.models : [];

  const list = models.filter((model) => {
    if (state.favoriteOnly && !state.favorites.has(model.id)) return false;
    if (state.openOnly && !model.isOpenWeights) return false;
    if (state.freeOnly && !isFreeModel(model)) return false;
    if (state.toolsOnly && !model.supportsTools) return false;
    if (state.reasoningOnly && !model.supportsReasoning) return false;
    if (state.inputModality !== 'all' && !(model.inputModalities || []).includes(state.inputModality)) {
      return false;
    }
    if (query) {
      const hay = `${model.name} ${model.id} ${model.provider}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  const byName = (a, b) => a.name.localeCompare(b.name);
  switch (state.sort) {
    case 'intelligence':
      list.sort(
        (a, b) =>
          (b.benchmarks?.intelligenceIndex ?? -1) - (a.benchmarks?.intelligenceIndex ?? -1) ||
          byName(a, b),
      );
      break;
    case 'coding':
      list.sort(
        (a, b) =>
          (b.benchmarks?.codingAgentIndex ?? -1) - (a.benchmarks?.codingAgentIndex ?? -1) ||
          byName(a, b),
      );
      break;
    case 'outputPrice':
      list.sort((a, b) => a.pricing.outputPerM - b.pricing.outputPerM || byName(a, b));
      break;
    case 'inputPrice':
      list.sort((a, b) => a.pricing.inputPerM - b.pricing.inputPerM || byName(a, b));
      break;
    case 'context':
      list.sort((a, b) => b.contextLength - a.contextLength || byName(a, b));
      break;
    case 'newest':
      list.sort((a, b) => (b.created || '').localeCompare(a.created || '') || byName(a, b));
      break;
    case 'name':
      list.sort(byName);
      break;
    case 'usage':
    default:
      list.sort(
        (a, b) =>
          (b.usage?.tokens ?? -1) - (a.usage?.tokens ?? -1) || byName(a, b),
      );
      break;
  }

  return list;
}

function renderModels() {
  const list = getFilteredModels();
  els.resultCount.textContent = `共 ${list.length} 个模型`;
  clearElement(els.modelsTableBody);

  if (list.length === 0) {
    const tr = document.createElement('tr');
    tr.className = 'empty-row';
    const td = document.createElement('td');
    td.colSpan = 7;
    td.textContent =
      state.favoriteOnly && state.favorites.size === 0
        ? '还没有收藏模型，点击模型行里的 ☆ 收藏。'
        : '没有匹配的模型，请调整搜索或筛选条件。';
    tr.appendChild(td);
    els.modelsTableBody.appendChild(tr);
    return;
  }

  const frag = document.createDocumentFragment();
  for (const model of list) {
    const tr = document.createElement('tr');

    const modelTd = document.createElement('td');
    modelTd.setAttribute('data-label', '模型');
    const modelCell = document.createElement('div');
    const link = document.createElement('a');
    link.className = 'model-name';
    link.href = model.url;
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = model.name;
    const idEl = document.createElement('div');
    idEl.className = 'model-id';
    idEl.textContent = model.id;
    modelCell.appendChild(link);
    modelCell.appendChild(idEl);

    const actions = document.createElement('div');
    actions.className = 'row-actions';

    const favBtn = document.createElement('button');
    favBtn.type = 'button';
    const isFav = state.favorites.has(model.id);
    favBtn.className = isFav ? 'row-btn active' : 'row-btn';
    favBtn.textContent = isFav ? '★ 已收藏' : '☆ 收藏';
    favBtn.setAttribute('aria-pressed', String(isFav));
    favBtn.setAttribute('aria-label', isFav ? `取消收藏 ${model.name}` : `收藏 ${model.name}`);
    favBtn.addEventListener('click', () => toggleFavorite(model.id));

    const cmpBtn = document.createElement('button');
    cmpBtn.type = 'button';
    const inCompare = state.compareIds.includes(model.id);
    const compareFull = state.compareIds.length >= MAX_COMPARE;
    cmpBtn.className = inCompare ? 'row-btn active' : 'row-btn';
    cmpBtn.textContent = inCompare ? '✓ 已选对比' : '+ 对比';
    cmpBtn.disabled = !inCompare && compareFull;
    cmpBtn.title = cmpBtn.disabled ? '最多对比 4 个模型' : inCompare ? '移出对比' : '加入对比';
    cmpBtn.addEventListener('click', () => toggleCompare(model.id));

    actions.appendChild(favBtn);
    actions.appendChild(cmpBtn);
    modelCell.appendChild(actions);
    modelTd.appendChild(modelCell);
    tr.appendChild(modelTd);

    const providerTd = document.createElement('td');
    providerTd.setAttribute('data-label', '提供商');
    providerTd.textContent = model.provider;
    tr.appendChild(providerTd);

    const inputTd = document.createElement('td');
    inputTd.setAttribute('data-label', '输入价 / 1M');
    inputTd.className = 'price';
    inputTd.textContent = formatPrice(model.pricing.inputPerM);
    tr.appendChild(inputTd);

    const outputTd = document.createElement('td');
    outputTd.setAttribute('data-label', '输出价 / 1M');
    outputTd.className = 'price';
    outputTd.textContent = formatPrice(model.pricing.outputPerM);
    tr.appendChild(outputTd);

    const contextTd = document.createElement('td');
    contextTd.setAttribute('data-label', '上下文');
    contextTd.textContent = formatTokens(model.contextLength);
    tr.appendChild(contextTd);

    const capabilityTd = document.createElement('td');
    capabilityTd.setAttribute('data-label', '能力 AI / 编程');
    capabilityTd.className = 'capability';
    capabilityTd.title = 'Artificial Analysis Intelligence Index / Coding Agent Index';
    capabilityTd.textContent =
      `${formatScore(model.benchmarks?.intelligenceIndex)} / ${formatScore(model.benchmarks?.codingAgentIndex)}`;
    tr.appendChild(capabilityTd);

    const tagsTd = document.createElement('td');
    tagsTd.setAttribute('data-label', '模态 / 标签');
    const cellTags = document.createElement('div');
    cellTags.className = 'cell-tags';
    const modalities = document.createElement('span');
    modalities.className = 'cell-modalities';
    modalities.textContent = (model.inputModalities || []).join(' / ') || '—';
    cellTags.appendChild(modalities);

    const tags = [];
    if (isFreeModel(model)) tags.push(['免费', 'free']);
    if (model.isOpenWeights) tags.push(['开源', 'open']);
    if (model.supportsTools) tags.push(['工具', 'tools']);
    if (model.supportsReasoning) tags.push(['推理', 'reasoning']);
    for (const [label, cls] of tags) {
      const tag = document.createElement('span');
      tag.className = `tag ${cls}`;
      tag.textContent = label;
      cellTags.appendChild(tag);
    }
    tagsTd.appendChild(cellTags);
    tr.appendChild(tagsTd);

    frag.appendChild(tr);
  }
  els.modelsTableBody.appendChild(frag);
}

function initStarfield() {
  const canvas = document.getElementById('starfield');
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext('2d');
  const hero = canvas.parentElement;
  const reduceMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let width = 1;
  let height = 1;
  let stars = [];
  let shootingStars = [];
  let raf = 0;
  let lastTs = 0;
  let nextShootingAt = 0;

  function makeStar() {
    const palette = ['180, 220, 255', '104, 211, 255', '160, 170, 255', '255, 180, 230'];
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.3 + Math.random() * 1.2,
      a: 0.18 + Math.random() * 0.65,
      vx: (Math.random() - 0.5) * 0.08,
      vy: -0.02 - Math.random() * 0.1,
      phase: Math.random() * Math.PI * 2,
      twinkle: 0.0006 + Math.random() * 0.0014,
      color: palette[Math.floor(Math.random() * palette.length)],
    };
  }

  function resize() {
    const rect = hero.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.min(150, Math.max(45, Math.round((width * height) / 8500)));
    stars = Array.from({ length: count }, makeStar);
    shootingStars = [];
    if (reduceMotion) draw(0);
  }

  function spawnShootingStar() {
    const angle = Math.PI * (0.14 + Math.random() * 0.12);
    const speed = 220 + Math.random() * 180;
    shootingStars.push({
      x: width * (0.08 + Math.random() * 0.68),
      y: height * (0.04 + Math.random() * 0.32),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0,
      maxLife: 0.75 + Math.random() * 0.45,
    });
  }

  function draw(ts, dt = 0) {
    ctx.clearRect(0, 0, width, height);
    for (const star of stars) {
      if (!reduceMotion) {
        star.x += star.vx;
        star.y += star.vy;
        if (star.y < -4) star.y = height + 4;
        if (star.x < -4) star.x = width + 4;
        if (star.x > width + 4) star.x = -4;
      }
      const shimmer = 0.65 + 0.35 * Math.sin(ts * star.twinkle + star.phase);
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${star.color}, ${star.a * shimmer})`;
      ctx.fill();
    }

    for (const shooting of shootingStars) {
      shooting.life += dt;
      shooting.x += shooting.vx * dt;
      shooting.y += shooting.vy * dt;
      const progress = shooting.life / shooting.maxLife;
      if (progress >= 1) continue;
      const alpha = Math.sin(Math.PI * progress) * 0.9;
      const tailX = shooting.x - shooting.vx * 0.17;
      const tailY = shooting.y - shooting.vy * 0.17;
      const grad = ctx.createLinearGradient(shooting.x, shooting.y, tailX, tailY);
      grad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
      grad.addColorStop(0.4, `rgba(104, 211, 255, ${alpha * 0.75})`);
      grad.addColorStop(1, 'rgba(104, 211, 255, 0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(shooting.x, shooting.y);
      ctx.lineTo(tailX, tailY);
      ctx.stroke();
    }
    shootingStars = shootingStars.filter((s) => s.life < s.maxLife);
  }

  function frame(ts) {
    const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0;
    lastTs = ts;
    if (!nextShootingAt) nextShootingAt = ts + 1200 + Math.random() * 2200;
    if (ts > nextShootingAt) {
      spawnShootingStar();
      nextShootingAt = ts + 2800 + Math.random() * 4200;
    }
    draw(ts, dt);
    raf = requestAnimationFrame(frame);
  }

  resize();
  if (typeof ResizeObserver === 'function') {
    new ResizeObserver(resize).observe(hero);
  } else {
    window.addEventListener('resize', resize);
  }
  if (!reduceMotion) {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(frame);
  }
}
