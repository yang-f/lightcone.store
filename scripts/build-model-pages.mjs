import { mkdir, readFile, readdir, rename, unlink, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const MODELS_PATH = `${ROOT}assets/models.json`;
const MANIFEST_PATH = `${ROOT}assets/model-pages.json`;
const MODELS_DIR = `${ROOT}models`;
const MAX_PAGES = 100;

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

const fmtCost = (value) => {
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

const fmtDate = (value) => {
  if (!value) return '—';
  return String(value).slice(0, 10);
};

const slugify = (id) =>
  String(id)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'model';

const biAttrs = (en, zh) => `data-i18n-en="${esc(en)}" data-i18n-zh="${esc(zh)}"`;

const MODALITY_ZH = { text: '文本', image: '图像', audio: '音频', video: '视频' };

function modalityList(list, lang = 'en') {
  const items = Array.isArray(list) && list.length ? list : ['text'];
  return items
    .map((modality) => (lang === 'zh' ? MODALITY_ZH[modality] || modality : modality))
    .join(lang === 'zh' ? '、' : ', ');
}

function buildSummary(model, lang = 'en') {
  const parts = [];
  const tokens = fmtTokens(model.contextLength);
  const inputPrice = fmtPrice(model.pricing.inputPerM);
  const outputPrice = fmtPrice(model.pricing.outputPerM);
  const blendedPrice = fmtPrice(model.pricing.blendedPerM);
  const free = model.pricing.inputPerM === 0 && model.pricing.outputPerM === 0;
  const smartScore = fmtScore(model.benchmarks?.intelligenceIndex);
  const codingScore = fmtScore(model.benchmarks?.codingAgentIndex);

  if (lang === 'zh') {
    parts.push(`${model.name} 由 ${model.provider} 提供，可通过 OpenRouter 调用，上下文窗口为 ${tokens} tokens。`);
    if (free) {
      parts.push('当前输入价与输出价均为 0。');
    } else {
      parts.push(
        `API 价格为每 1M 输入 tokens ${inputPrice}，每 1M 输出 tokens ${outputPrice}，混合价每 1M tokens ${blendedPrice}。`,
      );
    }
    parts.push(
      `支持 ${modalityList(model.inputModalities, 'zh')} 输入，输出 ${modalityList(model.outputModalities, 'zh')}。`,
    );
    const features = [];
    if (model.supportsTools) features.push('工具调用');
    if (model.supportsReasoning) features.push('推理');
    if (model.isOpenWeights) features.push('开源权重');
    if (features.length) parts.push(`支持的特性包括：${features.join('、')}。`);
    if (typeof model.benchmarks?.intelligenceIndex === 'number') {
      parts.push(
        `Artificial Analysis 给出的智能指数为 ${smartScore}${typeof model.benchmarks.codingAgentIndex === 'number' ? `，编程代理指数为 ${codingScore}` : ''}。`,
      );
    }
    return parts.join('');
  }

  parts.push(
    `${model.name} by ${model.provider} is available via OpenRouter with a ${tokens} token context window.`,
  );
  if (free) {
    parts.push('It is currently listed with free input and output pricing.');
  } else {
    parts.push(
      `API pricing is ${inputPrice} per 1M input tokens and ${outputPrice} per 1M output tokens, with a blended price of ${blendedPrice} per 1M tokens.`,
    );
  }
  parts.push(
    `It accepts ${modalityList(model.inputModalities)} input and produces ${modalityList(model.outputModalities)} output.`,
  );
  const features = [];
  if (model.supportsTools) features.push('tool calling');
  if (model.supportsReasoning) features.push('reasoning');
  if (model.isOpenWeights) features.push('open weights');
  if (features.length) parts.push(`Supported features include ${features.join(', ')}.`);
  if (typeof model.benchmarks?.intelligenceIndex === 'number') {
    parts.push(
      `Artificial Analysis lists an Intelligence Index of ${smartScore}${typeof model.benchmarks.codingAgentIndex === 'number' ? ` and a Coding Agent Index of ${codingScore}` : ''}.`,
    );
  }
  return parts.join(' ');
}

function buildFaq(model) {
  const faq = [];
  const inputPrice = fmtPrice(model.pricing.inputPerM);
  const outputPrice = fmtPrice(model.pricing.outputPerM);
  const blendedPrice = fmtPrice(model.pricing.blendedPerM);
  const tokens = fmtTokens(model.contextLength);
  const maxOutput = typeof model.maxOutput === 'number' ? `, with a maximum output of ${fmtTokens(model.maxOutput)} tokens` : '';
  const maxOutputZh = typeof model.maxOutput === 'number' ? `，最大输出 ${fmtTokens(model.maxOutput)} tokens` : '';

  faq.push({
    q: `How much does ${model.name} cost?`,
    a: `On OpenRouter, ${model.name} is priced at ${inputPrice} per 1M input tokens and ${outputPrice} per 1M output tokens (blended ${blendedPrice} per 1M). Use the cost calculator on LightCone to estimate your monthly spend.`,
    qZh: `${model.name} 的价格是多少？`,
    aZh: `在 OpenRouter 上，${model.name} 每 1M 输入 tokens 价格为 ${inputPrice}，每 1M 输出 tokens 价格为 ${outputPrice}（混合价 ${blendedPrice} / 1M）。可使用 LightCone 的成本计算器估算月度调用成本。`,
  });
  faq.push({
    q: `What is the context window of ${model.name}?`,
    a: `${model.name} supports a context window of ${tokens} tokens${maxOutput}.`,
    qZh: `${model.name} 的上下文窗口是多少？`,
    aZh: `${model.name} 支持 ${tokens} tokens 的上下文窗口${maxOutputZh}。`,
  });
  faq.push({
    q: `Is ${model.name} open source?`,
    a: model.isOpenWeights
      ? `Yes. ${model.name} is listed as an open-weights model on OpenRouter.`
      : `No. ${model.name} is not listed as an open-weights model on OpenRouter.`,
    qZh: `${model.name} 是开源模型吗？`,
    aZh: model.isOpenWeights
      ? `是。${model.name} 在 OpenRouter 上被标记为开源权重模型。`
      : `否。${model.name} 在 OpenRouter 上未被标记为开源权重模型。`,
  });
  faq.push({
    q: `What input modalities does ${model.name} support?`,
    a: `${model.name} accepts ${modalityList(model.inputModalities)} input and produces ${modalityList(model.outputModalities)} output.${model.supportsTools ? ' It supports tool calling.' : ''}${model.supportsReasoning ? ' It supports reasoning.' : ''}`,
    qZh: `${model.name} 支持哪些输入模态？`,
    aZh: `${model.name} 接受 ${modalityList(model.inputModalities, 'zh')} 输入并输出 ${modalityList(model.outputModalities, 'zh')}${model.supportsTools ? '，支持工具调用' : ''}${model.supportsReasoning ? '，支持推理' : ''}。`,
  });
  return faq;
}

function similarity(a, b) {
  const priceA = Math.log1p(a.pricing.blendedPerM || 0);
  const priceB = Math.log1p(b.pricing.blendedPerM || 0);
  const ctxA = Math.log1p(a.contextLength || 0);
  const ctxB = Math.log1p(b.contextLength || 0);
  const providerPenalty = a.provider === b.provider ? 0 : 0.15;
  return Math.abs(priceA - priceB) + Math.abs(ctxA - ctxB) * 0.15 + providerPenalty;
}

function renderPage(model, { slug, similar, updatedAt }) {
  const pageUrl = `https://lightcone.store/models/${slug}.html`;
  const openRouterUrl = /^https?:\/\//.test(model.url) ? model.url : `https://openrouter.ai/${model.id}`;
  const summaryEn = buildSummary(model, 'en');
  const summaryZh = buildSummary(model, 'zh');
  const faq = buildFaq(model);
  const titleEn = `${model.name} API Pricing, Context Window & Benchmarks | LightCone`;
  const titleZh = `${model.name} API 价格、上下文窗口与能力评分 | LightCone`;
  const descriptionEn = `${model.name} pricing: ${fmtPrice(model.pricing.inputPerM)} per 1M input tokens and ${fmtPrice(model.pricing.outputPerM)} per 1M output tokens, ${fmtTokens(model.contextLength)} context window${model.benchmarks?.intelligenceIndex != null ? `, AA Intelligence ${fmtScore(model.benchmarks.intelligenceIndex)}` : ''}. Compare pricing and alternatives.`;
  const descriptionZh = `${model.name} 价格：输入 ${fmtPrice(model.pricing.inputPerM)}/1M，输出 ${fmtPrice(model.pricing.outputPerM)}/1M，上下文窗口 ${fmtTokens(model.contextLength)}${model.benchmarks?.intelligenceIndex != null ? `，AA 智能指数 ${fmtScore(model.benchmarks.intelligenceIndex)}` : ''}。对比价格与替代模型。`;
  const free = model.pricing.inputPerM === 0 && model.pricing.outputPerM === 0;
  const costRows = [
    ['model.cost.input1m', '1M input tokens', model.pricing.inputPerM],
    ['model.cost.output1m', '1M output tokens', model.pricing.outputPerM],
    ['model.cost.input10m', '10M input tokens', model.pricing.inputPerM * 10],
    ['model.cost.output10m', '10M output tokens', model.pricing.outputPerM * 10],
    [
      'model.cost.blendedExample',
      '1M input + 0.2M output (blended example)',
      model.pricing.inputPerM + model.pricing.outputPerM * 0.2,
    ],
  ];

  const usageEn = model.usage
    ? `${fmtTokens(model.usage.tokens)} tokens · ${fmtCount(model.usage.requests)} requests`
    : 'No usage data';
  const usageZh = model.usage
    ? `${fmtTokens(model.usage.tokens)} tokens · ${fmtCount(model.usage.requests)} 请求`
    : '暂无用量数据';
  const inputModalitiesEn = modalityList(model.inputModalities, 'en');
  const inputModalitiesZh = modalityList(model.inputModalities, 'zh');
  const outputModalitiesEn = modalityList(model.outputModalities, 'en');
  const outputModalitiesZh = modalityList(model.outputModalities, 'zh');
  const yesNoKey = (flag) => (flag ? 'common.yes' : 'common.no');
  const biValue = (en, zh) => `<span class="detail-value" ${biAttrs(en, zh)}>${esc(en)}</span>`;
  const keyValue = (key, en) => `<span class="detail-value" data-i18n="${key}">${esc(en)}</span>`;
  const detailItem = (labelKey, labelEn, valueHtml) =>
    `<div class="detail-item"><span class="detail-label" data-i18n="${labelKey}">${esc(labelEn)}</span>${valueHtml}</div>`;

  const details = [
    detailItem('model.detail.provider', 'Provider', `<span class="detail-value">${esc(model.provider)}</span>`),
    detailItem('model.detail.modelId', 'Model ID', `<span class="detail-value">${esc(model.id)}</span>`),
    detailItem(
      'model.detail.contextWindow',
      'Context window',
      `<span class="detail-value">${esc(fmtTokens(model.contextLength))} tokens</span>`,
    ),
    detailItem(
      'model.detail.maxOutput',
      'Max output',
      `<span class="detail-value">${typeof model.maxOutput === 'number' ? `${esc(fmtTokens(model.maxOutput))} tokens` : '—'}</span>`,
    ),
    detailItem(
      'model.detail.inputModalities',
      'Input modalities',
      biValue(inputModalitiesEn, inputModalitiesZh),
    ),
    detailItem(
      'model.detail.outputModalities',
      'Output modalities',
      biValue(outputModalitiesEn, outputModalitiesZh),
    ),
    detailItem('model.detail.openWeights', 'Open weights', keyValue(yesNoKey(model.isOpenWeights), model.isOpenWeights ? 'Yes' : 'No')),
    detailItem('model.detail.toolCalling', 'Tool calling', keyValue(yesNoKey(model.supportsTools), model.supportsTools ? 'Yes' : 'No')),
    detailItem('model.detail.reasoning', 'Reasoning', keyValue(yesNoKey(model.supportsReasoning), model.supportsReasoning ? 'Yes' : 'No')),
    detailItem('model.detail.releaseDate', 'Release date', `<span class="detail-value">${esc(fmtDate(model.created))}</span>`),
    detailItem('model.detail.usage', 'OpenRouter usage', biValue(usageEn, usageZh)),
  ];

  const pricingHintEn = `Price data from OpenRouter, updated ${fmtDate(updatedAt)}. Blended price = 0.75 × input + 0.25 × output per 1M tokens.`;
  const pricingHintZh = `价格数据来自 OpenRouter，更新于 ${fmtDate(updatedAt)}。混合价 = 0.75 × 输入价 + 0.25 × 输出价（每 1M tokens）。`;
  const similarTitleEn = `Compare ${model.name} with Similar Models`;
  const similarTitleZh = `与 ${model.name} 对比相似模型`;

  const similarRows = similar
    .map((other) => {
      const otherSlug = other._slug;
      return `<tr>
          <td><a class="model-name" href="${esc(otherSlug)}.html">${esc(other.name)}</a><div class="model-id">${esc(other.id)}</div></td>
          <td class="price">${esc(fmtPrice(other.pricing.inputPerM))}</td>
          <td class="price">${esc(fmtPrice(other.pricing.outputPerM))}</td>
          <td>${esc(fmtTokens(other.contextLength))}</td>
          <td>${esc(fmtScore(other.benchmarks?.intelligenceIndex))} / ${esc(fmtScore(other.benchmarks?.codingAgentIndex))}</td>
          <td><a href="../models.html?compare=${encodeURIComponent(model.id)},${encodeURIComponent(other.id)}#compare" data-i18n="model.similar.compare">Compare</a></td>
        </tr>`;
    })
    .join('\n');

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://lightcone.store/' },
          { '@type': 'ListItem', position: 2, name: 'Models', item: 'https://lightcone.store/models.html' },
          { '@type': 'ListItem', position: 3, name: model.name, item: pageUrl },
        ],
      },
      {
        '@type': 'SoftwareApplication',
        name: model.name,
        applicationCategory: 'DeveloperApplication',
        operatingSystem: 'Web',
        url: pageUrl,
        description: descriptionEn,
        offers: [
          {
            '@type': 'Offer',
            name: 'Input tokens (per 1M)',
            price: model.pricing.inputPerM,
            priceCurrency: 'USD',
          },
          {
            '@type': 'Offer',
            name: 'Output tokens (per 1M)',
            price: model.pricing.outputPerM,
            priceCurrency: 'USD',
          },
        ],
        publisher: {
          '@type': 'Organization',
          name: 'LightCone',
          url: 'https://lightcone.store/',
        },
      },
      {
        '@type': 'FAQPage',
        mainEntity: faq.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: { '@type': 'Answer', text: item.a },
        })),
      },
    ],
  };
  const jsonLdSafe = JSON.stringify(jsonLd, null, 2).replace(/</g, '\\u003c');
  const relatedLinks = [];
  if (free) relatedLinks.push(['free-llm-api.html', 'tools.landing.free', 'Best Free LLM API']);
  if (model.isOpenWeights) relatedLinks.push(['best-open-source-llm.html', 'tools.landing.oss', 'Best Open-Source LLM']);
  if (model.benchmarks?.codingAgentIndex != null) relatedLinks.push(['best-llm-for-coding.html', 'tools.landing.coding', 'Best LLM for Coding']);
  if (model.benchmarks?.intelligenceIndex != null) relatedLinks.push(['best-llm-for-reasoning.html', 'tools.landing.reasoning', 'Best LLM for Reasoning']);
  if ((model.contextLength || 0) >= 200000) relatedLinks.push(['best-long-context-llm.html', 'tools.landing.longContext', 'Best Long-Context LLM']);
  relatedLinks.push(['llm-cost-calculator.html', 'tools.cost.title', 'LLM Cost Calculator']);
  if (model.isOpenWeights) relatedLinks.push(['vram-calculator.html', 'tools.local.title', 'Local LLM VRAM Calculator']);
  relatedLinks.push(['compare-models.html', 'tools.compare.title', 'AI Model Comparisons']);
  relatedLinks.push(['models-directory.html', 'model.related.directory', 'All Models Directory']);
  const relatedHtml = relatedLinks
    .map(([file, key, label]) => `<a class="btn" href="../${file}" data-i18n="${key}">${esc(label)}</a>`)
    .join('\n                ');

  return `<!DOCTYPE html>
<html lang="en" data-title-en="${esc(titleEn)}" data-title-zh="${esc(titleZh)}" data-desc-en="${esc(descriptionEn)}" data-desc-zh="${esc(descriptionZh)}">
<head>
    <!-- Google tag (gtag.js) -->
    <script async src="https://www.googletagmanager.com/gtag/js?id=G-25YLPBS239"></script>
    <script>
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());
        gtag('config', 'G-25YLPBS239');
    </script>
    <!-- End Google tag (gtag.js) -->
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="description" content="${esc(descriptionEn)}">
    <meta name="keywords" content="${esc(`${model.name} pricing, ${model.name} API pricing, ${model.name} cost, ${model.name} context window, ${model.name} benchmarks, ${model.provider} models, LLM API pricing, AI model pricing comparison`)}">
    <meta name="author" content="LightCone">
    <meta name="robots" content="index, follow, max-image-preview:large">
    <meta name="color-scheme" content="light">
    <meta name="theme-color" content="#ffffff">
    <script>
        (function () {
            try {
                if (localStorage.getItem('lightcone.theme') === 'dark') {
                    document.documentElement.setAttribute('data-theme', 'dark');
                }
            } catch (e) {}
        })();
    </script>
    <meta property="og:title" content="${esc(titleEn)}">
    <meta property="og:description" content="${esc(descriptionEn)}">
    <meta property="og:type" content="article">
    <meta property="og:site_name" content="LightCone">
    <meta property="og:locale" content="en_US">
    <link rel="canonical" href="${esc(pageUrl)}">
    <meta property="og:url" content="${esc(pageUrl)}">
    <meta property="og:image" content="https://lightcone.store/assets/og-image.png">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:type" content="image/png">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${esc(titleEn)}">
    <meta name="twitter:description" content="${esc(descriptionEn)}">
    <meta name="twitter:image" content="https://lightcone.store/assets/og-image.png">
    <title>${esc(titleEn)}</title>
    <link rel="icon" href="../assets/favicon.svg?v=term3" type="image/svg+xml">
    <link rel="alternate icon" href="../favicon.ico?v=term3">
    <link rel="apple-touch-icon" href="../assets/apple-touch-icon.png?v=term3">
    <link rel="stylesheet" href="../assets/styles.css?v=tools4">
    <script type="application/ld+json">
${jsonLdSafe}
    </script>
</head>
<body>
    <header class="site-header">
        <div class="container header-inner">
            <div class="logo"><a class="logo-home" href="../" aria-label="Back to LightCone home" data-i18n-aria="nav.homeAria"><img src="../assets/logo.svg?v=term3" alt="LightCone logo" width="36" height="36" style="vertical-align:middle"> <span class="brand">LightCone</span></a></div>
            <nav class="site-nav" aria-label="Page navigation">
                <a href="../" data-i18n="nav.rankings">Rankings</a>
                <a href="../models.html" class="active" aria-current="page" data-i18n="nav.models">Models</a>
                <a href="../open-source.html" data-i18n="nav.oss">Open Source</a>
                <a href="../tools.html" data-i18n="nav.tools">Tools</a>
                <a href="../news.html" data-i18n="nav.news">AI News</a>
            </nav>
            <div class="controls">
                <button id="langToggle" class="btn lang-toggle" type="button" aria-label="Switch to Chinese" title="Switch to Chinese">ZH</button>
                <button id="themeToggle" class="btn theme-toggle" type="button" aria-label="Switch to dark theme" title="Switch to dark theme">☾</button>
            </div>
        </div>
    </header>

    <main class="container model-page">
        <nav class="breadcrumbs" aria-label="Breadcrumb">
            <a href="../" data-i18n="nav.home">Home</a><span>/</span><a href="../models.html" data-i18n="nav.models">Models</a><span>/</span><span>${esc(model.name)}</span>
        </nav>

        <section class="panel model-hero">
            <div class="hero-eyebrow"><span class="pulse-dot"></span> <span data-i18n="model.eyebrow">MODEL DETAILS</span></div>
            <h1 class="hero-title">${esc(model.name)}</h1>
            <p class="model-id">${esc(model.id)}</p>
            <p class="model-summary" ${biAttrs(summaryEn, summaryZh)}>${esc(summaryEn)}</p>
            <div class="hero-stats model-stats">
                <div class="stat"><span class="stat-value">${esc(fmtPrice(model.pricing.inputPerM))}</span><span class="stat-label" data-i18n="model.stat.input">Input / 1M</span></div>
                <div class="stat"><span class="stat-value">${esc(fmtPrice(model.pricing.outputPerM))}</span><span class="stat-label" data-i18n="model.stat.output">Output / 1M</span></div>
                <div class="stat"><span class="stat-value">${esc(fmtPrice(model.pricing.blendedPerM))}</span><span class="stat-label" data-i18n="model.stat.blended">Blended / 1M</span></div>
                <div class="stat"><span class="stat-value">${esc(fmtTokens(model.contextLength))}</span><span class="stat-label" data-i18n="model.stat.context">Context window</span></div>
            </div>
            <div class="model-actions">
                <a class="btn" href="${esc(openRouterUrl)}" target="_blank" rel="noopener" data-i18n="model.openRouter">Open on OpenRouter ↗</a>
                <a class="btn" href="../models.html?compare=${encodeURIComponent(model.id)}#compare" data-i18n="model.costCalculator">Open in cost calculator</a>
            </div>
            <div class="tag-row">
                ${free ? '<span class="tag free" data-i18n="tag.free">Free</span>' : ''}
                ${model.isOpenWeights ? '<span class="tag open" data-i18n="tag.openWeights">Open weights</span>' : ''}
                ${model.supportsTools ? '<span class="tag tools" data-i18n="tag.toolCalls">Tools</span>' : ''}
                ${model.supportsReasoning ? '<span class="tag reasoning" data-i18n="tag.reasoning">Reasoning</span>' : ''}
            </div>
        </section>

        <section class="panel">
            <div class="section-head"><h2 data-i18n="model.pricing.title">Pricing &amp; Cost</h2></div>
            <div class="table-wrap">
                <table class="models-table detail-table">
                    <thead><tr><th data-i18n="model.pricing.item">Pricing item</th><th data-i18n="model.pricing.priceUsd">Price (USD)</th></tr></thead>
                    <tbody>
                        <tr><td data-i18n="model.pricing.input">Input tokens</td><td class="price">${esc(fmtPrice(model.pricing.inputPerM))} / 1M</td></tr>
                        <tr><td data-i18n="model.pricing.output">Output tokens</td><td class="price">${esc(fmtPrice(model.pricing.outputPerM))} / 1M</td></tr>
                        <tr><td data-i18n="model.pricing.blended">Blended price</td><td class="price">${esc(fmtPrice(model.pricing.blendedPerM))} / 1M</td></tr>
                        <tr><td data-i18n="model.pricing.cacheRead">Cache read</td><td class="price">${model.pricing.cacheReadPerM === null ? '—' : `${esc(fmtPrice(model.pricing.cacheReadPerM))} / 1M`}</td></tr>
                    </tbody>
                </table>
            </div>
            <p class="section-hint" ${biAttrs(pricingHintEn, pricingHintZh)}>${esc(pricingHintEn)}</p>
            <div class="detail-grid">
                ${costRows.map(([key, label, cost]) => `<div class="detail-item"><span class="detail-label" data-i18n="${key}">${esc(label)}</span><span class="detail-value">${esc(fmtCost(cost))}</span></div>`).join('\n')}
            </div>
        </section>

        <section class="panel">
            <div class="section-head"><h2 data-i18n="model.details.title">Model Details &amp; Capabilities</h2></div>
            <div class="detail-grid">
                ${details.join('\n')}
            </div>
            <div class="section-head capability-head"><h2 data-i18n="model.capability.title">Capability Scores</h2></div>
            <p class="section-hint" data-i18n="model.capability.hint">Scores from Artificial Analysis via OpenRouter model data; coverage is partial and not the only standard.</p>
            <div class="detail-grid">
                <div class="detail-item"><span class="detail-label" data-i18n="model.capability.intelligence">AA Intelligence Index</span><span class="detail-value">${esc(fmtScore(model.benchmarks?.intelligenceIndex))}</span></div>
                <div class="detail-item"><span class="detail-label" data-i18n="model.capability.coding">AA Coding Agent Index</span><span class="detail-value">${esc(fmtScore(model.benchmarks?.codingAgentIndex))}</span></div>
            </div>
        </section>

        <section class="panel">
            <div class="section-head"><h2 ${biAttrs(similarTitleEn, similarTitleZh)}>${esc(similarTitleEn)}</h2></div>
            <div class="table-wrap">
                <table class="models-table detail-table">
                    <thead><tr><th data-i18n="table.model">Model</th><th data-i18n="table.inputPrice">Input / 1M</th><th data-i18n="table.outputPrice">Output / 1M</th><th data-i18n="table.context">Context</th><th data-i18n="model.similar.aiCoding">AI / Coding</th><th data-i18n="model.similar.compare">Compare</th></tr></thead>
                    <tbody>
${similarRows}
                    </tbody>
                </table>
            </div>
        </section>

        <section class="panel">
            <div class="section-head"><h2 data-i18n="model.faq.title">FAQ</h2></div>
            <div class="faq-list">
                ${faq.map((item) => `<div class="faq-item"><h3 ${biAttrs(item.q, item.qZh)}>${esc(item.q)}</h3><p ${biAttrs(item.a, item.aZh)}>${esc(item.a)}</p></div>`).join('\n')}
            </div>
        </section>

        <section class="panel">
            <div class="section-head"><h2 data-i18n="model.related.title">Related tools &amp; rankings</h2></div>
            <div class="model-actions">
                ${relatedHtml}
            </div>
        </section>
    </main>

    <footer class="site-footer">
        <div class="container">
            <p><span data-i18n="footer.index">© 2026 LightCone · Sources: OpenRouter, Hugging Face</span> · <a href="../" data-i18n="nav.rankings">Rankings</a> · <a href="../models.html" data-i18n="nav.models">Models</a> · <a href="../models-directory.html" data-i18n="footer.directory">Model Directory</a> · <a href="../news.html" data-i18n="nav.news">AI News</a> · <span data-i18n="footer.contact">Contact</span>: <a href="mailto:yangf.code@gmail.com">yangf.code@gmail.com</a> · <a href="../llms.txt">llms.txt</a></p>
        </div>
    </footer>
    <script src="../assets/i18n.js?v=en12" defer></script>
    <script src="../assets/model.js?v=split2" defer></script>
</body>
</html>
`;
}

async function main() {
  const dataset = JSON.parse(await readFile(MODELS_PATH, 'utf8'));
  const allModels = Array.isArray(dataset.models) ? dataset.models : [];
  if (allModels.length === 0) throw new Error('No models found in assets/models.json');

  const selected = [...allModels]
    .sort(
      (a, b) =>
        (b.usage?.tokens ?? -1) - (a.usage?.tokens ?? -1) ||
        (b.benchmarks?.intelligenceIndex ?? -1) - (a.benchmarks?.intelligenceIndex ?? -1) ||
        (b.contextLength ?? 0) - (a.contextLength ?? 0) ||
        a.id.localeCompare(b.id),
    )
    .slice(0, MAX_PAGES);

  const sortedForSlug = [...selected].sort((a, b) => a.id.localeCompare(b.id));
  const usedSlugs = new Set();
  const slugById = new Map();
  for (const model of sortedForSlug) {
    const base = slugify(model.id);
    let slug = base;
    let counter = 2;
    while (usedSlugs.has(slug)) {
      slug = `${base}-${counter}`;
      counter += 1;
    }
    usedSlugs.add(slug);
    slugById.set(model.id, slug);
  }
  for (const model of selected) model._slug = slugById.get(model.id);

  await mkdir(MODELS_DIR, { recursive: true });
  let existingFiles = [];
  try {
    existingFiles = await readdir(MODELS_DIR);
  } catch {
    existingFiles = [];
  }
  for (const file of existingFiles) {
    if (file.endsWith('.html') || file.endsWith('.tmp')) {
      await unlink(`${MODELS_DIR}/${file}`).catch(() => {});
    }
  }

  const pages = [];
  for (const model of selected) {
    const similar = selected
      .filter((other) => other.id !== model.id)
      .sort((a, b) => similarity(model, a) - similarity(model, b) || a.id.localeCompare(b.id))
      .slice(0, 5);
    const html = renderPage(model, {
      slug: model._slug,
      similar,
      updatedAt: dataset.updatedAt,
    });
    const filePath = `${MODELS_DIR}/${model._slug}.html`;
    await writeFile(`${filePath}.tmp`, html, 'utf8');
    await rename(`${filePath}.tmp`, filePath);
    pages.push({ id: model.id, slug: model._slug, url: `/models/${model._slug}.html` });
  }
  pages.sort((a, b) => a.id.localeCompare(b.id));

  const manifest = {
    schemaVersion: 1,
    updatedAt: dataset.updatedAt,
    pages,
  };
  const manifestText = `${JSON.stringify(manifest, null, 2)}\n`;
  let existingManifest = null;
  try {
    existingManifest = await readFile(MANIFEST_PATH, 'utf8');
  } catch {
    existingManifest = null;
  }
  if (existingManifest !== manifestText) {
    await writeFile(`${MANIFEST_PATH}.tmp`, manifestText, 'utf8');
    await rename(`${MANIFEST_PATH}.tmp`, MANIFEST_PATH);
  }

  console.log(`Built ${pages.length} model pages`);
}

main().catch((err) => {
  console.error(err?.stack || err);
  process.exitCode = 1;
});
