(function () {
  const DEFAULTS = { req: 100, tin: 800, tout: 300 };
  const PRESETS = {
    chatbot: { req: 100, tin: 800, tout: 300 },
    rag: { req: 50, tin: 8000, tout: 500 },
    coding: { req: 100, tin: 20000, tout: 2000 },
    summary: { req: 20, tin: 30000, tout: 1000 },
  };
  const state = {
    req: DEFAULTS.req,
    tin: DEFAULTS.tin,
    tout: DEFAULTS.tout,
    open: false,
    tools: false,
    search: '',
    text: '',
    dataset: null,
    slugs: new Map(),
  };
  const els = {
    content: document.getElementById('content'),
    loadError: document.getElementById('loadError'),
    retryBtn: document.getElementById('retryBtn'),
    tokenText: document.getElementById('tokenText'),
    tokenEstimate: document.getElementById('tokenEstimate'),
    applyTokens: document.getElementById('applyTokens'),
    requestsPerDay: document.getElementById('requestsPerDay'),
    inputTokens: document.getElementById('inputTokens'),
    outputTokens: document.getElementById('outputTokens'),
    openOnly: document.getElementById('calcOpenOnly'),
    toolsOnly: document.getElementById('calcToolsOnly'),
    search: document.getElementById('calcSearch'),
    count: document.getElementById('calcCount'),
    statRequestsLabel: document.getElementById('calcStatRequestsLabel'),
    statRequestsValue: document.getElementById('calcStatRequestsValue'),
    statTokensLabel: document.getElementById('calcStatTokensLabel'),
    statTokensValue: document.getElementById('calcStatTokensValue'),
    statCheapestLabel: document.getElementById('calcStatCheapestLabel'),
    statCheapestValue: document.getElementById('calcStatCheapestValue'),
    tableBody: document.getElementById('calcTableBody'),
  };
  const T = (key, vars) => (window.LightConeI18n ? window.LightConeI18n.t(key, vars) : key);

  const esc = (value) =>
    String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const num = (value) => (typeof value === 'number' && Number.isFinite(value) ? value : 0);

  const fmtPrice = (value) => {
    if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
    return `$${Number(value.toFixed(6)).toString()}`;
  };
  const fmtMoney = (value) => {
    if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
    if (value === 0) return '$0';
    const digits = value < 0.01 ? 6 : value < 1 ? 4 : 2;
    return `$${value.toFixed(digits)}`;
  };
  const fmtTokens = (value) => {
    if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
    if (value >= 1e12) return `${(value / 1e12).toFixed(2)}T`;
    if (value >= 1e9) return `${(value / 1e9).toFixed(2)}B`;
    if (value >= 1e6) return `${(value / 1e6).toFixed(2)}M`;
    if (value >= 1e3) return `${(value / 1e3).toFixed(1)}K`;
    return String(value);
  };
  const fmtInt = (value) => {
    if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
    return Math.round(value).toLocaleString('en-US');
  };
  const isCanonical = (model) => {
    if (!model || typeof model.id !== 'string') return false;
    if (model.id.startsWith('~')) return false;
    if (/:(batch|tee)$/.test(model.id)) return false;
    return true;
  };
  const parseNonNegative = (value, fallback) => {
    if (value === null || value === undefined || value === '') return fallback;
    const n = Number(value);
    return Number.isFinite(n) && n >= 0 ? n : fallback;
  };

  function estimateTokens(text) {
    if (!text) return 0;
    let cjk = 0;
    let other = 0;
    for (const ch of text) {
      if (/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\uf900-\ufaff]/.test(ch)) cjk += 1;
      else other += 1;
    }
    return Math.max(0, Math.ceil(cjk + other / 4));
  }

  function modelHref(model) {
    const slug = state.slugs.get(model.id);
    if (slug) return { href: `models/${slug}.html`, external: false };
    return { href: model.url, external: true };
  }

  function renderTokenEstimate() {
    if (!els.tokenEstimate) return;
    const n = estimateTokens(state.text);
    els.tokenEstimate.textContent = T('calc.text.result', { n: fmtInt(n) });
  }

  function getFilteredModels() {
    const models = Array.isArray(state.dataset?.models)
      ? state.dataset.models.filter(isCanonical)
      : [];
    const query = state.search.toLowerCase();
    const requests = state.req * 30;
    const list = [];
    for (const model of models) {
      if (state.open && !model.isOpenWeights) continue;
      if (state.tools && !model.supportsTools) continue;
      if (query) {
        const hay = `${model.name} ${model.id} ${model.provider}`.toLowerCase();
        if (!hay.includes(query)) continue;
      }
      const inputPrice = num(model.pricing?.inputPerM);
      const outputPrice = num(model.pricing?.outputPerM);
      const perRequest = (state.tin * inputPrice + state.tout * outputPrice) / 1e6;
      const monthly = perRequest * requests;
      list.push({
        model,
        inputPrice,
        outputPrice,
        perRequest,
        monthly,
        annual: monthly * 12,
      });
    }
    list.sort(
      (a, b) =>
        a.monthly - b.monthly ||
        a.model.name.localeCompare(b.model.name) ||
        a.model.id.localeCompare(b.model.id),
    );
    return list;
  }

  function renderResults() {
    if (!state.dataset) return;
    const list = getFilteredModels();
    const requests = state.req * 30;
    const totalTokens = requests * (state.tin + state.tout);
    const cheapest = list[0];
    if (els.count) els.count.textContent = T('calc.results.count', { n: list.length });
    if (els.statRequestsLabel) els.statRequestsLabel.textContent = T('calc.results.requestsLabel');
    if (els.statRequestsValue) els.statRequestsValue.textContent = fmtInt(requests);
    if (els.statTokensLabel) els.statTokensLabel.textContent = T('calc.results.tokensLabel');
    if (els.statTokensValue) els.statTokensValue.textContent = `${fmtTokens(totalTokens)} tokens`;
    if (els.statCheapestLabel) els.statCheapestLabel.textContent = T('calc.results.cheapestLabel');
    if (els.statCheapestValue) {
      els.statCheapestValue.textContent = cheapest
        ? `${fmtMoney(cheapest.monthly)} · ${cheapest.model.name}`
        : '—';
    }
    if (!els.tableBody) return;
    if (list.length === 0) {
      els.tableBody.innerHTML = `<tr class="empty-row"><td colspan="7">${esc(T('calc.results.empty'))}</td></tr>`;
      return;
    }
    const labels = {
      model: T('table.model'),
      provider: T('table.provider'),
      input: T('table.inputPrice'),
      output: T('table.outputPrice'),
      perRequest: T('calc.table.perRequest'),
      monthly: T('calc.table.monthly'),
      annual: T('calc.table.annual'),
    };
    els.tableBody.innerHTML = list
      .map(({ model, inputPrice, outputPrice, perRequest, monthly, annual }) => {
        const link = modelHref(model);
        const target = link.external ? ' target="_blank" rel="noopener"' : '';
        return `<tr>
            <td data-label="${esc(labels.model)}"><a class="model-name" href="${esc(link.href)}"${target}>${esc(model.name)}</a><div class="model-id">${esc(model.id)}</div><div class="model-id"><button type="button" class="row-btn compare-toggle" data-compare-id="${esc(model.id)}">${esc(T('action.compare'))}</button></div></td>
            <td data-label="${esc(labels.provider)}">${esc(model.provider)}</td>
            <td data-label="${esc(labels.input)}" class="price">${esc(fmtPrice(inputPrice))}</td>
            <td data-label="${esc(labels.output)}" class="price">${esc(fmtPrice(outputPrice))}</td>
            <td data-label="${esc(labels.perRequest)}" class="price">${esc(fmtMoney(perRequest))}</td>
            <td data-label="${esc(labels.monthly)}" class="price">${esc(fmtMoney(monthly))}</td>
            <td data-label="${esc(labels.annual)}" class="price">${esc(fmtMoney(annual))}</td>
        </tr>`;
      })
      .join('');
    if (window.LightConeCompareActions) window.LightConeCompareActions.refresh();
  }

  function renderAll() {
    renderTokenEstimate();
    renderResults();
  }

  function syncUrl() {
    const params = new URLSearchParams();
    if (state.req !== DEFAULTS.req) params.set('req', String(state.req));
    if (state.tin !== DEFAULTS.tin) params.set('in', String(state.tin));
    if (state.tout !== DEFAULTS.tout) params.set('out', String(state.tout));
    if (state.open) params.set('open', '1');
    if (state.tools) params.set('tools', '1');
    if (state.search) params.set('q', state.search);
    const qs = params.toString();
    const next = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`;
    window.history.replaceState(null, '', next);
  }

  function applyUrlState() {
    const params = new URLSearchParams(window.location.search);
    state.req = parseNonNegative(params.get('req'), DEFAULTS.req);
    state.tin = parseNonNegative(params.get('in'), DEFAULTS.tin);
    state.tout = parseNonNegative(params.get('out'), DEFAULTS.tout);
    state.open = params.get('open') === '1' || params.get('open') === 'true';
    state.tools = params.get('tools') === '1' || params.get('tools') === 'true';
    state.search = params.get('q') || '';
    if (els.requestsPerDay) els.requestsPerDay.value = String(state.req);
    if (els.inputTokens) els.inputTokens.value = String(state.tin);
    if (els.outputTokens) els.outputTokens.value = String(state.tout);
    if (els.openOnly) els.openOnly.checked = state.open;
    if (els.toolsOnly) els.toolsOnly.checked = state.tools;
    if (els.search) els.search.value = state.search;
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

  function applyPreset(name) {
    const preset = PRESETS[name];
    if (!preset) return;
    state.req = preset.req;
    state.tin = preset.tin;
    state.tout = preset.tout;
    if (els.requestsPerDay) els.requestsPerDay.value = String(state.req);
    if (els.inputTokens) els.inputTokens.value = String(state.tin);
    if (els.outputTokens) els.outputTokens.value = String(state.tout);
    syncUrl();
    renderAll();
  }

  function init() {
    applyUrlState();
    const on = (el, event, handler) => {
      if (el) el.addEventListener(event, handler);
    };
    const readWorkload = () => {
      state.req = parseNonNegative(els.requestsPerDay?.value, 0);
      state.tin = parseNonNegative(els.inputTokens?.value, 0);
      state.tout = parseNonNegative(els.outputTokens?.value, 0);
      syncUrl();
      renderResults();
    };
    on(els.requestsPerDay, 'input', readWorkload);
    on(els.inputTokens, 'input', readWorkload);
    on(els.outputTokens, 'input', readWorkload);
    on(els.openOnly, 'change', () => {
      state.open = !!els.openOnly.checked;
      syncUrl();
      renderResults();
    });
    on(els.toolsOnly, 'change', () => {
      state.tools = !!els.toolsOnly.checked;
      syncUrl();
      renderResults();
    });
    on(els.search, 'input', () => {
      state.search = els.search.value.trim();
      syncUrl();
      renderResults();
    });
    on(els.tokenText, 'input', () => {
      state.text = els.tokenText.value;
      renderTokenEstimate();
    });
    on(els.applyTokens, 'click', () => {
      const tokens = estimateTokens(state.text);
      if (!tokens) return;
      state.tin = tokens;
      if (els.inputTokens) els.inputTokens.value = String(tokens);
      syncUrl();
      renderResults();
    });
    for (const btn of document.querySelectorAll('[data-preset]')) {
      btn.addEventListener('click', () => applyPreset(btn.dataset.preset));
    }
    on(els.retryBtn, 'click', () => loadData());
    document.addEventListener('lightcone:langchange', () => {
      if (state.dataset) renderAll();
    });
    renderTokenEstimate();
    loadData();
  }

  init();
})();
