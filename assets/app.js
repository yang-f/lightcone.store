const RANKING_BOARDS = [
  { key: 'usage', label: '用量榜' },
  { key: 'lowPrice', label: '低价榜' },
  { key: 'free', label: '免费榜' },
  { key: 'longContext', label: '长上下文榜' },
  { key: 'newest', label: '新模型榜' },
];

const state = {
  dataset: null,
  search: '',
  inputModality: 'all',
  openOnly: false,
  freeOnly: false,
  toolsOnly: false,
  reasoningOnly: false,
  sort: 'usage',
  rankingKey: 'usage',
  theme: resolveInitialTheme(),
};

function resolveInitialTheme() {
  const saved = localStorage.getItem('theme');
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
  rankingStatus: document.getElementById('rankingStatus'),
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
  attachEvents();
  initRevealObserver();
  initStarfield();
  loadData();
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
    { threshold: 0.05, rootMargin: '0px 0px -30px 0px' },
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
    localStorage.setItem('theme', next);
    applyTheme(next);
  });

  els.modelSearch.addEventListener('input', () => {
    state.search = els.modelSearch.value.trim();
    renderModels();
  });
  els.modalitySelect.addEventListener('change', () => {
    state.inputModality = els.modalitySelect.value;
    renderModels();
  });
  els.sortSelect.addEventListener('change', () => {
    state.sort = els.sortSelect.value;
    renderModels();
  });
  els.openOnly.addEventListener('change', () => {
    state.openOnly = els.openOnly.checked;
    renderModels();
  });
  els.freeOnly.addEventListener('change', () => {
    state.freeOnly = els.freeOnly.checked;
    renderModels();
  });
  els.toolsOnly.addEventListener('change', () => {
    state.toolsOnly = els.toolsOnly.checked;
    renderModels();
  });
  els.reasoningOnly.addEventListener('change', () => {
    state.reasoningOnly = els.reasoningOnly.checked;
    renderModels();
  });
  els.retryBtn.addEventListener('click', () => loadData());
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
  renderOpenSource();
  renderModels();
}

function renderRankingTabs() {
  els.rankingTabs.replaceChildren();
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
    default:
      return '';
  }
}

function renderRankings() {
  const dataset = state.dataset;
  const models = new Map((dataset.models || []).map((m) => [m.id, m]));
  const ids = (dataset.rankings && dataset.rankings[state.rankingKey]) || [];
  els.rankingList.replaceChildren();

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
  els.openSourceList.replaceChildren();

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
  els.sourceList.replaceChildren();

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
  els.modelsTableBody.replaceChildren();

  if (list.length === 0) {
    const tr = document.createElement('tr');
    tr.className = 'empty-row';
    const td = document.createElement('td');
    td.colSpan = 6;
    td.textContent = '没有匹配的模型，请调整搜索或筛选条件。';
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
