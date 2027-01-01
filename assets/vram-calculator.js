(function () {
  const PRESETS = {
    '7b': { params: 7.6, layers: 28, kvHeads: 4, headDim: 128 },
    '8b': { params: 8, layers: 32, kvHeads: 8, headDim: 128 },
    '14b': { params: 14.7, layers: 48, kvHeads: 8, headDim: 128 },
    '32b': { params: 32.5, layers: 64, kvHeads: 8, headDim: 128 },
    '70b': { params: 70, layers: 80, kvHeads: 8, headDim: 128 },
    '405b': { params: 405, layers: 126, kvHeads: 8, headDim: 128 },
  };
  const QUANT_BYTES = { fp16: 2, fp8: 1, q6: 0.8, q5: 0.68, q4: 0.56, q3: 0.43, q2: 0.3 };
  const KV_BYTES = { fp16: 2, fp8: 1 };
  const GPU_TIERS = [8, 12, 16, 24, 32, 48, 80, 128];
  const DEFAULTS = {
    preset: '8b',
    quant: 'q4',
    ctx: 8192,
    seq: 1,
    kv: 'fp16',
    oh: 1,
    ...PRESETS['8b'],
  };
  const state = { ...DEFAULTS };
  const els = {
    preset: document.getElementById('vramPreset'),
    quant: document.getElementById('vramQuant'),
    ctx: document.getElementById('vramContext'),
    seq: document.getElementById('vramSequences'),
    kv: document.getElementById('vramKv'),
    oh: document.getElementById('vramOverhead'),
    params: document.getElementById('vramParams'),
    layers: document.getElementById('vramLayers'),
    kvHeads: document.getElementById('vramKvHeads'),
    headDim: document.getElementById('vramHeadDim'),
    weights: document.getElementById('vramWeights'),
    kvValue: document.getElementById('vramKvValue'),
    overheadValue: document.getElementById('vramOverheadValue'),
    total: document.getElementById('vramTotal'),
    recommended: document.getElementById('vramRecommended'),
    tiersBody: document.getElementById('vramTiersBody'),
  };
  const T = (key, vars) => (window.LightConeI18n ? window.LightConeI18n.t(key, vars) : key);

  const esc = (value) =>
    String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const parseNumber = (value, fallback, min = 0) => {
    if (value === null || value === undefined || value === '') return fallback;
    const n = Number(value);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, n);
  };

  const fmtGB = (value) => {
    if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
    return `${value.toFixed(value < 10 ? 2 : 1)} GB`;
  };

  const fmtTokens = (value) => {
    if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return '—';
    if (value >= 1e9) return `${(value / 1e9).toFixed(2)}B`;
    if (value >= 1e6) return `${(value / 1e6).toFixed(2)}M`;
    if (value >= 1e3) return `${(value / 1e3).toFixed(1)}K`;
    return String(Math.floor(value));
  };

  function matchingPreset(values) {
    for (const [key, preset] of Object.entries(PRESETS)) {
      if (
        Math.abs(preset.params - values.params) < 0.001 &&
        preset.layers === values.layers &&
        preset.kvHeads === values.kvHeads &&
        preset.headDim === values.headDim
      ) {
        return key;
      }
    }
    return null;
  }

  function applyUrlState() {
    const p = new URLSearchParams(window.location.search);
    const presetParam = p.get('preset');
    if (presetParam && (PRESETS[presetParam] || presetParam === 'custom')) {
      state.preset = presetParam;
      if (PRESETS[presetParam]) Object.assign(state, PRESETS[presetParam]);
    }
    if (p.get('quant') && QUANT_BYTES[p.get('quant')] !== undefined) state.quant = p.get('quant');
    if (p.get('kv') && KV_BYTES[p.get('kv')] !== undefined) state.kv = p.get('kv');
    state.ctx = parseNumber(p.get('ctx'), state.ctx, 1);
    state.seq = parseNumber(p.get('seq'), state.seq, 1);
    state.oh = parseNumber(p.get('oh'), state.oh, 0);
    const hasArch =
      p.has('params') || p.has('layers') || p.has('kvh') || p.has('hd');
    if (p.has('params')) state.params = parseNumber(p.get('params'), state.params, 0.1);
    if (p.has('layers')) state.layers = parseNumber(p.get('layers'), state.layers, 1);
    if (p.has('kvh')) state.kvHeads = parseNumber(p.get('kvh'), state.kvHeads, 1);
    if (p.has('hd')) state.headDim = parseNumber(p.get('hd'), state.headDim, 1);
    if (hasArch) {
      const presetMatches =
        state.preset !== 'custom' &&
        PRESETS[state.preset] &&
        Math.abs(PRESETS[state.preset].params - state.params) < 0.001 &&
        PRESETS[state.preset].layers === state.layers &&
        PRESETS[state.preset].kvHeads === state.kvHeads &&
        PRESETS[state.preset].headDim === state.headDim;
      if (!presetMatches) state.preset = matchingPreset(state) || 'custom';
    }
    if (state.preset !== 'custom' && PRESETS[state.preset] && !hasArch && !presetParam) {
      Object.assign(state, PRESETS[state.preset]);
    }
  }

  function syncUrl() {
    const params = new URLSearchParams();
    if (state.preset !== DEFAULTS.preset) params.set('preset', state.preset);
    if (state.quant !== DEFAULTS.quant) params.set('quant', state.quant);
    if (state.ctx !== DEFAULTS.ctx) params.set('ctx', String(state.ctx));
    if (state.seq !== DEFAULTS.seq) params.set('seq', String(state.seq));
    if (state.kv !== DEFAULTS.kv) params.set('kv', state.kv);
    if (state.oh !== DEFAULTS.oh) params.set('oh', String(state.oh));
    if (state.params !== DEFAULTS.params) params.set('params', String(state.params));
    if (state.layers !== DEFAULTS.layers) params.set('layers', String(state.layers));
    if (state.kvHeads !== DEFAULTS.kvHeads) params.set('kvh', String(state.kvHeads));
    if (state.headDim !== DEFAULTS.headDim) params.set('hd', String(state.headDim));
    const qs = params.toString();
    window.history.replaceState(null, '', `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`);
  }

  function fillInputs() {
    if (els.preset) els.preset.value = state.preset;
    if (els.quant) els.quant.value = state.quant;
    if (els.ctx) els.ctx.value = String(state.ctx);
    if (els.seq) els.seq.value = String(state.seq);
    if (els.kv) els.kv.value = state.kv;
    if (els.oh) els.oh.value = String(state.oh);
    if (els.params) els.params.value = String(state.params);
    if (els.layers) els.layers.value = String(state.layers);
    if (els.kvHeads) els.kvHeads.value = String(state.kvHeads);
    if (els.headDim) els.headDim.value = String(state.headDim);
  }

  function calculate() {
    const quantBytes = QUANT_BYTES[state.quant] ?? QUANT_BYTES.q4;
    const kvBytes = KV_BYTES[state.kv] ?? KV_BYTES.fp16;
    const weights = state.params * quantBytes;
    const kvPerToken = (2 * state.layers * state.kvHeads * state.headDim * kvBytes) / 1e9;
    const kvCache = kvPerToken * state.ctx * state.seq;
    const overhead = state.oh;
    const total = weights + kvCache + overhead;
    const recommended = GPU_TIERS.find((tier) => tier >= total) || null;
    return { weights, kvCache, kvPerToken, overhead, total, recommended };
  }

  function renderResults() {
    if (!els.tiersBody) return;
    const result = calculate();
    if (els.weights) els.weights.textContent = fmtGB(result.weights);
    if (els.kvValue) els.kvValue.textContent = fmtGB(result.kvCache);
    if (els.overheadValue) els.overheadValue.textContent = fmtGB(result.overhead);
    if (els.total) els.total.textContent = fmtGB(result.total);
    if (els.recommended) {
      els.recommended.textContent = result.recommended
        ? T('local.result.recommendedValue', { n: result.recommended })
        : T('local.result.tooLarge');
    }
    const labels = {
      gpu: T('local.tiers.gpu'),
      maxContext: T('local.tiers.maxContext'),
      status: T('local.tiers.status'),
    };
    els.tiersBody.innerHTML = GPU_TIERS.map((tier) => {
      const available = tier - result.weights - result.overhead;
      const maxContext =
        available > 0 && result.kvPerToken > 0
          ? Math.floor((available * 1e9) / (result.kvPerToken * 1e9 * state.seq))
          : 0;
      const fits = result.total <= tier;
      const statusClass = fits ? 'tag fit' : 'tag no-fit';
      const statusText = T(fits ? 'local.tiers.fit' : 'local.tiers.noFit');
      return `<tr>
          <td data-label="${esc(labels.gpu)}">${tier} GB</td>
          <td data-label="${esc(labels.maxContext)}">${maxContext > 0 ? `${esc(fmtTokens(maxContext))} tokens` : '—'}</td>
          <td data-label="${esc(labels.status)}"><span class="${statusClass}">${esc(statusText)}</span></td>
      </tr>`;
    }).join('');
  }

  function readInputs({ architecture = false } = {}) {
    if (architecture) {
      state.params = parseNumber(els.params?.value, state.params, 0.1);
      state.layers = parseNumber(els.layers?.value, state.layers, 1);
      state.kvHeads = parseNumber(els.kvHeads?.value, state.kvHeads, 1);
      state.headDim = parseNumber(els.headDim?.value, state.headDim, 1);
      state.preset = matchingPreset(state) || 'custom';
      if (els.preset) els.preset.value = state.preset;
    } else {
      state.quant = els.quant?.value && QUANT_BYTES[els.quant.value] !== undefined ? els.quant.value : state.quant;
      state.ctx = parseNumber(els.ctx?.value, state.ctx, 1);
      state.seq = parseNumber(els.seq?.value, state.seq, 1);
      state.kv = els.kv?.value && KV_BYTES[els.kv.value] !== undefined ? els.kv.value : state.kv;
      state.oh = parseNumber(els.oh?.value, state.oh, 0);
    }
    syncUrl();
    renderResults();
  }

  function init() {
    applyUrlState();
    fillInputs();
    const on = (el, event, handler) => {
      if (el) el.addEventListener(event, handler);
    };
    on(els.preset, 'change', () => {
      const key = els.preset.value;
      state.preset = PRESETS[key] ? key : 'custom';
      if (PRESETS[key]) Object.assign(state, PRESETS[key]);
      fillInputs();
      syncUrl();
      renderResults();
    });
    on(els.quant, 'change', () => readInputs());
    on(els.ctx, 'input', () => readInputs());
    on(els.seq, 'input', () => readInputs());
    on(els.kv, 'change', () => readInputs());
    on(els.oh, 'input', () => readInputs());
    on(els.params, 'input', () => readInputs({ architecture: true }));
    on(els.layers, 'input', () => readInputs({ architecture: true }));
    on(els.kvHeads, 'input', () => readInputs({ architecture: true }));
    on(els.headDim, 'input', () => readInputs({ architecture: true }));
    document.addEventListener('lightcone:langchange', () => renderResults());
    renderResults();
  }

  init();
})();
