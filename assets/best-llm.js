(function () {
  const USE_CASES = ['popular', 'coding', 'reasoning', 'longContext', 'free', 'openSource', 'vision', 'cheap'];
  const REASON_KEYS = {
    popular: 'best.reason.all',
    coding: 'best.reason.coding',
    reasoning: 'best.reason.reasoning',
    longContext: 'best.reason.longContext',
    free: 'best.reason.free',
    openSource: 'best.reason.openSource',
    vision: 'best.reason.vision',
    cheap: 'best.reason.cheap',
  };
  const state = {
    use: 'popular',
    dataset: null,
    slugs: new Map(),
  };
  const els = {
    content: document.getElementById('content'),
    loadError: document.getElementById('loadError'),
    retryBtn: document.getElementById('retryBtn'),
    tabs: document.getElementById('bestTabs'),
    count: document.getElementById('bestCount'),
    reason: document.getElementById('bestReason'),
    grid: document.getElementById('bestGrid'),
    tableBody: document.getElementById('bestTableBody'),
  };
  const T = (key, vars) => (window.LightConeI18n ? window.LightConeI18n.t(key, vars) : key);

  const esc = (value) =>
    String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const fmtPrice = (value) => {
    if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
    return `$${Number(value.toFixed(6)).toString()}`;
  };
  const fmtTokens = (value) => {
    if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
    if (value >= 1e12) return `${(value / 1e12).toFixed(2)}T`;
    if (value >= 1e9) return `${(value / 1e9).toFixed(2)}B`;
    if (value >= 1e6) return `${(value / 1e6).toFixed(2)}M`;
    if (value >= 1e3) return `${(value / 1e3).toFixed(1)}K`;
    return String(value);
  };
  const fmtCount = (value) => {
    if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
    if (value >= 1e9) return `${(value / 1e9).toFixed(2)}B`;
    if (value >= 1e6) return `${(value / 1e6).toFixed(2)}M`;
    if (value >= 1e3) return `${(value / 1e3).toFixed(1)}K`;
    return String(value);
  };
  const fmtScore = (value) => {
    if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
    return Number.isInteger(value) ? String(value) : value.toFixed(1);
  };
  const isFree = (model) => model.pricing.inputPerM === 0 && model.pricing.outputPerM === 0;
  const isCanonical = (model) => {
    if (!model || typeof model.id !== 'string') return false;
    if (model.id.startsWith('~')) return false;
    if (/:(batch|tee)$/.test(model.id)) return false;
    return true;
  };
  const usageValue = (model) => model.usage?.tokens ?? -1;
  const intelligenceValue = (model) =>
    typeof model.benchmarks?.intelligenceIndex === 'number' ? model.benchmarks.intelligenceIndex : -1;
  const codingValue = (model) =>
    typeof model.benchmarks?.codingAgentIndex === 'number' ? model.benchmarks.codingAgentIndex : -1;

  function sortModels(use) {
    const models = Array.isArray(state.dataset?.models) ? state.dataset.models.filter(isCanonical) : [];
    const byName = (a, b) => a.name.localeCompare(b.name);
    const list = [...models];
    switch (use) {
      case 'coding':
        return list.sort(
          (a, b) =>
            codingValue(b) - codingValue(a) ||
            intelligenceValue(b) - intelligenceValue(a) ||
            usageValue(b) - usageValue(a) ||
            byName(a, b),
        );
      case 'reasoning':
        return list.sort(
          (a, b) =>
            intelligenceValue(b) - intelligenceValue(a) ||
            codingValue(b) - codingValue(a) ||
            usageValue(b) - usageValue(a) ||
            byName(a, b),
        );
      case 'longContext':
        return list.sort(
          (a, b) =>
            (b.contextLength ?? 0) - (a.contextLength ?? 0) ||
            intelligenceValue(b) - intelligenceValue(a) ||
            usageValue(b) - usageValue(a) ||
            byName(a, b),
        );
      case 'free':
        return list
          .filter(isFree)
          .sort(
            (a, b) =>
              usageValue(b) - usageValue(a) ||
              (b.contextLength ?? 0) - (a.contextLength ?? 0) ||
              byName(a, b),
          );
      case 'openSource':
        return list
          .filter((model) => model.isOpenWeights)
          .sort(
            (a, b) =>
              intelligenceValue(b) - intelligenceValue(a) ||
              codingValue(b) - codingValue(a) ||
              usageValue(b) - usageValue(a) ||
              byName(a, b),
          );
      case 'vision':
        return list
          .filter((model) => (model.inputModalities || []).includes('image'))
          .sort(
            (a, b) =>
              intelligenceValue(b) - intelligenceValue(a) ||
              codingValue(b) - codingValue(a) ||
              usageValue(b) - usageValue(a) ||
              byName(a, b),
          );
      case 'cheap':
        return list
          .filter((model) => !isFree(model))
          .sort(
            (a, b) =>
              (a.pricing.blendedPerM ?? Infinity) - (b.pricing.blendedPerM ?? Infinity) ||
              intelligenceValue(b) - intelligenceValue(a) ||
              usageValue(b) - usageValue(a) ||
              byName(a, b),
          );
      default:
        return list.sort(
          (a, b) => usageValue(b) - usageValue(a) || byName(a, b),
        );
    }
  }

  function modelHref(model) {
    const slug = state.slugs.get(model.id);
    if (slug) return { href: `models/${slug}.html`, external: false };
    return { href: model.url, external: true };
  }

  function tagsHtml(model) {
    const tags = [];
    if (isFree(model)) tags.push(T('tag.free'));
    if (model.isOpenWeights) tags.push(T('tag.openWeights'));
    if (model.supportsTools) tags.push(T('tag.toolCalls'));
    if (model.supportsReasoning) tags.push(T('tag.reasoning'));
    return tags
      .map((label) => `<span class="tag">${esc(label)}</span>`)
      .join(' ');
  }

  function renderCards(list) {
    const top = list.slice(0, 3);
    if (!els.grid) return;
    if (top.length === 0) {
      els.grid.innerHTML = `<div class="empty-item">${esc(T('best.results.empty'))}</div>`;
      return;
    }
    const badges = ['best.badge.top1', 'best.badge.top2', 'best.badge.top3'];
    els.grid.innerHTML = top
      .map((model, index) => {
        const link = modelHref(model);
        const target = link.external ? ' target="_blank" rel="noopener"' : '';
        const metrics = [
          [T('best.metric.context'), `${fmtTokens(model.contextLength)} tokens`],
          [T('best.metric.price'), `${fmtPrice(model.pricing.inputPerM)} / ${fmtPrice(model.pricing.outputPerM)}`],
          [T('best.metric.coding'), fmtScore(model.benchmarks?.codingAgentIndex)],
          [T('best.metric.intelligence'), fmtScore(model.benchmarks?.intelligenceIndex)],
        ];
        return `<article class="recommend-card${index === 0 ? ' top' : ''}">
            <div class="recommend-rank"><span>${esc(T(badges[index]))}</span><span>#${index + 1}</span></div>
            <a class="recommend-name" href="${esc(link.href)}"${target}>${esc(model.name)}</a>
            <div class="recommend-meta">${esc(model.provider)} · ${esc(model.id)}</div>
            <div class="recommend-metrics">
                ${metrics
                  .map(
                    ([label, value]) =>
                      `<div class="recommend-metric"><span class="label">${esc(label)}</span><span class="value">${esc(value)}</span></div>`,
                  )
                  .join('')}
            </div>
            <div class="tag-row">${tagsHtml(model)}</div>
            <div class="recommend-actions">
                <a class="btn" href="${esc(link.href)}"${target}>${esc(T('best.viewDetails'))}</a>
                <button type="button" class="btn compare-toggle" data-compare-id="${esc(model.id)}">${esc(T('action.compare'))}</button>
            </div>
        </article>`;
      })
      .join('');
  }

  function renderTable(list) {
    if (!els.tableBody) return;
    const rows = list.slice(0, 25);
    if (rows.length === 0) {
      els.tableBody.innerHTML = `<tr class="empty-row"><td colspan="10">${esc(T('best.results.empty'))}</td></tr>`;
      return;
    }
    els.tableBody.innerHTML = rows
      .map((model, index) => {
        const link = modelHref(model);
        const target = link.external ? ' target="_blank" rel="noopener"' : '';
        const cells = [
          [T('best.table.rank'), String(index + 1)],
          [T('best.table.model'), `<a class="model-name" href="${esc(link.href)}"${target}>${esc(model.name)}</a><div class="model-id">${esc(model.id)}</div>`],
          [T('best.table.provider'), esc(model.provider)],
          [T('best.table.input'), esc(fmtPrice(model.pricing.inputPerM))],
          [T('best.table.output'), esc(fmtPrice(model.pricing.outputPerM))],
          [T('best.table.context'), `${esc(fmtTokens(model.contextLength))}`],
          [T('best.table.coding'), esc(fmtScore(model.benchmarks?.codingAgentIndex))],
          [T('best.table.intelligence'), esc(fmtScore(model.benchmarks?.intelligenceIndex))],
          [T('best.table.tags'), tagsHtml(model)],
          [T('best.table.compare'), `<button type="button" class="row-btn compare-toggle" data-compare-id="${esc(model.id)}">${esc(T('action.compare'))}</button>`],
        ];
        return `<tr>${cells
          .map(([label, value]) => `<td data-label="${esc(label)}">${value}</td>`)
          .join('')}</tr>`;
      })
      .join('');
  }

  function renderAll() {
    if (!state.dataset) return;
    const list = sortModels(state.use);
    if (els.count) els.count.textContent = T('best.results.count', { n: list.length });
    if (els.reason) {
      const reasonKey =
        state.use === 'coding' && codingValue(list[0] || {}) < 0
          ? 'best.reason.codingFallback'
          : REASON_KEYS[state.use] || 'best.reason.all';
      els.reason.textContent = T(reasonKey);
    }
    if (els.tabs) {
      for (const btn of els.tabs.querySelectorAll('.chip')) {
        const active = btn.dataset.use === state.use;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', String(active));
      }
    }
    renderCards(list);
    renderTable(list);
    if (window.LightConeCompareActions) window.LightConeCompareActions.refresh();
  }

  function applyUrlState() {
    const params = new URLSearchParams(window.location.search);
    const use = params.get('use');
    if (USE_CASES.includes(use)) state.use = use;
  }

  function syncUrl() {
    const url = new URL(window.location.href);
    if (state.use === 'popular') url.searchParams.delete('use');
    else url.searchParams.set('use', state.use);
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
  }

  function showError(show) {
    if (els.loadError) els.loadError.hidden = !show;
    if (els.content) els.content.hidden = show;
  }

  async function loadData() {
    showError(false);
    try {
      const res = await fetch('assets/models.json', { cache: 'no-store' });
      if (!res.ok) throw new Error(`Failed to load data: HTTP ${res.status}`);
      state.dataset = await res.json();
      const slugs = new Map();
      try {
        const manifestRes = await fetch('assets/model-pages.json', { cache: 'no-store' });
        if (manifestRes.ok) {
          const manifest = await manifestRes.json();
          for (const page of manifest.pages || []) {
            if (page && page.id && page.slug) slugs.set(page.id, page.slug);
          }
        }
      } catch {
        // Fall back to external model URLs.
      }
      state.slugs = slugs;
      renderAll();
    } catch (err) {
      console.error(err);
      state.dataset = null;
      showError(true);
    }
  }

  function init() {
    applyUrlState();
    if (els.tabs) {
      for (const btn of els.tabs.querySelectorAll('.chip')) {
        btn.addEventListener('click', () => {
          if (!USE_CASES.includes(btn.dataset.use)) return;
          state.use = btn.dataset.use;
          syncUrl();
          renderAll();
        });
      }
    }
    if (els.retryBtn) els.retryBtn.addEventListener('click', () => loadData());
    document.addEventListener('lightcone:langchange', () => {
      if (state.dataset) renderAll();
    });
    loadData();
  }

  init();
})();
