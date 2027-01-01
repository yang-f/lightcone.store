const RANKING_BOARDS = [
  { key: 'usage', labelKey: 'board.usage.label', noteKey: 'board.usage.note' },
  { key: 'intelligence', labelKey: 'board.intelligence.label', noteKey: 'board.intelligence.note' },
  { key: 'coding', labelKey: 'board.coding.label', noteKey: 'board.coding.note' },
  { key: 'lowPrice', labelKey: 'board.lowPrice.label', noteKey: 'board.lowPrice.note' },
  { key: 'free', labelKey: 'board.free.label', noteKey: 'board.free.note' },
  { key: 'longContext', labelKey: 'board.longContext.label', noteKey: 'board.longContext.note' },
  { key: 'newest', labelKey: 'board.newest.label', noteKey: 'board.newest.note' },
];
const T = (key, vars) => (window.LightConeI18n ? window.LightConeI18n.t(key, vars) : key);
const cat = (category) =>
  window.LightConeI18n ? window.LightConeI18n.categoryLabel(category) : category;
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
  compareIds: window.LightConeCompare ? window.LightConeCompare.getIds() : [],
  costInput: 1,
  costOutput: 0.2,
  sort: 'usage',
  rankingKey: 'usage',
  modelPageUrls: new Map(),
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
  initNavTabs();
  initRevealObserver();
  loadData();
}

function resolveInitialTheme() {
  try {
    return localStorage.getItem('lightcone.theme') === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function applyTheme(theme) {
  const isDark = theme === 'dark';
  if (isDark) {
    document.documentElement.setAttribute('data-theme', 'dark');
  } else {
    document.documentElement.removeAttribute('data-theme');
  }
  if (els.themeToggle) {
    els.themeToggle.textContent = isDark ? '☀' : '☾';
    const label = T(isDark ? 'theme.toLight' : 'theme.toDark');
    els.themeToggle.setAttribute('aria-label', label);
    els.themeToggle.title = label;
  }
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) themeMeta.setAttribute('content', isDark ? '#0a0a0a' : '#ffffff');
  const schemeMeta = document.querySelector('meta[name="color-scheme"]');
  if (schemeMeta) schemeMeta.setAttribute('content', isDark ? 'dark' : 'light');
}

function initNavTabs() {
  const links = [...document.querySelectorAll('.site-nav a[href^="#"]')];
  if (links.length === 0) return;
  const activate = (hash) => {
    for (const link of links) {
      const active = link.getAttribute('href') === hash;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  };
  for (const link of links) {
    link.addEventListener('click', () => activate(link.getAttribute('href')));
  }
  if (window.location.hash) activate(window.location.hash);
  window.addEventListener('hashchange', () => activate(window.location.hash));
}

function applyUrlState() {
  const params = new URLSearchParams(window.location.search);
  const hasModels = !!(els.modelSearch || els.modelsTableBody);
  const hasCompare = !!(els.compareGrid || els.compareCount);
  const hasRankings = !!(els.rankingTabs || els.rankingList);

  const q = params.get('q') ?? params.get('search');
  if (hasModels && q) {
    state.search = q.trim();
    if (els.modelSearch) els.modelSearch.value = state.search;
  }
  const modality = params.get('modality');
  if (hasModels && VALID_MODALITIES.includes(modality)) {
    state.inputModality = modality;
    if (els.modalitySelect) els.modalitySelect.value = modality;
  }
  const sort = params.get('sort');
  if (hasModels && VALID_SORTS.includes(sort)) {
    state.sort = sort;
    if (els.sortSelect) els.sortSelect.value = sort;
  }
  const bool = (key) => params.get(key) === '1' || params.get(key) === 'true';
  if (hasModels && bool('open')) {
    state.openOnly = true;
    if (els.openOnly) els.openOnly.checked = true;
  }
  if (hasModels && bool('free')) {
    state.freeOnly = true;
    if (els.freeOnly) els.freeOnly.checked = true;
  }
  if (hasModels && bool('tools')) {
    state.toolsOnly = true;
    if (els.toolsOnly) els.toolsOnly.checked = true;
  }
  if (hasModels && bool('reasoning')) {
    state.reasoningOnly = true;
    if (els.reasoningOnly) els.reasoningOnly.checked = true;
  }
  if (hasModels && bool('fav')) {
    state.favoriteOnly = true;
    if (els.favOnly) els.favOnly.checked = true;
  }
  const compare = params.get('compare');
  if (hasCompare && compare) {
    state.compareIds = compare
      .split(',')
      .map((id) => id.trim())
      .filter(Boolean)
      .slice(0, MAX_COMPARE);
  }
  const ranking = params.get('ranking');
  if (hasRankings && RANKING_BOARDS.some((b) => b.key === ranking)) state.rankingKey = ranking;
  const tin = Number(params.get('tin'));
  if (hasCompare && params.has('tin') && Number.isFinite(tin) && tin >= 0) {
    state.costInput = tin;
    if (els.costInputTokens) els.costInputTokens.value = String(tin);
  }
  const tout = Number(params.get('tout'));
  if (hasCompare && params.has('tout') && Number.isFinite(tout) && tout >= 0) {
    state.costOutput = tout;
    if (els.costOutputTokens) els.costOutputTokens.value = String(tout);
  }
}
function syncUrl() {
  const params = new URLSearchParams();
  const hasModels = !!(els.modelSearch || els.modelsTableBody);
  const hasCompare = !!(els.compareGrid || els.compareCount);
  const hasRankings = !!(els.rankingTabs || els.rankingList);
  if (hasModels) {
    if (state.search) params.set('q', state.search);
    if (state.inputModality !== 'all') params.set('modality', state.inputModality);
    if (state.sort !== 'usage') params.set('sort', state.sort);
    if (state.openOnly) params.set('open', '1');
    if (state.freeOnly) params.set('free', '1');
    if (state.toolsOnly) params.set('tools', '1');
    if (state.reasoningOnly) params.set('reasoning', '1');
    if (state.favoriteOnly) params.set('fav', '1');
  }
  if (hasCompare) {
    if (state.compareIds.length) params.set('compare', state.compareIds.join(','));
    if (state.costInput !== 1) params.set('tin', String(state.costInput));
    if (state.costOutput !== 0.2) params.set('tout', String(state.costOutput));
  }
  if (hasRankings && state.rankingKey !== 'usage') params.set('ranking', state.rankingKey);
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
  const on = (el, event, handler) => {
    if (el) el.addEventListener(event, handler);
  };
  document.addEventListener('lightcone:langchange', () => {
    const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    applyTheme(current);
    if (state.dataset) renderAll();
  });
  on(els.themeToggle, 'click', () => {
    const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    state.theme = next;
    try {
      localStorage.setItem('lightcone.theme', next);
    } catch {
      // Ignore storage failures.
    }
    applyTheme(next);
  });

  on(els.modelSearch, 'input', () => {
    state.search = els.modelSearch.value.trim();
    syncUrl();
    renderModels();
  });
  on(els.modalitySelect, 'change', () => {
    state.inputModality = els.modalitySelect.value;
    syncUrl();
    renderModels();
  });
  on(els.sortSelect, 'change', () => {
    state.sort = els.sortSelect.value;
    syncUrl();
    renderModels();
  });
  on(els.openOnly, 'change', () => {
    state.openOnly = els.openOnly.checked;
    syncUrl();
    renderModels();
  });
  on(els.freeOnly, 'change', () => {
    state.freeOnly = els.freeOnly.checked;
    syncUrl();
    renderModels();
  });
  on(els.toolsOnly, 'change', () => {
    state.toolsOnly = els.toolsOnly.checked;
    syncUrl();
    renderModels();
  });
  on(els.reasoningOnly, 'change', () => {
    state.reasoningOnly = els.reasoningOnly.checked;
    syncUrl();
    renderModels();
  });
  on(els.favOnly, 'change', () => {
    state.favoriteOnly = els.favOnly.checked;
    syncUrl();
    renderModels();
  });
  on(els.costInputTokens, 'input', () => {
    state.costInput = parseTokenInput(els.costInputTokens.value);
    syncUrl();
    renderCompare();
  });
  on(els.costOutputTokens, 'input', () => {
    state.costOutput = parseTokenInput(els.costOutputTokens.value);
    syncUrl();
    renderCompare();
  });
  on(els.retryBtn, 'click', () => loadData());
}
function parseTokenInput(value) {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function clearElement(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
}


async function loadData() {
  showError(false);
  try {
    const res = await fetch('assets/models.json', { cache: 'no-store' });
    if (!res.ok) throw new Error(`Failed to load data: HTTP ${res.status}`);
    const json = await res.json();
    state.dataset = json;
    const pageUrls = new Map();
    try {
      const pageRes = await fetch('assets/model-pages.json', { cache: 'no-store' });
      if (pageRes.ok) {
        const manifest = await pageRes.json();
        for (const page of manifest.pages || []) {
          if (page && page.id && page.url) pageUrls.set(page.id, page.url);
        }
      }
    } catch {
      // Model detail pages are optional; keep external OpenRouter links.
    }
    state.modelPageUrls = pageUrls;
    const knownIds = new Set((json.models || []).map((m) => m.id));
    state.compareIds = state.compareIds.filter((id) => knownIds.has(id)).slice(0, MAX_COMPARE);
    if (window.LightConeCompare) window.LightConeCompare.setIds(state.compareIds);
    syncUrl();
    renderAll();
  } catch (err) {
    console.error(err);
    state.dataset = null;
    showError(true);
  }
}

function showError(show) {
  if (els.loadError) els.loadError.hidden = !show;
  if (els.content) els.content.hidden = show;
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
    .map((s) =>
      T('sources.staleDetail', {
        name: s.name,
        time: s.fetchedAt ? formatDateTime(s.fetchedAt) : T('sources.never'),
      }),
    )
    .join('; ');
  el.textContent = T('sources.staleSummary', { detail });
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
  if (!els.rankingTabs || !els.rankingList) return;
  clearElement(els.rankingTabs);
  for (const board of RANKING_BOARDS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip';
    btn.textContent = T(board.labelKey);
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
        ? T('ranking.metric.usage', {
            tokens: formatTokens(model.usage.tokens),
            requests: formatCount(model.usage.requests),
          })
        : T('ranking.metric.noUsage');
    case 'lowPrice':
      return T('ranking.metric.lowPrice', {
        blended: formatPrice(model.pricing.blendedPerM),
        input: formatPrice(model.pricing.inputPerM),
        output: formatPrice(model.pricing.outputPerM),
      });
    case 'free':
      return model.usage
        ? T('ranking.metric.free', { tokens: formatTokens(model.usage.tokens) })
        : T('ranking.metric.freeNoUsage');
    case 'longContext':
      return T('ranking.metric.longContext', { context: formatTokens(model.contextLength) });
    case 'newest':
      return T('ranking.metric.newest', { date: model.created || '—' });
    case 'intelligence':
      return T('ranking.metric.intelligence', {
        score: formatScore(model.benchmarks?.intelligenceIndex),
      });
    case 'coding':
      return T('ranking.metric.coding', {
        score: formatScore(model.benchmarks?.codingAgentIndex),
      });
    default:
      return '';
  }
}

function formatScore(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function modelLinkAttrs(model) {
  const pageUrl = state.modelPageUrls.get(model.id);
  if (pageUrl) return { href: pageUrl.replace(/^\//, ''), external: false };
  return { href: model.url, external: true };
}

function renderRankings() {
  if (!els.rankingList) return;
  const dataset = state.dataset;
  const models = new Map((dataset.models || []).map((m) => [m.id, m]));
  const ids = (dataset.rankings && dataset.rankings[state.rankingKey]) || [];
  const board = RANKING_BOARDS.find((b) => b.key === state.rankingKey);
  if (els.rankingNote) els.rankingNote.textContent = board ? T(board.noteKey) : '';
  clearElement(els.rankingList);

  if (ids.length === 0) {
    const li = document.createElement('li');
    li.className = 'empty-item';
    li.textContent = T('ranking.empty');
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
    const linkAttrs = modelLinkAttrs(model);
    link.href = linkAttrs.href;
    if (linkAttrs.external) {
      link.target = '_blank';
      link.rel = 'noopener';
    }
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
  if (!els.openSourceList) return;
  const dataset = state.dataset;
  const items = new Map((dataset.openSourceTrending || []).map((item) => [item.id, item]));
  const ids = (dataset.rankings && dataset.rankings.openSourceTrending) || [];
  clearElement(els.openSourceList);

  if (ids.length === 0) {
    const li = document.createElement('li');
    li.className = 'empty-item';
    li.textContent = T('oss.empty');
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
    meta.textContent = T('oss.meta', {
      author: item.author,
      likes: formatCount(item.likes),
      downloads: formatCount(item.downloads),
      pipeline,
      date: formatDateTime(item.lastModified),
    });
    main.appendChild(link);
    main.appendChild(meta);

    li.appendChild(rank);
    li.appendChild(main);
    frag.appendChild(li);
  });
  els.openSourceList.appendChild(frag);
}

function renderSources() {
  if (!els.updatedAt || !els.sourceList) return;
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
    time.textContent = source.fetchedAt
      ? T('sources.updated', { time: formatDateTime(source.fetchedAt) })
      : T('sources.noHistory');
    li.appendChild(time);

    if (source.status === 'stale') {
      const stale = document.createElement('span');
      stale.className = 'source-stale';
      stale.textContent = T('sources.stale');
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
  if (window.LightConeCompare) window.LightConeCompare.setIds(state.compareIds);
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
  if (els.compareCount)
    els.compareCount.textContent = T('compare.selected', { n: models.length, max: MAX_COMPARE });
  clearElement(els.compareGrid);

  if (models.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-item';
    empty.textContent = T('compare.empty');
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
    const linkAttrs = modelLinkAttrs(model);
    link.href = linkAttrs.href;
    if (linkAttrs.external) {
      link.target = '_blank';
      link.rel = 'noopener';
    }
    link.textContent = model.name;
    const sub = document.createElement('div');
    sub.className = 'compare-sub';
    sub.textContent = `${model.provider} · ${model.id}`;
    heading.appendChild(link);
    heading.appendChild(sub);

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'compare-remove';
    remove.textContent = T('compare.remove');
    remove.addEventListener('click', () => toggleCompare(model.id));
    head.appendChild(heading);
    head.appendChild(remove);
    card.appendChild(head);

    if (costs[index] === minCost) {
      const badge = document.createElement('span');
      badge.className = 'compare-badge';
      badge.textContent = T('compare.best');
      card.appendChild(badge);
    }

    const tags = [];
    if (isFreeModel(model)) tags.push(T('tag.free'));
    if (model.isOpenWeights) tags.push(T('tag.openWeights'));
    if (model.supportsTools) tags.push(T('tag.toolCalls'));
    if (model.supportsReasoning) tags.push(T('tag.reasoning'));

    const metrics = [
      [T('compare.metric.inputPrice'), formatPrice(model.pricing.inputPerM)],
      [T('compare.metric.outputPrice'), formatPrice(model.pricing.outputPerM)],
      [T('compare.metric.blendedPrice'), formatPrice(model.pricing.blendedPerM)],
      [T('compare.metric.context'), formatTokens(model.contextLength)],
      [T('compare.metric.intelligence'), formatScore(model.benchmarks?.intelligenceIndex)],
      [T('compare.metric.coding'), formatScore(model.benchmarks?.codingAgentIndex)],
      [T('compare.metric.modalities'), (model.inputModalities || []).join(' / ') || '—'],
      [T('compare.metric.tags'), tags.join(' / ') || '—'],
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
    costLabel.textContent = T('compare.costLabel', { in: inTokens, out: outTokens });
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
  if (!els.statModels && !els.statProviders && !els.statFree && !els.statOpen) return;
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
  if (!els.modelsTableBody || !els.resultCount) return;
  const list = getFilteredModels();
  els.resultCount.textContent = T('results.count', { n: list.length });
  clearElement(els.modelsTableBody);

  if (list.length === 0) {
    const tr = document.createElement('tr');
    tr.className = 'empty-row';
    const td = document.createElement('td');
    td.colSpan = 7;
    td.textContent =
      state.favoriteOnly && state.favorites.size === 0
        ? T('empty.noFavorites')
        : T('empty.noMatches');
    tr.appendChild(td);
    els.modelsTableBody.appendChild(tr);
    return;
  }

  const frag = document.createDocumentFragment();
  for (const model of list) {
    const tr = document.createElement('tr');

    const modelTd = document.createElement('td');
    modelTd.setAttribute('data-label', T('table.model'));
    const modelCell = document.createElement('div');
    const link = document.createElement('a');
    link.className = 'model-name';
    const linkAttrs = modelLinkAttrs(model);
    link.href = linkAttrs.href;
    if (linkAttrs.external) {
      link.target = '_blank';
      link.rel = 'noopener';
    }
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
    favBtn.textContent = isFav ? T('action.favorited') : T('action.favorite');
    favBtn.setAttribute('aria-pressed', String(isFav));
    favBtn.setAttribute('aria-label', isFav
      ? T('action.unfavoriteLabel', { name: model.name })
      : T('action.favoriteLabel', { name: model.name }));
    favBtn.addEventListener('click', () => toggleFavorite(model.id));

    const cmpBtn = document.createElement('button');
    cmpBtn.type = 'button';
    const inCompare = state.compareIds.includes(model.id);
    const compareFull = state.compareIds.length >= MAX_COMPARE;
    cmpBtn.className = inCompare ? 'row-btn active' : 'row-btn';
    cmpBtn.textContent = inCompare ? T('action.compared') : T('action.compare');
    cmpBtn.disabled = !inCompare && compareFull;
    cmpBtn.title = cmpBtn.disabled
      ? T('action.maxCompareTitle')
      : inCompare
        ? T('action.removeCompareTitle')
        : T('action.addCompareTitle');
    cmpBtn.addEventListener('click', () => toggleCompare(model.id));

    actions.appendChild(favBtn);
    actions.appendChild(cmpBtn);
    modelCell.appendChild(actions);
    modelTd.appendChild(modelCell);
    tr.appendChild(modelTd);

    const providerTd = document.createElement('td');
    providerTd.setAttribute('data-label', T('table.provider'));
    providerTd.textContent = model.provider;
    tr.appendChild(providerTd);

    const inputTd = document.createElement('td');
    inputTd.setAttribute('data-label', T('table.inputPrice'));
    inputTd.className = 'price';
    inputTd.textContent = formatPrice(model.pricing.inputPerM);
    tr.appendChild(inputTd);

    const outputTd = document.createElement('td');
    outputTd.setAttribute('data-label', T('table.outputPrice'));
    outputTd.className = 'price';
    outputTd.textContent = formatPrice(model.pricing.outputPerM);
    tr.appendChild(outputTd);

    const contextTd = document.createElement('td');
    contextTd.setAttribute('data-label', T('table.context'));
    contextTd.textContent = formatTokens(model.contextLength);
    tr.appendChild(contextTd);

    const capabilityTd = document.createElement('td');
    capabilityTd.setAttribute('data-label', T('table.capability'));
    capabilityTd.className = 'capability';
    capabilityTd.title = 'Artificial Analysis Intelligence Index / Coding Agent Index';
    capabilityTd.textContent =
      `${formatScore(model.benchmarks?.intelligenceIndex)} / ${formatScore(model.benchmarks?.codingAgentIndex)}`;
    tr.appendChild(capabilityTd);

    const tagsTd = document.createElement('td');
    tagsTd.setAttribute('data-label', T('table.tags'));
    const cellTags = document.createElement('div');
    cellTags.className = 'cell-tags';
    const modalities = document.createElement('span');
    modalities.className = 'cell-modalities';
    modalities.textContent = (model.inputModalities || []).join(' / ') || '—';
    cellTags.appendChild(modalities);

    const tags = [];
    if (isFreeModel(model)) tags.push([T('tag.free'), 'free']);
    if (model.isOpenWeights) tags.push([T('tag.open'), 'open']);
    if (model.supportsTools) tags.push([T('tag.tools'), 'tools']);
    if (model.supportsReasoning) tags.push([T('tag.reasoning'), 'reasoning']);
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

