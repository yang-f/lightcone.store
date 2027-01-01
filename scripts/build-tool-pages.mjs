import { mkdir, readFile, readdir, rename, unlink, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const MODELS_PATH = `${ROOT}assets/models.json`;
const MODEL_MANIFEST_PATH = `${ROOT}assets/model-pages.json`;
const TOOL_MANIFEST_PATH = `${ROOT}assets/tool-pages.json`;
const COMPARE_DIR = `${ROOT}compare`;
const MAX_COMPARE_MODELS = 8;

const esc = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const biAttrs = (en, zh) => `data-i18n-en="${esc(en)}" data-i18n-zh="${esc(zh)}"`;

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

const isFree = (model) => model.pricing.inputPerM === 0 && model.pricing.outputPerM === 0;
const usageValue = (model) => model.usage?.tokens ?? -1;
const intelligenceValue = (model) =>
  typeof model.benchmarks?.intelligenceIndex === 'number' ? model.benchmarks.intelligenceIndex : -1;
const codingValue = (model) =>
  typeof model.benchmarks?.codingAgentIndex === 'number' ? model.benchmarks.codingAgentIndex : -1;

function isCanonicalCandidate(model) {
  if (!model || typeof model.id !== 'string') return false;
  if (model.id.startsWith('~')) return false;
  if (/:(batch|tee)$/.test(model.id)) return false;
  return true;
}

function sortByUse(models, use) {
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
    case 'usage':
    default:
      return list.sort(
        (a, b) => usageValue(b) - usageValue(a) || byName(a, b),
      );
  }
}

function modelLink(model, slugMap, prefix = '') {
  const slug = slugMap.get(model.id);
  if (slug) return { href: `${prefix}models/${slug}.html`, external: false };
  return { href: model.url, external: true };
}

function modelAnchor(model, slugMap, prefix = '', className = '') {
  const { href, external } = modelLink(model, slugMap, prefix);
  const cls = className ? ` class="${className}"` : '';
  const target = external ? ' target="_blank" rel="noopener"' : '';
  return `<a${cls} href="${esc(href)}"${target}>${esc(model.name)}</a>`;
}

function tagsForModel(model, { includeFree = true } = {}) {
  const tags = [];
  if (includeFree && isFree(model)) tags.push({ key: 'tag.free', label: 'Free' });
  if (model.isOpenWeights) tags.push({ key: 'tag.openWeights', label: 'Open weights' });
  if (model.supportsTools) tags.push({ key: 'tag.toolCalls', label: 'Tool calls' });
  if (model.supportsReasoning) tags.push({ key: 'tag.reasoning', label: 'Reasoning' });
  return tags;
}

function tagsHtml(model, opts) {
  return tagsForModel(model, opts)
    .map((tag) => `<span class="tag" data-i18n="${tag.key}">${esc(tag.label)}</span>`)
    .join(' ');
}

function renderThemeScript() {
  return `    <script>
        (function () {
            try {
                if (localStorage.getItem('lightcone.theme') === 'dark') {
                    document.documentElement.setAttribute('data-theme', 'dark');
                }
            } catch (e) {}
        })();
    </script>`;
}

function renderHead({
  titleEn,
  titleZh,
  descEn,
  descZh,
  canonical,
  keywords,
  jsonLd,
  prefix = '',
}) {
  const jsonLdSafe = JSON.stringify(jsonLd, null, 2).replace(/</g, '\\u003c');
  return `<head>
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
    <meta name="description" content="${esc(descEn)}">
    <meta name="keywords" content="${esc(keywords)}">
    <meta name="author" content="LightCone">
    <meta name="robots" content="index, follow, max-image-preview:large">
    <meta name="color-scheme" content="light">
    <meta name="theme-color" content="#ffffff">
${renderThemeScript()}
    <meta property="og:title" content="${esc(titleEn)}">
    <meta property="og:description" content="${esc(descEn)}">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="LightCone">
    <meta property="og:locale" content="en_US">
    <meta property="og:locale:alternate" content="zh_CN">
    <link rel="canonical" href="${esc(canonical)}">
    <link rel="alternate" hreflang="en" href="${esc(canonical)}">
    <link rel="alternate" hreflang="x-default" href="${esc(canonical)}">
    <meta property="og:url" content="${esc(canonical)}">
    <meta property="og:image" content="https://lightcone.store/assets/og-image.png">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:type" content="image/png">
    <meta property="og:image:alt" content="${esc(titleEn)}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${esc(titleEn)}">
    <meta name="twitter:description" content="${esc(descEn)}">
    <meta name="twitter:image" content="https://lightcone.store/assets/og-image.png">
    <title>${esc(titleEn)}</title>
    <link rel="icon" href="${prefix}assets/favicon.svg?v=term3" type="image/svg+xml">
    <link rel="alternate icon" href="${prefix}favicon.ico?v=term3">
    <link rel="apple-touch-icon" href="${prefix}assets/apple-touch-icon.png?v=term3">
    <link rel="stylesheet" href="${prefix}assets/styles.css?v=tools4">
    <script type="application/ld+json">
${jsonLdSafe}
    </script>
</head>`;
}

function renderHeader(active, prefix = '') {
  const links = [
    ['/', 'nav.rankings', 'Rankings', 'rankings'],
    ['models.html', 'nav.models', 'Models', 'models'],
    ['open-source.html', 'nav.oss', 'Open Source', 'oss'],
    ['tools.html', 'nav.tools', 'Tools', 'tools'],
    ['news.html', 'nav.news', 'AI News', 'news'],
  ];
  const nav = links
    .map(([href, key, label, id]) => {
      const activeAttr = id === active ? ' class="active" aria-current="page"' : '';
      return `                <a href="${prefix}${href}"${activeAttr} data-i18n="${key}">${label}</a>`;
    })
    .join('\n');
  return `    <header class="site-header">
        <div class="container header-inner">
            <div class="logo"><a class="logo-home" href="${prefix}" aria-label="Back to LightCone home" data-i18n-aria="nav.homeAria"><img src="${prefix}assets/logo.svg?v=term3" alt="LightCone logo" width="36" height="36" style="vertical-align:middle"> <span class="brand">LightCone</span></a></div>
            <nav class="site-nav" aria-label="Page navigation">
${nav}
            </nav>
            <div class="controls">
                <button id="langToggle" class="btn lang-toggle" type="button" aria-label="Switch to Chinese" title="Switch to Chinese">ZH</button>
                <button id="themeToggle" class="btn theme-toggle" type="button" aria-label="Switch to dark theme" title="Switch to dark theme">☾</button>
            </div>
        </div>
    </header>`;
}

function renderFooter(prefix = '') {
  return `    <footer class="site-footer">
        <div class="container">
            <p><span data-i18n="footer.index">© 2026 LightCone · Sources: OpenRouter, Hugging Face</span> · <a href="${prefix || '/'}" data-i18n="nav.rankings">Rankings</a> · <a href="${prefix}models.html" data-i18n="nav.models">Models</a> · <a href="${prefix}models-directory.html" data-i18n="footer.directory">Model Directory</a> · <a href="${prefix}tools.html" data-i18n="nav.tools">Tools</a> · <a href="${prefix}news.html" data-i18n="nav.news">AI News</a> · <span data-i18n="footer.contact">Contact</span>: <a href="mailto:yangf.code@gmail.com">yangf.code@gmail.com</a> · <a href="${prefix}llms.txt">llms.txt</a></p>
        </div>
    </footer>
    <script src="${prefix}assets/i18n.js?v=en12" defer></script>
    <script src="${prefix}assets/compare-store.js?v=tools1" defer></script>
    <script src="${prefix}assets/compare-actions.js?v=tools1" defer></script>
    <script src="${prefix}assets/page.js?v=tools1" defer></script>`;
}

function wrapPage({
  titleEn,
  titleZh,
  descEn,
  descZh,
  canonical,
  keywords,
  jsonLd,
  prefix = '',
  active = 'tools',
  body,
  extraScripts = '',
}) {
  return `<!DOCTYPE html>
<html lang="en" data-title-en="${esc(titleEn)}" data-title-zh="${esc(titleZh)}" data-desc-en="${esc(descEn)}" data-desc-zh="${esc(descZh)}">
${renderHead({ titleEn, titleZh, descEn, descZh, canonical, keywords, jsonLd, prefix })}
<body>
    <!-- Google Tag Manager (noscript) -->
    <noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-MFF6LK3V"
    height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
    <!-- End Google Tag Manager (noscript) -->
${renderHeader(active, prefix)}

    <main class="container page-main">
${body}
    </main>

${renderFooter(prefix)}
${extraScripts}
</body>
</html>
`;
}

const LANDING_PAGES = [
  {
    key: 'coding',
    use: 'coding',
    file: 'best-llm-for-coding.html',
    titleBaseEn: 'Best LLM for Coding',
    titleBaseZh: '最适合编程的 LLM',
    descEn:
      'The best AI models for coding ranked by Artificial Analysis Coding Agent Index, intelligence, pricing, context window, and OpenRouter usage.',
    descZh:
      '按 Artificial Analysis 编程代理指数、智能指数、价格、上下文窗口与 OpenRouter 用量排序的最佳编程 LLM。',
    keywordsEn:
      'best llm for coding, best ai for coding, best coding model, ai coding model, claude vs gpt for coding, coding llm leaderboard',
    keywordsZh: '最适合编程的 LLM, AI 编程模型, 编程模型排行榜, best llm for coding',
    faq: (top) => [
      {
        q: 'What is the best LLM for coding right now?',
        a: `Based on the latest LightCone data, ${top.name} ranks first with an AA Coding Agent Index of ${fmtScore(top.benchmarks?.codingAgentIndex)} and an AA Intelligence Index of ${fmtScore(top.benchmarks?.intelligenceIndex)}.`,
        qZh: '现在最适合编程的 LLM 是哪个？',
        aZh: `根据最新 LightCone 数据，${top.name} 排名第一，AA 编程代理指数为 ${fmtScore(top.benchmarks?.codingAgentIndex)}，AA 智能指数为 ${fmtScore(top.benchmarks?.intelligenceIndex)}。`,
      },
      {
        q: 'How is this coding model ranking calculated?',
        a: 'Models are sorted by codingAgentIndex, then intelligenceIndex, then OpenRouter usage. Models with missing benchmarks rank below models with scores.',
        qZh: '这个编程模型排名是如何计算的？',
        aZh: '模型依次按 codingAgentIndex、intelligenceIndex 与 OpenRouter 用量排序；缺少评分的模型排在已有评分的模型之后。',
      },
    ],
  },
  {
    key: 'reasoning',
    use: 'reasoning',
    file: 'best-llm-for-reasoning.html',
    titleBaseEn: 'Best LLM for Reasoning',
    titleBaseZh: '最适合推理的 LLM',
    descEn:
      'Top AI models for reasoning and complex tasks ranked by Artificial Analysis Intelligence Index, coding index, pricing, and context.',
    descZh: '按 Artificial Analysis 智能指数、编程指数、价格与上下文排序的最佳推理 LLM 与复杂任务模型。',
    keywordsEn:
      'best llm for reasoning, best reasoning model, best ai for math, ai intelligence index, llm benchmark ranking',
    keywordsZh: '最适合推理的 LLM, 推理模型排行榜, AI 智能指数, best llm for reasoning',
    faq: (top) => [
      {
        q: 'Which LLM has the highest reasoning score?',
        a: `In the latest LightCone dataset, ${top.name} leads with an Artificial Analysis Intelligence Index of ${fmtScore(top.benchmarks?.intelligenceIndex)}.`,
        qZh: '哪个 LLM 的推理评分最高？',
        aZh: `在最新 LightCone 数据中，${top.name} 以 ${fmtScore(top.benchmarks?.intelligenceIndex)} 的 Artificial Analysis 智能指数领先。`,
      },
      {
        q: 'Is intelligence index the only factor for reasoning models?',
        a: 'No. Cost, context window, latency, tool support, and task-specific performance also matter. Use the selector and cost calculator to weigh trade-offs.',
        qZh: '智能指数是选择推理模型的唯一标准吗？',
        aZh: '不是。价格、上下文窗口、延迟、工具调用与具体任务表现同样重要，可以结合选型器与成本计算器综合权衡。',
      },
    ],
  },
  {
    key: 'openSource',
    use: 'openSource',
    file: 'best-open-source-llm.html',
    titleBaseEn: 'Best Open-Source LLM',
    titleBaseZh: '最佳开源 LLM',
    descEn:
      'Best open-weights LLMs ranked by Artificial Analysis intelligence and coding indices, OpenRouter usage, context window, and price.',
    descZh: '按 Artificial Analysis 智能与编程指数、OpenRouter 用量、上下文与价格排序的最佳开源权重 LLM。',
    keywordsEn:
      'best open source llm, best open weights model, open source ai model, open llm ranking, self hosted llm',
    keywordsZh: '最佳开源 LLM, 开源大模型排行榜, 开源权重模型, best open source llm',
    faq: (top) => [
      {
        q: 'What is the best open-source LLM right now?',
        a: `According to the latest data, ${top.name} is the top open-weights model in this ranking with an AA Intelligence Index of ${fmtScore(top.benchmarks?.intelligenceIndex)}.`,
        qZh: '现在最好的开源 LLM 是哪个？',
        aZh: `根据最新数据，${top.name} 是本榜单排名第一的开源权重模型，AA 智能指数为 ${fmtScore(top.benchmarks?.intelligenceIndex)}。`,
      },
      {
        q: 'Are open-weights models free to use?',
        a: 'Open weights means the model weights are available, but hosted API access can still have usage pricing. Check each model pricing page and your hosting setup.',
        qZh: '开源权重模型可以免费使用吗？',
        aZh: '开源权重表示模型权重可用，但托管 API 仍可能按用量收费。请查看对应模型的价格页面以及你的部署方式。',
      },
    ],
  },
  {
    key: 'longContext',
    use: 'longContext',
    file: 'best-long-context-llm.html',
    titleBaseEn: 'Best Long-Context LLM',
    titleBaseZh: '最佳长上下文 LLM',
    descEn:
      'LLMs with the largest context windows, ranked by context length, intelligence, pricing, and usage. Compare 1M+ token models.',
    descZh: '按上下文长度、智能指数、价格与用量排序的大上下文 LLM，对比 1M+ token 模型。',
    keywordsEn:
      'best long context llm, largest context window, 1m context ai model, long context model, token context window',
    keywordsZh: '最佳长上下文 LLM, 最大上下文窗口, 1M 上下文模型, best long context llm',
    faq: (top) => [
      {
        q: 'Which LLM has the largest context window?',
        a: `The current leader is ${top.name} with a context window of ${fmtTokens(top.contextLength)} tokens.`,
        qZh: '哪个 LLM 的上下文窗口最大？',
        aZh: `当前排名第一的是 ${top.name}，上下文窗口为 ${fmtTokens(top.contextLength)} tokens。`,
      },
      {
        q: 'Does a larger context window always cost more?',
        a: 'Not necessarily. Pricing varies by provider and model. Long prompts consume more input tokens, so use the cost calculator with your actual prompt size.',
        qZh: '上下文窗口越大，费用一定越高吗？',
        aZh: '不一定，不同提供商与模型的定价不同。长提示词会消耗更多输入 tokens，建议使用成本计算器按实际提示长度估算。',
      },
    ],
  },
];

function renderLandingPage(def, dataset, models, slugMap, modelSet) {
  const pool = models.filter((model) => modelSet.has(model.id) && isCanonicalCandidate(model));
  const ranked = sortByUse(pool, def.use).slice(0, 15);
  const top = ranked[0];
  const year = (dataset.updatedAt || '').slice(0, 4) || String(new Date().getFullYear());
  const date = fmtDate(dataset.updatedAt);
  const titleEn = `${def.titleBaseEn} (${year}) - Top Models Ranked | LightCone`;
  const titleZh = `${def.titleBaseZh}（${year}）- 模型排行榜 | LightCone`;
  const descEn = `${def.descEn} Top pick: ${top.name}. Updated ${date}.`;
  const descZh = `${def.descZh} 首选：${top.name}。数据更新于 ${date}。`;
  const canonical = `https://lightcone.store/${def.file}`;
  const topPriceEn = `${fmtPrice(top.pricing.inputPerM)}/1M input, ${fmtPrice(top.pricing.outputPerM)}/1M output`;
  const topPriceZh = `输入 ${fmtPrice(top.pricing.inputPerM)}/1M，输出 ${fmtPrice(top.pricing.outputPerM)}/1M`;
  const introEn = `Data updated ${date}. The top recommendation in this ranking is ${top.name} from ${top.provider}, priced at ${topPriceEn} with a ${fmtTokens(top.contextLength)} token context window. Use the table below to compare pricing, context, and capability scores across the top 15 models, or open the interactive selector to filter by your own requirements.`;
  const introZh = `数据更新于 ${date}。本榜单首选 ${top.name}（${top.provider}），价格为${topPriceZh}，上下文窗口 ${fmtTokens(top.contextLength)} tokens。你可以通过下方表格对比前 15 个模型的价格、上下文与能力评分，也可以打开交互式选型器按需求筛选。`;
  const faq = def.faq(top);

  const rows = ranked
    .map((model, index) => {
      const anchor = modelAnchor(model, slugMap, '', 'model-name');
      return `<tr>
          <td class="price">${index + 1}</td>
          <td>${anchor}<div class="model-id">${esc(model.id)}</div></td>
          <td>${esc(model.provider)}</td>
          <td class="price">${esc(fmtPrice(model.pricing.inputPerM))}</td>
          <td class="price">${esc(fmtPrice(model.pricing.outputPerM))}</td>
          <td>${esc(fmtTokens(model.contextLength))}</td>
          <td>${esc(fmtScore(model.benchmarks?.codingAgentIndex))}</td>
          <td>${esc(fmtScore(model.benchmarks?.intelligenceIndex))}</td>
          <td>${tagsHtml(model)}</td>
          <td><button type="button" class="row-btn compare-toggle" data-compare-id="${esc(model.id)}">Compare</button></td>
        </tr>`;
    })
    .join('\n');

  const faqLd = {
    '@type': 'FAQPage',
    mainEntity: faq.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  };

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': 'https://lightcone.store/#website',
        'name': 'LightCone AI 模型索引',
        'url': 'https://lightcone.store/',
        'inLanguage': ['en', 'zh-CN'],
      },
      {
        '@type': 'CollectionPage',
        name: titleEn,
        description: descEn,
        url: canonical,
        inLanguage: ['en', 'zh-CN'],
        isPartOf: { '@id': 'https://lightcone.store/#website' },
        publisher: { '@type': 'Organization', name: 'LightCone', url: 'https://lightcone.store/' },
      },
      faqLd,
    ],
  };

  const body = `        <nav class="breadcrumbs" aria-label="Breadcrumb">
            <a href="./" data-i18n="nav.home">Home</a><span>/</span><a href="tools.html" data-i18n="nav.tools">Tools</a><span>/</span><span>${esc(def.titleBaseEn)}</span>
        </nav>

        <section class="panel tool-hero">
            <div class="hero-eyebrow"><span class="pulse-dot"></span> <span data-i18n="tools.eyebrow">AI TOOLKIT</span></div>
            <h1 class="hero-title" ${biAttrs(def.titleBaseEn, def.titleBaseZh)}>${esc(def.titleBaseEn)}</h1>
            <p class="section-hint" ${biAttrs(introEn, introZh)}>${esc(introEn)}</p>
            <p class="section-hint" ${biAttrs(`Data updated ${date}`, `数据更新于 ${date}`)}>Data updated ${esc(date)}</p>
            <div class="model-actions">
                <a class="btn" href="best-llm.html?use=${encodeURIComponent(def.use)}" data-i18n="landing.viewSelector">Open interactive selector →</a>
                <a class="btn" href="llm-cost-calculator.html" data-i18n="landing.cta.cost">Estimate your API cost →</a>
                <a class="btn" href="models.html#compare" data-i18n="landing.compareModels">Compare models side by side →</a>
                <a class="btn" data-compare-view hidden href="models.html#compare">View comparison (0)</a>
            </div>
        </section>

        <section class="panel">
            <div class="section-head"><h2 data-i18n="landing.topPick">Top recommendation</h2></div>
            <div class="detail-grid">
                <div class="detail-item"><span class="detail-label" data-i18n="best.table.model">Model</span><span class="detail-value">${modelAnchor(top, slugMap, '')}</span></div>
                <div class="detail-item"><span class="detail-label" data-i18n="best.table.provider">Provider</span><span class="detail-value">${esc(top.provider)}</span></div>
                <div class="detail-item"><span class="detail-label" data-i18n="best.table.input">Input / 1M</span><span class="detail-value">${esc(fmtPrice(top.pricing.inputPerM))}</span></div>
                <div class="detail-item"><span class="detail-label" data-i18n="best.table.output">Output / 1M</span><span class="detail-value">${esc(fmtPrice(top.pricing.outputPerM))}</span></div>
                <div class="detail-item"><span class="detail-label" data-i18n="best.table.context">Context</span><span class="detail-value">${esc(fmtTokens(top.contextLength))} tokens</span></div>
                <div class="detail-item"><span class="detail-label" data-i18n="best.table.coding">Coding</span><span class="detail-value">${esc(fmtScore(top.benchmarks?.codingAgentIndex))}</span></div>
                <div class="detail-item"><span class="detail-label" data-i18n="best.table.intelligence">Intelligence</span><span class="detail-value">${esc(fmtScore(top.benchmarks?.intelligenceIndex))}</span></div>
                <div class="detail-item"><span class="detail-label" data-i18n="best.metric.usage">Usage</span><span class="detail-value">${top.usage ? `${esc(fmtTokens(top.usage.tokens))} tokens` : '—'}</span></div>
            </div>
            <div class="tag-row">${tagsHtml(top)}</div>
        </section>

        <section class="panel">
            <div class="section-head"><h2 ${biAttrs(`Top 15 models: ${def.titleBaseEn}`, `前 15 名：${def.titleBaseZh}`)}>Top 15 models: ${esc(def.titleBaseEn)}</h2></div>
            <div class="table-wrap">
                <table class="models-table">
                    <thead>
                        <tr>
                            <th data-i18n="best.table.rank">Rank</th>
                            <th data-i18n="best.table.model">Model</th>
                            <th data-i18n="best.table.provider">Provider</th>
                            <th data-i18n="best.table.input">Input / 1M</th>
                            <th data-i18n="best.table.output">Output / 1M</th>
                            <th data-i18n="best.table.context">Context</th>
                            <th data-i18n="best.table.coding">Coding</th>
                            <th data-i18n="best.table.intelligence">Intelligence</th>
                            <th data-i18n="best.table.tags">Tags</th>
                            <th data-i18n="best.table.compare">Compare</th>
                        </tr>
                    </thead>
                    <tbody>
${rows}
                    </tbody>
                </table>
            </div>
        </section>

        <section class="panel">
            <div class="section-head"><h2 data-i18n="landing.faq.title">FAQ</h2></div>
            <div class="faq-list">
                ${faq.map((item) => `<div class="faq-item"><h3 ${biAttrs(item.q, item.qZh)}>${esc(item.q)}</h3><p ${biAttrs(item.a, item.aZh)}>${esc(item.a)}</p></div>`).join('\n')}
            </div>
        </section>`;

  const html = wrapPage({
    titleEn,
    titleZh,
    descEn,
    descZh,
    canonical,
    keywords: `${def.keywordsEn}, ${def.keywordsZh}`,
    jsonLd,
    prefix: '',
    active: 'tools',
    body,
  });
  return { html, manifest: { path: `/${def.file}`, priority: '0.8', type: 'best-landing', key: def.key } };
}

function renderFreePage(dataset, models, slugMap) {
  const freeModels = sortByUse(models, 'free');
  const top = freeModels[0];
  const date = fmtDate(dataset.updatedAt);
  const titleEn = 'Free LLM API & Best Free AI Models (2027) | LightCone';
  const titleZh = '免费 LLM API 与最佳免费 AI 模型（2027）| LightCone';
  const descEn = `Browse ${freeModels.length} AI models with free input and output pricing on OpenRouter, ranked by usage. Includes context windows, capabilities, and links to details. Updated ${date}.`;
  const descZh = `查看 OpenRouter 上 ${freeModels.length} 个输入价与输出价均为 0 的免费 AI 模型，按用量排序，包含上下文、能力与详情链接。更新于 ${date}。`;
  const canonical = 'https://lightcone.store/free-llm-api.html';
  const introEn = `This page tracks models listed with $0 input and $0 output pricing in OpenRouter's public model list, sorted by recent OpenRouter usage. ${top ? `The top free model by usage is ${top.name} with a ${fmtTokens(top.contextLength)} token context window.` : ''} Free model availability, rate limits, and terms can change; always verify with the provider.`;
  const introZh = `本页追踪 OpenRouter 公开模型列表中输入价与输出价均为 $0 的模型，按近期 OpenRouter 用量排序。${top ? `当前用量最高的免费模型是 ${top.name}，上下文窗口 ${fmtTokens(top.contextLength)} tokens。` : ''} 免费模型的可用性、限流规则与条款可能变化，请以提供商说明为准。`;
  const faq = [
    {
      q: 'What is the best free LLM API right now?',
      a: top
        ? `${top.name} leads by OpenRouter usage among models with $0 input and output pricing, with a ${fmtTokens(top.contextLength)} token context window.`
        : 'No free models are currently listed.',
      qZh: '目前最好的免费 LLM API 是哪个？',
      aZh: top
        ? `在输入价与输出价均为 $0 的模型中，${top.name} 的 OpenRouter 用量最高，上下文窗口为 ${fmtTokens(top.contextLength)} tokens。`
        : '当前没有列出免费模型。',
    },
    {
      q: 'Are these free LLM APIs really free?',
      a: 'These models currently show $0 input and $0 output pricing on OpenRouter. Availability, rate limits, context limits, and provider terms may vary and can change at any time.',
      qZh: '这些免费 LLM API 真的完全免费吗？',
      aZh: '这些模型目前在 OpenRouter 上显示输入价与输出价均为 $0，但可用性、限流、上下文限制与提供商条款可能随时变化。',
    },
    {
      q: 'How often is the free model list updated?',
      a: `LightCone refreshes its model data automatically through GitHub Actions. This page was last generated from data updated ${date}.`,
      qZh: '免费模型列表多久更新一次？',
      aZh: `LightCone 通过 GitHub Actions 自动刷新模型数据。本页基于更新于 ${date} 的数据生成。`,
    },
  ];

  const rows = freeModels
    .map((model, index) => {
      const usageEn = model.usage
        ? `${fmtTokens(model.usage.tokens)} tokens · ${fmtCount(model.usage.requests)} requests`
        : 'No usage data';
      const usageZh = model.usage
        ? `${fmtTokens(model.usage.tokens)} tokens · ${fmtCount(model.usage.requests)} 请求`
        : '暂无用量数据';
      return `<tr>
          <td class="price">${index + 1}</td>
          <td>${modelAnchor(model, slugMap, '', 'model-name')}<div class="model-id">${esc(model.id)}</div></td>
          <td>${esc(model.provider)}</td>
          <td>${esc(fmtTokens(model.contextLength))}</td>
          <td>${esc((model.inputModalities || []).join(', ') || '—')}</td>
          <td>${tagsHtml(model, { includeFree: false })}</td>
          <td ${biAttrs(usageEn, usageZh)}>${esc(usageEn)}</td>
          <td><button type="button" class="row-btn compare-toggle" data-compare-id="${esc(model.id)}">Compare</button></td>
        </tr>`;
    })
    .join('\n');

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': 'https://lightcone.store/#website',
        'name': 'LightCone AI 模型索引',
        'url': 'https://lightcone.store/',
        'inLanguage': ['en', 'zh-CN'],
      },
      {
        '@type': 'CollectionPage',
        name: titleEn,
        description: descEn,
        url: canonical,
        inLanguage: ['en', 'zh-CN'],
        isPartOf: { '@id': 'https://lightcone.store/#website' },
        publisher: { '@type': 'Organization', name: 'LightCone', url: 'https://lightcone.store/' },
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

  const body = `        <nav class="breadcrumbs" aria-label="Breadcrumb">
            <a href="./" data-i18n="nav.home">Home</a><span>/</span><a href="tools.html" data-i18n="nav.tools">Tools</a><span>/</span><span data-i18n="free.title">Free LLM API &amp; Best Free AI Models</span>
        </nav>

        <section class="panel tool-hero">
            <div class="hero-eyebrow"><span class="pulse-dot"></span> <span data-i18n="free.eyebrow">FREE MODELS</span></div>
            <h1 class="hero-title" data-i18n="free.title">Free LLM API &amp; Best Free AI Models</h1>
            <p class="section-hint" data-i18n="free.hint">Models currently listed with zero input and output price on OpenRouter, ranked by usage. Always verify provider rate limits and terms.</p>
            <p class="section-hint" ${biAttrs(introEn, introZh)}>${esc(introEn)}</p>
            <div class="model-actions">
                <a class="btn" href="best-llm.html?use=free" data-i18n="landing.viewSelector">Open interactive selector →</a>
                <a class="btn" href="models.html?free=1#models" data-i18n="landing.compareModels">Compare models side by side →</a>
                <a class="btn" href="llm-cost-calculator.html" data-i18n="landing.cta.cost">Estimate your API cost →</a>
                <a class="btn" data-compare-view hidden href="models.html#compare">View comparison (0)</a>
            </div>
        </section>

        <section class="panel">
            <div class="section-head"><h2 data-i18n="tools.free.title">Free LLM API Tracker</h2><span class="section-meta" ${biAttrs(`${freeModels.length} free models`, `${freeModels.length} 个免费模型`)}>${freeModels.length} free models</span></div>
            <div class="table-wrap">
                <table class="models-table">
                    <thead>
                        <tr>
                            <th data-i18n="best.table.rank">Rank</th>
                            <th data-i18n="best.table.model">Model</th>
                            <th data-i18n="best.table.provider">Provider</th>
                            <th data-i18n="best.table.context">Context</th>
                            <th data-i18n="model.detail.inputModalities">Input modalities</th>
                            <th data-i18n="best.table.tags">Tags</th>
                            <th data-i18n="table.usage">Usage</th>
                            <th data-i18n="best.table.compare">Compare</th>
                        </tr>
                    </thead>
                    <tbody>
${rows}
                    </tbody>
                </table>
            </div>
            <p class="section-hint" data-i18n="free.note">Data refreshed automatically. Free model availability, rate limits, and terms can change without notice.</p>
        </section>

        <section class="panel">
            <div class="section-head"><h2 data-i18n="free.faq.title">Free LLM API FAQ</h2></div>
            <div class="faq-list">
                ${faq.map((item) => `<div class="faq-item"><h3 ${biAttrs(item.q, item.qZh)}>${esc(item.q)}</h3><p ${biAttrs(item.a, item.aZh)}>${esc(item.a)}</p></div>`).join('\n')}
            </div>
        </section>`;

  return {
    html: wrapPage({
      titleEn,
      titleZh,
      descEn,
      descZh,
      canonical,
      keywords:
        'free llm api, free ai models, openrouter free models, free ai api, free llm, best free llm, free openai api alternative',
      jsonLd,
      prefix: '',
      active: 'tools',
      body,
    }),
    freeCount: freeModels.length,
  };
}

const VRAM_PRESETS = [
  { key: '7b', labelEn: '7B dense (Qwen-style)', params: 7.6, layers: 28, kvHeads: 4, headDim: 128 },
  { key: '8b', labelEn: '8B dense (Llama-style)', params: 8, layers: 32, kvHeads: 8, headDim: 128 },
  { key: '14b', labelEn: '14B dense', params: 14.7, layers: 48, kvHeads: 8, headDim: 128 },
  { key: '32b', labelEn: '32B dense', params: 32.5, layers: 64, kvHeads: 8, headDim: 128 },
  { key: '70b', labelEn: '70B dense (Llama 3.3-style)', params: 70, layers: 80, kvHeads: 8, headDim: 128 },
  { key: '405b', labelEn: '405B dense (Llama 3.1-style)', params: 405, layers: 126, kvHeads: 8, headDim: 128 },
];
const VRAM_QUANTS = [
  { key: 'fp16', bytes: 2 },
  { key: 'fp8', bytes: 1 },
  { key: 'q6', bytes: 0.8 },
  { key: 'q5', bytes: 0.68 },
  { key: 'q4', bytes: 0.56 },
  { key: 'q3', bytes: 0.43 },
  { key: 'q2', bytes: 0.3 },
];
const VRAM_GUIDE_TIERS = [8, 12, 16, 24, 32, 48, 80];

function fmtGB(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
  return `${value.toFixed(value < 10 ? 2 : 1)} GB`;
}

function vramEstimate({ params, layers, kvHeads, headDim, quantBytes, context, kvBytes = 2, overhead = 1 }) {
  const weights = params * quantBytes;
  const kvPerToken = (2 * layers * kvHeads * headDim * kvBytes) / 1e9;
  const kvCache = kvPerToken * context;
  const total = weights + kvCache + overhead;
  return { weights, kvPerToken, kvCache, overhead, total };
}

function renderDirectoryPage(dataset, models, slugMap) {
  const sorted = [...models].sort(
    (a, b) => a.provider.localeCompare(b.provider) || a.name.localeCompare(b.name),
  );
  const providers = [...new Set(sorted.map((model) => model.provider))].sort((a, b) => a.localeCompare(b));
  const date = fmtDate(dataset.updatedAt);
  const titleEn = 'All AI Models Directory - Pricing, Context & Providers | LightCone';
  const titleZh = '全部 AI 模型目录 - 价格、上下文与提供商 | LightCone';
  const descEn = `Browse all ${sorted.length} AI models in the LightCone index grouped by provider, with API pricing, context windows, modalities, and capability tags. Updated ${date}.`;
  const descZh = `按提供商浏览 LightCone 索引中的全部 ${sorted.length} 个 AI 模型，包含 API 价格、上下文窗口、模态与能力标签。更新于 ${date}。`;
  const canonical = 'https://lightcone.store/models-directory.html';
  const providerOptions = providers
    .map((provider) => `<option value="${esc(provider)}">${esc(provider)}</option>`)
    .join('\n');

  const rows = sorted
    .map((model) => {
      const slug = slugMap.get(model.id);
      const modelHref = slug
        ? `models/${slug}.html`
        : `models.html?q=${encodeURIComponent(model.id)}#models`;
      const search = `${model.name} ${model.id} ${model.provider}`.toLowerCase();
      return `<tr data-directory-row data-search="${esc(search)}" data-provider="${esc(model.provider)}" data-open="${model.isOpenWeights ? '1' : '0'}" data-free="${isFree(model) ? '1' : '0'}">
          <td data-label="${esc(T_LABELS.model)}"><a class="model-name" href="${esc(modelHref)}">${esc(model.name)}</a><div class="model-id">${esc(model.id)}</div><div class="model-id"><a href="${esc(model.url)}" target="_blank" rel="noopener">OpenRouter ↗</a></div></td>
          <td data-label="${esc(T_LABELS.provider)}">${esc(model.provider)}</td>
          <td data-label="${esc(T_LABELS.context)}">${esc(fmtTokens(model.contextLength))}</td>
          <td data-label="${esc(T_LABELS.input)}" class="price">${esc(fmtPrice(model.pricing.inputPerM))}</td>
          <td data-label="${esc(T_LABELS.output)}" class="price">${esc(fmtPrice(model.pricing.outputPerM))}</td>
          <td data-label="${esc(T_LABELS.tags)}">${tagsHtml(model)}</td>
          <td data-label="${esc(T_LABELS.compare)}"><button type="button" class="row-btn compare-toggle" data-compare-id="${esc(model.id)}">Compare</button></td>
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
          { '@type': 'ListItem', position: 2, name: 'Tools', item: 'https://lightcone.store/tools.html' },
          { '@type': 'ListItem', position: 3, name: 'Model Directory', item: canonical },
        ],
      },
      {
        '@type': 'CollectionPage',
        name: titleEn,
        description: descEn,
        url: canonical,
        inLanguage: ['en', 'zh-CN'],
        isPartOf: { '@type': 'WebSite', name: 'LightCone', url: 'https://lightcone.store/' },
        publisher: { '@type': 'Organization', name: 'LightCone', url: 'https://lightcone.store/' },
      },
    ],
  };

  const body = `        <nav class="breadcrumbs" aria-label="Breadcrumb">
            <a href="./" data-i18n="nav.home">Home</a><span>/</span><a href="tools.html" data-i18n="nav.tools">Tools</a><span>/</span><span data-i18n="directory.title">All AI Models Directory</span>
        </nav>

        <section class="panel tool-hero">
            <div class="hero-eyebrow"><span class="pulse-dot"></span> <span data-i18n="directory.eyebrow">MODEL DIRECTORY</span></div>
            <h1 class="hero-title" data-i18n="directory.title">All AI Models Directory</h1>
            <p class="section-hint" data-i18n="directory.hint">Browse every model in the LightCone index grouped by provider. Search or filter to find pricing, context, and capability details.</p>
            <div class="model-actions">
                <a class="btn" href="models.html" data-i18n="landing.compareModels">Compare models side by side →</a>
                <a class="btn" href="best-llm.html" data-i18n="landing.viewSelector">Open interactive selector →</a>
                <a class="btn" href="llm-cost-calculator.html" data-i18n="landing.cta.cost">Estimate your API cost →</a>
            </div>
        </section>

        <section class="panel">
            <div class="section-head"><h2 data-i18n="directory.title">All AI Models Directory</h2><span id="directoryCount" class="section-meta" ${biAttrs(`${sorted.length} models`, `共 ${sorted.length} 个模型`)}>${sorted.length} models</span></div>
            <div class="best-controls">
                <input id="directorySearch" class="search-input" type="search" style="max-width:340px" placeholder="Search model, ID, or provider…" data-i18n-placeholder="directory.searchPlaceholder">
                <select id="directoryProvider" class="select" aria-label="Provider">
                    <option value="all" data-i18n="directory.allProviders">All providers</option>
${providerOptions}
                </select>
                <label class="checkbox"><input id="directoryOpen" type="checkbox"> <span data-i18n="filter.open">Open weights</span></label>
                <label class="checkbox"><input id="directoryFree" type="checkbox"> <span data-i18n="filter.free">Free</span></label>
            </div>
            <div id="directoryEmpty" class="empty-item" hidden data-i18n="directory.empty">No matching models.</div>
            <div class="table-wrap" style="margin-top:12px">
                <table class="models-table">
                    <thead>
                        <tr>
                            <th data-i18n="best.table.model">Model</th>
                            <th data-i18n="best.table.provider">Provider</th>
                            <th data-i18n="best.table.context">Context</th>
                            <th data-i18n="best.table.input">Input / 1M</th>
                            <th data-i18n="best.table.output">Output / 1M</th>
                            <th data-i18n="best.table.tags">Tags</th>
                            <th data-i18n="best.table.compare">Compare</th>
                        </tr>
                    </thead>
                    <tbody>
${rows}
                    </tbody>
                </table>
            </div>
        </section>`;

  return {
    html: wrapPage({
      titleEn,
      titleZh,
      descEn,
      descZh,
      canonical,
      keywords:
        'all ai models, ai model directory, llm directory, ai model list, model pricing list, openrouter models list, llm providers, ai model index',
      jsonLd,
      prefix: '',
      active: 'tools',
      body,
      extraScripts: '    <script src="assets/models-directory.js?v=tools1" defer></script>',
    }),
    manifest: { path: '/models-directory.html', priority: '0.8', type: 'directory' },
  };
}

const T_LABELS = {
  model: 'Model',
  provider: 'Provider',
  context: 'Context',
  input: 'Input / 1M',
  output: 'Output / 1M',
  tags: 'Tags',
  compare: 'Compare',
};

function renderVramGuidePage(tier, dataset) {
  const base8 = VRAM_PRESETS.find((item) => item.key === '8b');
  const base70 = VRAM_PRESETS.find((item) => item.key === '70b');
  const q4 = VRAM_QUANTS.find((item) => item.key === 'q4').bytes;
  const context = 8192;
  const est8 = vramEstimate({ ...base8, quantBytes: q4, context });
  const est70 = vramEstimate({ ...base70, quantBytes: q4, context });
  const titleEn = `Can I Run an LLM on ${tier}GB VRAM? Model & Quantization Guide | LightCone`;
  const titleZh = `${tier}GB 显存能运行什么 LLM？模型规模与量化指南 | LightCone`;
  const descEn = `See which local LLM sizes and quantization levels fit in ${tier}GB of GPU VRAM at an 8K context. Includes 7B/8B/14B/32B/70B estimates, max context, and FAQ.`;
  const descZh = `查看 ${tier}GB GPU 显存、8K 上下文下可运行的本地 LLM 规模与量化配置，包含 7B/8B/14B/32B/70B 估算、最大上下文与常见问题。`;
  const canonical = `https://lightcone.store/can-i-run-llm-on-${tier}gb-vram.html`;
  const fits8 = est8.total <= tier;
  const fits70 = est70.total <= tier;
  const maxCtx8 = tier - est8.weights - est8.overhead > 0
    ? Math.floor((tier - est8.weights - est8.overhead) / est8.kvPerToken)
    : 0;

  const presetRows = VRAM_PRESETS.map((preset) => {
    const est = vramEstimate({ ...preset, quantBytes: q4, context });
    const maxContext =
      tier - est.weights - est.overhead > 0
        ? Math.floor((tier - est.weights - est.overhead) / est.kvPerToken)
        : 0;
    const fits = est.total <= tier;
    return `<tr>
          <td data-label="${T_LABELS.model}"><span data-i18n="local.preset.${preset.key}">${esc(preset.labelEn)}</span></td>
          <td data-label="Required VRAM" class="price">${esc(fmtGB(est.total))}</td>
          <td data-label="Max context">${maxContext > 0 ? `${esc(fmtTokens(maxContext))} tokens` : '—'}</td>
          <td data-label="Status"><span class="tag ${fits ? 'fit' : 'no-fit'}" data-i18n="${fits ? 'vramGuide.fits' : 'vramGuide.noFit'}">${fits ? 'Fits' : 'Too small'}</span></td>
      </tr>`;
  }).join('\n');

  const quantRows = VRAM_QUANTS.map((quant) => {
    const est = vramEstimate({ ...base8, quantBytes: quant.bytes, context });
    const fits = est.total <= tier;
    return `<tr>
          <td data-label="Quantization"><span data-i18n="local.quant.${quant.key}">${quant.key}</span></td>
          <td data-label="Required VRAM" class="price">${esc(fmtGB(est.total))}</td>
          <td data-label="Status"><span class="tag ${fits ? 'fit' : 'no-fit'}" data-i18n="${fits ? 'vramGuide.fits' : 'vramGuide.noFit'}">${fits ? 'Fits' : 'Too small'}</span></td>
      </tr>`;
  }).join('\n');

  const introEn = `With ${tier} GB of GPU VRAM, an 8B dense model at Q4_K_M and an 8K context is estimated to need ${fmtGB(est8.total)} including 1 GB runtime overhead, so it ${fits8 ? 'fits' : 'does not fit'} in ${tier} GB. A 70B dense model at the same settings is estimated at ${fmtGB(est70.total)} and ${fits70 ? 'fits' : 'does not fit'}. Use the interactive calculator for exact model architectures, quantization levels, concurrency, and context lengths.`;
  const introZh = `在 ${tier} GB GPU 显存下，8B 稠密模型使用 Q4_K_M 量化、8K 上下文时预计需要 ${fmtGB(est8.total)}（含 1 GB 运行时开销），${fits8 ? '可以运行' : '无法舒适运行'}；70B 稠密模型在相同设置下预计需要 ${fmtGB(est70.total)}，${fits70 ? '可以运行' : '无法运行'}。你可以使用交互式计算器调整具体架构、量化精度、并发与上下文长度。`;

  const faq = [
    {
      q: `Can I run a 70B model on ${tier}GB VRAM?`,
      a: fits70
        ? `Yes, a 70B dense model at Q4_K_M with an 8K context is estimated at ${fmtGB(est70.total)} including 1 GB overhead, which fits in ${tier} GB. Longer context or higher concurrency may need more memory.`
        : `Not comfortably at Q4_K_M with an 8K context: the estimate is ${fmtGB(est70.total)} including 1 GB overhead, above ${tier} GB. Use a smaller model, lower quantization/context, or more VRAM.`,
      qZh: `${tier}GB 显存能运行 70B 模型吗？`,
      aZh: fits70
        ? `可以。70B 稠密模型在 Q4_K_M 量化、8K 上下文下预计需要 ${fmtGB(est70.total)}（含 1 GB 开销），可放入 ${tier} GB 显存。更长上下文或更高并发可能需要更多显存。`
        : `在 Q4_K_M 量化、8K 上下文下无法舒适运行：预计需要 ${fmtGB(est70.total)}（含 1 GB 开销），超过 ${tier} GB。需要更小模型、更低量化/上下文或更多显存。`,
    },
    {
      q: `How much VRAM does an 8B model need?`,
      a: `A typical 8B dense model at Q4_K_M with an 8K context is estimated at ${fmtGB(est8.total)} including 1 GB overhead, and it ${fits8 ? 'fits' : 'does not fit'} in ${tier} GB.`,
      qZh: `8B 模型需要多少显存？`,
      aZh: `典型 8B 稠密模型在 Q4_K_M 量化、8K 上下文下预计需要 ${fmtGB(est8.total)}（含 1 GB 开销），在 ${tier} GB 显存下${fits8 ? '可以运行' : '无法运行'}。`,
    },
    {
      q: `What context length can I use with 8B Q4 in ${tier}GB VRAM?`,
      a: maxCtx8 > 0
        ? `For an 8B dense model at Q4_K_M, ${tier} GB leaves room for roughly ${fmtTokens(maxCtx8)} tokens at concurrency 1, including 1 GB runtime overhead.`
        : `An 8B dense model at Q4_K_M with 1 GB runtime overhead does not fit in ${tier} GB in this estimate.`,
      qZh: `在 ${tier}GB 显存下，8B Q4 模型最大能用多长上下文？`,
      aZh: maxCtx8 > 0
        ? `对于 8B 稠密模型（Q4_K_M），${tier} GB 显存、并发为 1 时预计可支持约 ${fmtTokens(maxCtx8)} tokens 上下文（含 1 GB 运行时开销）。`
        : `按当前估算，8B 稠密模型（Q4_K_M）加上 1 GB 运行时开销无法放入 ${tier} GB 显存。`,
    },
  ];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://lightcone.store/' },
          { '@type': 'ListItem', position: 2, name: 'Tools', item: 'https://lightcone.store/tools.html' },
          { '@type': 'ListItem', position: 3, name: `Can I run an LLM on ${tier}GB VRAM?`, item: canonical },
        ],
      },
      {
        '@type': 'WebPage',
        name: titleEn,
        description: descEn,
        url: canonical,
        inLanguage: ['en', 'zh-CN'],
        isPartOf: { '@type': 'WebSite', name: 'LightCone', url: 'https://lightcone.store/' },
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

  const body = `        <nav class="breadcrumbs" aria-label="Breadcrumb">
            <a href="./" data-i18n="nav.home">Home</a><span>/</span><a href="tools.html" data-i18n="nav.tools">Tools</a><span>/</span><a href="vram-calculator.html" data-i18n="local.title">Local LLM VRAM Calculator</a><span>/</span><span>${tier} GB VRAM</span>
        </nav>

        <section class="panel tool-hero">
            <div class="hero-eyebrow"><span class="pulse-dot"></span> <span data-i18n="vramGuide.eyebrow">VRAM GUIDE</span></div>
            <h1 class="hero-title" ${biAttrs(`Can I Run an LLM on ${tier}GB VRAM?`, `${tier}GB 显存能运行什么 LLM？`)}>Can I Run an LLM on ${tier}GB VRAM?</h1>
            <p class="section-hint" ${biAttrs(introEn, introZh)}>${esc(introEn)}</p>
            <div class="model-actions">
                <a class="btn" href="vram-calculator.html" data-i18n="vramGuide.cta.calculator">Open VRAM calculator →</a>
                <a class="btn" href="best-open-source-llm.html" data-i18n="tools.landing.oss">Best Open-Source LLM</a>
                <a class="btn" href="models-directory.html" data-i18n="model.related.directory">All Models Directory</a>
            </div>
        </section>

        <section class="panel">
            <div class="section-head"><h2 data-i18n="vramGuide.table.required">Required VRAM (Q4_K_M, 8K context)</h2></div>
            <div class="table-wrap">
                <table class="models-table">
                    <thead>
                        <tr>
                            <th data-i18n="vramGuide.table.model">Architecture / model size</th>
                            <th data-i18n="vramGuide.table.required">Required VRAM (Q4_K_M, 8K context)</th>
                            <th ${biAttrs(`Max context in ${tier} GB`, `${tier} GB 显存下最大上下文`)}>Max context in ${tier} GB</th>
                            <th data-i18n="vramGuide.table.status">Status</th>
                        </tr>
                    </thead>
                    <tbody>
${presetRows}
                    </tbody>
                </table>
            </div>
        </section>

        <section class="panel">
            <div class="section-head"><h2 data-i18n="vramGuide.quant.title">8B model by quantization (8K context)</h2></div>
            <div class="table-wrap">
                <table class="models-table">
                    <thead>
                        <tr>
                            <th data-i18n="vramGuide.quant.quant">Quantization</th>
                            <th data-i18n="vramGuide.quant.vram">Required VRAM</th>
                            <th ${biAttrs(`Fits in ${tier} GB`, `${tier} GB 是否可运行`)}>Fits in ${tier} GB</th>
                        </tr>
                    </thead>
                    <tbody>
${quantRows}
                    </tbody>
                </table>
            </div>
        </section>

        <section class="panel">
            <div class="section-head"><h2 data-i18n="vramGuide.faq.title">FAQ</h2></div>
            <div class="faq-list">
                ${faq.map((item) => `<div class="faq-item"><h3 ${biAttrs(item.q, item.qZh)}>${esc(item.q)}</h3><p ${biAttrs(item.a, item.aZh)}>${esc(item.a)}</p></div>`).join('\n')}
            </div>
        </section>`;

  return {
    html: wrapPage({
      titleEn,
      titleZh,
      descEn,
      descZh,
      canonical,
      keywords: `can i run llm on ${tier}gb vram, ${tier}gb vram llm, ${tier}gb vram ai model, local llm vram, vram calculator, run llm locally`,
      jsonLd,
      prefix: '',
      active: 'tools',
      body,
    }),
    manifest: {
      path: `/can-i-run-llm-on-${tier}gb-vram.html`,
      priority: '0.8',
      type: 'vram-guide',
      tier,
    },
  };
}

function selectCompareModels(dataset, byId) {
  const scores = new Map();
  const weights = { usage: 1.2, coding: 1.0, intelligence: 1.0, longContext: 0.35, lowPrice: 0.25 };
  for (const [key, weight] of Object.entries(weights)) {
    const ids = dataset.rankings?.[key] || [];
    let rank = 0;
    for (const id of ids) {
      const model = byId.get(id);
      if (!model || !isCanonicalCandidate(model)) continue;
      scores.set(id, (scores.get(id) || 0) + weight / Math.sqrt(rank + 1));
      rank += 1;
      if (rank >= 30) break;
    }
  }
  const sorted = [...scores.entries()].sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
  );
  const selected = [];
  const providerCounts = new Map();
  for (const [id] of sorted) {
    const model = byId.get(id);
    if (!model) continue;
    const count = providerCounts.get(model.provider) || 0;
    if (count >= 1) continue;
    selected.push(model);
    providerCounts.set(model.provider, count + 1);
    if (selected.length >= MAX_COMPARE_MODELS) break;
  }
  return selected;
}

function compareHref(a, b) {
  return `models.html?compare=${encodeURIComponent(a.id)},${encodeURIComponent(b.id)}#compare`;
}

function renderComparePage(a, b, dataset, slugMap) {
  const slugA = slugMap.get(a.id) || slugify(a.id);
  const slugB = slugMap.get(b.id) || slugify(b.id);
  const fileSlug = `${slugA}-vs-${slugB}`;
  const canonical = `https://lightcone.store/compare/${fileSlug}.html`;
  const titleEn = `${a.name} vs ${b.name}: Pricing, Context Window & Benchmarks | LightCone`;
  const titleZh = `${a.name} 对比 ${b.name}：价格、上下文窗口与能力评分 | LightCone`;
  const descEn = `${a.name} vs ${b.name}: compare API pricing (${fmtPrice(a.pricing.inputPerM)}/1M input, ${fmtPrice(a.pricing.outputPerM)}/1M output vs ${fmtPrice(b.pricing.inputPerM)}/1M input, ${fmtPrice(b.pricing.outputPerM)}/1M output), context windows (${fmtTokens(a.contextLength)} vs ${fmtTokens(b.contextLength)}), benchmarks, and cost examples.`;
  const descZh = `${a.name} 对比 ${b.name}：比较 API 价格（输入 ${fmtPrice(a.pricing.inputPerM)}/1M、输出 ${fmtPrice(a.pricing.outputPerM)}/1M 对比 输入 ${fmtPrice(b.pricing.inputPerM)}/1M、输出 ${fmtPrice(b.pricing.outputPerM)}/1M）、上下文窗口（${fmtTokens(a.contextLength)} 对比 ${fmtTokens(b.contextLength)}）、能力评分与成本示例。`;
  const openA = modelLink(a, slugMap, '../');
  const openB = modelLink(b, slugMap, '../');

  const cheaper = (a.pricing.blendedPerM ?? Infinity) <= (b.pricing.blendedPerM ?? Infinity) ? a : b;
  const pricier = cheaper === a ? b : a;
  const scoreA = codingValue(a) >= 0 ? codingValue(a) : intelligenceValue(a);
  const scoreB = codingValue(b) >= 0 ? codingValue(b) : intelligenceValue(b);
  const stronger = scoreA >= scoreB ? a : b;
  const weaker = stronger === a ? b : a;
  const contextWinner = (a.contextLength ?? 0) >= (b.contextLength ?? 0) ? a : b;
  const contextOther = contextWinner === a ? b : a;
  const scoreLabel = codingValue(stronger) >= 0 ? 'AA Coding Agent Index' : 'AA Intelligence Index';
  const scoreLabelZh = codingValue(stronger) >= 0 ? 'AA 编程代理指数' : 'AA 智能指数';
  const strongScore = codingValue(stronger) >= 0 ? codingValue(stronger) : intelligenceValue(stronger);
  const weakScore = codingValue(weaker) >= 0 ? codingValue(weaker) : intelligenceValue(weaker);
  const openSentenceEn = a.isOpenWeights && !b.isOpenWeights
    ? `${a.name} is listed with open weights, while ${b.name} is not.`
    : b.isOpenWeights && !a.isOpenWeights
      ? `${b.name} is listed with open weights, while ${a.name} is not.`
      : a.isOpenWeights && b.isOpenWeights
        ? 'Both models are listed with open weights.'
        : 'Neither model is listed with open weights.';
  const openSentenceZh = a.isOpenWeights && !b.isOpenWeights
    ? `${a.name} 为开源权重模型，${b.name} 不是。`
    : b.isOpenWeights && !a.isOpenWeights
      ? `${b.name} 为开源权重模型，${a.name} 不是。`
      : a.isOpenWeights && b.isOpenWeights
        ? '两个模型均为开源权重模型。'
        : '两个模型均不是开源权重模型。';
  const verdictEn = `On list pricing, ${cheaper.name} has the lower blended price (${fmtPrice(cheaper.pricing.blendedPerM)} vs ${fmtPrice(pricier.pricing.blendedPerM)} per 1M tokens). ${stronger.name} has the higher ${scoreLabel} (${fmtScore(strongScore)} vs ${fmtScore(weakScore)}). ${contextWinner.name} supports a larger context window (${fmtTokens(contextWinner.contextLength)} vs ${fmtTokens(contextOther.contextLength)} tokens). ${openSentenceEn}`;
  const verdictZh = `从标价看，${cheaper.name} 的混合价更低（${fmtPrice(cheaper.pricing.blendedPerM)} 对比 ${fmtPrice(pricier.pricing.blendedPerM)} / 1M tokens）。${stronger.name} 的${scoreLabelZh}更高（${fmtScore(strongScore)} 对比 ${fmtScore(weakScore)}）。${contextWinner.name} 支持更大的上下文窗口（${fmtTokens(contextWinner.contextLength)} 对比 ${fmtTokens(contextOther.contextLength)} tokens）。${openSentenceZh}`;

  const faq = [
    {
      q: `Which is cheaper, ${a.name} or ${b.name}?`,
      a: `${cheaper.name} has the lower blended price at ${fmtPrice(cheaper.pricing.blendedPerM)} per 1M tokens, compared with ${fmtPrice(pricier.pricing.blendedPerM)} for ${pricier.name}. Input pricing is ${fmtPrice(a.pricing.inputPerM)} for ${a.name} and ${fmtPrice(b.pricing.inputPerM)} for ${b.name} per 1M tokens.`,
      qZh: `${a.name} 和 ${b.name} 哪个更便宜？`,
      aZh: `${cheaper.name} 的混合价更低，为 ${fmtPrice(cheaper.pricing.blendedPerM)} / 1M tokens；${pricier.name} 为 ${fmtPrice(pricier.pricing.blendedPerM)} / 1M tokens。输入价分别为 ${fmtPrice(a.pricing.inputPerM)}（${a.name}）与 ${fmtPrice(b.pricing.inputPerM)}（${b.name}）/ 1M tokens。`,
    },
    {
      q: `Which has a larger context window, ${a.name} or ${b.name}?`,
      a: `${contextWinner.name} supports ${fmtTokens(contextWinner.contextLength)} tokens, compared with ${fmtTokens(contextOther.contextLength)} tokens for ${contextOther.name}.`,
      qZh: `${a.name} 和 ${b.name} 哪个上下文窗口更大？`,
      aZh: `${contextWinner.name} 支持 ${fmtTokens(contextWinner.contextLength)} tokens，${contextOther.name} 支持 ${fmtTokens(contextOther.contextLength)} tokens。`,
    },
    {
      q: `Which is better for coding, ${a.name} or ${b.name}?`,
      a: `${stronger.name} ranks higher by the ${scoreLabel} (${fmtScore(strongScore)} vs ${fmtScore(weakScore)}). Pricing is ${fmtPrice(stronger.pricing.blendedPerM)} per 1M blended tokens for ${stronger.name} and ${fmtPrice(weaker.pricing.blendedPerM)} for ${weaker.name}.`,
      qZh: `编程方面 ${a.name} 和 ${b.name} 哪个更强？`,
      aZh: `按${scoreLabelZh}，${stronger.name} 更高（${fmtScore(strongScore)} 对比 ${fmtScore(weakScore)}）。${stronger.name} 的混合价为 ${fmtPrice(stronger.pricing.blendedPerM)} / 1M tokens，${weaker.name} 为 ${fmtPrice(weaker.pricing.blendedPerM)} / 1M tokens。`,
    },
  ];

  const yesNo = (flag) =>
    flag
      ? '<span data-i18n="common.yes">Yes</span>'
      : '<span data-i18n="common.no">No</span>';
  const usageCell = (model) => {
    const en = model.usage
      ? `${fmtTokens(model.usage.tokens)} tokens · ${fmtCount(model.usage.requests)} requests`
      : 'No usage data';
    const zh = model.usage
      ? `${fmtTokens(model.usage.tokens)} tokens · ${fmtCount(model.usage.requests)} 请求`
      : '暂无用量数据';
    return `<td ${biAttrs(en, zh)}>${esc(en)}</td>`;
  };

  const metricRows = [
    ['compare.metric.inputPrice', 'Input / 1M', `<td class="price">${esc(fmtPrice(a.pricing.inputPerM))}</td>`, `<td class="price">${esc(fmtPrice(b.pricing.inputPerM))}</td>`],
    ['compare.metric.outputPrice', 'Output / 1M', `<td class="price">${esc(fmtPrice(a.pricing.outputPerM))}</td>`, `<td class="price">${esc(fmtPrice(b.pricing.outputPerM))}</td>`],
    ['compare.metric.blendedPrice', 'Blended / 1M', `<td class="price">${esc(fmtPrice(a.pricing.blendedPerM))}</td>`, `<td class="price">${esc(fmtPrice(b.pricing.blendedPerM))}</td>`],
    ['compare.metric.context', 'Context', `<td>${esc(fmtTokens(a.contextLength))} tokens</td>`, `<td>${esc(fmtTokens(b.contextLength))} tokens</td>`],
    ['model.detail.maxOutput', 'Max output', `<td>${typeof a.maxOutput === 'number' ? `${esc(fmtTokens(a.maxOutput))} tokens` : '—'}</td>`, `<td>${typeof b.maxOutput === 'number' ? `${esc(fmtTokens(b.maxOutput))} tokens` : '—'}</td>`],
    ['compare.metric.intelligence', 'AA Intelligence', `<td>${esc(fmtScore(a.benchmarks?.intelligenceIndex))}</td>`, `<td>${esc(fmtScore(b.benchmarks?.intelligenceIndex))}</td>`],
    ['compare.metric.coding', 'AA Coding Agent', `<td>${esc(fmtScore(a.benchmarks?.codingAgentIndex))}</td>`, `<td>${esc(fmtScore(b.benchmarks?.codingAgentIndex))}</td>`],
    ['compare.metric.modalities', 'Input modalities', `<td>${esc((a.inputModalities || []).join(', ') || '—')}</td>`, `<td>${esc((b.inputModalities || []).join(', ') || '—')}</td>`],
    ['model.detail.openWeights', 'Open weights', `<td>${yesNo(a.isOpenWeights)}</td>`, `<td>${yesNo(b.isOpenWeights)}</td>`],
    ['model.detail.toolCalling', 'Tool calling', `<td>${yesNo(a.supportsTools)}</td>`, `<td>${yesNo(b.supportsTools)}</td>`],
    ['model.detail.reasoning', 'Reasoning', `<td>${yesNo(a.supportsReasoning)}</td>`, `<td>${yesNo(b.supportsReasoning)}</td>`],
    ['model.detail.releaseDate', 'Release date', `<td>${esc(fmtDate(a.created))}</td>`, `<td>${esc(fmtDate(b.created))}</td>`],
  ];
  const rowsHtml = metricRows
    .map(
      ([key, label, aCell, bCell]) =>
        `<tr><td data-i18n="${key}">${esc(label)}</td>${aCell}${bCell}</tr>`,
    )
    .join('\n');

  const exampleCost = (model) => model.pricing.inputPerM + model.pricing.outputPerM * 0.2;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://lightcone.store/' },
          { '@type': 'ListItem', position: 2, name: 'Tools', item: 'https://lightcone.store/tools.html' },
          { '@type': 'ListItem', position: 3, name: `${a.name} vs ${b.name}`, item: canonical },
        ],
      },
      {
        '@type': 'WebPage',
        name: titleEn,
        description: descEn,
        url: canonical,
        inLanguage: ['en', 'zh-CN'],
        isPartOf: { '@type': 'WebSite', name: 'LightCone', url: 'https://lightcone.store/' },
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

  const body = `        <nav class="breadcrumbs" aria-label="Breadcrumb">
            <a href="../" data-i18n="nav.home">Home</a><span>/</span><a href="../tools.html" data-i18n="nav.tools">Tools</a><span>/</span><a href="../compare-models.html" data-i18n="comparePage.backAll">All model comparisons</a><span>/</span><span>${esc(a.name)} vs ${esc(b.name)}</span>
        </nav>

        <section class="panel tool-hero">
            <div class="hero-eyebrow"><span class="pulse-dot"></span> <span data-i18n="comparePage.eyebrow">MODEL COMPARISON</span></div>
            <h1 class="hero-title">${esc(a.name)} vs ${esc(b.name)}</h1>
            <p class="section-hint" ${biAttrs(descEn, descZh)}>${esc(descEn)}</p>
            <div class="model-actions">
                <a class="btn" href="${esc(openA.href)}"${openA.external ? ' target="_blank" rel="noopener"' : ''} data-i18n="comparePage.detailsA">View details</a>
                <a class="btn" href="${esc(openB.href)}"${openB.external ? ' target="_blank" rel="noopener"' : ''} data-i18n="comparePage.detailsA">View details</a>
                <a class="btn" href="../llm-cost-calculator.html" data-i18n="comparePage.openCalculator">Open cost calculator</a>
                <a class="btn" href="${esc(compareHref(a, b).replace('models.html', '../models.html'))}" data-i18n="comparePage.liveCompare">Open live comparison</a>
            </div>
        </section>

        <section class="panel">
            <div class="section-head"><h2 data-i18n="comparePage.headToHead">Head-to-head comparison</h2></div>
            <div class="table-wrap">
                <table class="models-table detail-table">
                    <thead><tr><th data-i18n="comparePage.metric">Metric</th><th>${modelAnchor(a, slugMap, '../')}</th><th>${modelAnchor(b, slugMap, '../')}</th></tr></thead>
                    <tbody>
${rowsHtml}
                    </tbody>
                </table>
            </div>
        </section>

        <section class="panel">
            <div class="section-head"><h2 data-i18n="comparePage.costComparison">Cost comparison</h2></div>
            <p class="section-hint" data-i18n="comparePage.costExample">Example cost: 1M input + 0.2M output tokens</p>
            <div class="detail-grid">
                <div class="detail-item"><span class="detail-label">${esc(a.name)}</span><span class="detail-value">${esc(fmtCost(exampleCost(a)))}</span></div>
                <div class="detail-item"><span class="detail-label">${esc(b.name)}</span><span class="detail-value">${esc(fmtCost(exampleCost(b)))}</span></div>
                <div class="detail-item"><span class="detail-label" data-i18n="model.pricing.input">Input tokens</span><span class="detail-value">${esc(fmtPrice(a.pricing.inputPerM))} vs ${esc(fmtPrice(b.pricing.inputPerM))}</span></div>
                <div class="detail-item"><span class="detail-label" data-i18n="model.pricing.output">Output tokens</span><span class="detail-value">${esc(fmtPrice(a.pricing.outputPerM))} vs ${esc(fmtPrice(b.pricing.outputPerM))}</span></div>
            </div>
        </section>

        <section class="panel">
            <div class="section-head"><h2 data-i18n="comparePage.verdict">Which model should you choose?</h2></div>
            <p class="section-hint" ${biAttrs(verdictEn, verdictZh)}>${esc(verdictEn)}</p>
        </section>

        <section class="panel">
            <div class="section-head"><h2 data-i18n="comparePage.faqTitle">FAQ</h2></div>
            <div class="faq-list">
                ${faq.map((item) => `<div class="faq-item"><h3 ${biAttrs(item.q, item.qZh)}>${esc(item.q)}</h3><p ${biAttrs(item.a, item.aZh)}>${esc(item.a)}</p></div>`).join('\n')}
            </div>
        </section>

        <div class="model-actions">
            <a class="btn" href="../compare-models.html" data-i18n="comparePage.backAll">All model comparisons</a>
            <a class="btn" href="../models.html" data-i18n="best.compare">Compare</a>
            <a class="btn" href="../llm-cost-calculator.html" data-i18n="comparePage.openCalculator">Open cost calculator</a>
        </div>`;

  const html = wrapPage({
    titleEn,
    titleZh,
    descEn,
    descZh,
    canonical,
    keywords: `${a.name} vs ${b.name}, ${b.name} vs ${a.name}, ${a.name} pricing, ${b.name} pricing, ${a.name} vs ${b.name} cost, AI model comparison`,
    jsonLd,
    prefix: '../',
    active: 'tools',
    body,
  });
  return {
    html,
    manifest: {
      path: `/compare/${fileSlug}.html`,
      priority: '0.7',
      type: 'compare',
      slug: fileSlug,
      idA: a.id,
      idB: b.id,
      nameA: a.name,
      nameB: b.name,
    },
  };
}

function renderCompareIndexPage(pairs, dataset) {
  const date = fmtDate(dataset.updatedAt);
  const titleEn = 'AI Model Comparisons - Pricing, Context & Benchmarks | LightCone';
  const titleZh = 'AI 模型对比 - 价格、上下文与能力 | LightCone';
  const descEn = `Browse ${pairs.length} head-to-head AI model comparisons covering pricing, context windows, benchmarks, and cost examples. Updated ${date}.`;
  const descZh = `查看 ${pairs.length} 组 AI 模型并排对比，涵盖价格、上下文窗口、能力评分与成本示例。更新于 ${date}。`;
  const canonical = 'https://lightcone.store/compare-models.html';
  const items = pairs
    .map(
      (pair) => `<div class="compare-index-item">
                <a href="compare/${encodeURIComponent(pair.slug)}.html">${esc(pair.nameA)} vs ${esc(pair.nameB)}</a>
                <span data-i18n="comparePage.headToHead">Head-to-head comparison</span>
            </div>`,
    )
    .join('\n');
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': 'https://lightcone.store/#website',
        'name': 'LightCone AI 模型索引',
        'url': 'https://lightcone.store/',
        'inLanguage': ['en', 'zh-CN'],
      },
      {
        '@type': 'CollectionPage',
        name: titleEn,
        description: descEn,
        url: canonical,
        inLanguage: ['en', 'zh-CN'],
        isPartOf: { '@id': 'https://lightcone.store/#website' },
        publisher: { '@type': 'Organization', name: 'LightCone', url: 'https://lightcone.store/' },
      },
    ],
  };
  const body = `        <nav class="breadcrumbs" aria-label="Breadcrumb">
            <a href="./" data-i18n="nav.home">Home</a><span>/</span><a href="tools.html" data-i18n="nav.tools">Tools</a><span>/</span><span data-i18n="compareIndex.title">AI Model Comparisons</span>
        </nav>

        <section class="panel tool-hero">
            <div class="hero-eyebrow"><span class="pulse-dot"></span> <span data-i18n="compareIndex.eyebrow">COMPARE MODELS</span></div>
            <h1 class="hero-title" data-i18n="compareIndex.title">AI Model Comparisons</h1>
            <p class="section-hint" data-i18n="compareIndex.hint">Popular head-to-head comparisons generated from live pricing, context, and benchmark data. Open any pair for a full breakdown.</p>
            <div class="model-actions">
                <a class="btn" href="models.html#compare" data-i18n="compareIndex.openTool">Open live comparison tool →</a>
                <a class="btn" href="llm-cost-calculator.html" data-i18n="landing.cta.cost">Estimate your API cost →</a>
                <a class="btn" data-compare-view hidden href="models.html#compare">View comparison (0)</a>
            </div>
        </section>

        <section class="panel">
            <div class="section-head"><h2 data-i18n="tools.compare.title">AI Model Comparisons</h2><span class="section-meta" ${biAttrs(`${pairs.length} comparisons`, `${pairs.length} 组对比`)}>${pairs.length} comparisons</span></div>
            <div class="compare-index-list">
${items}
            </div>
        </section>`;
  return {
    html: wrapPage({
      titleEn,
      titleZh,
      descEn,
      descZh,
      canonical,
      keywords:
        'ai model comparison, llm comparison, claude vs gpt, gpt vs gemini, ai model comparison chart, llm benchmark comparison',
      jsonLd,
      prefix: '',
      active: 'tools',
      body,
    }),
    compareIndex: { path: '/compare-models.html', priority: '0.8', count: pairs.length },
  };
}

async function writeIfChanged(path, content) {
  let existing = null;
  try {
    existing = await readFile(path, 'utf8');
  } catch {
    existing = null;
  }
  if (existing === content) return false;
  await writeFile(`${path}.tmp`, content, 'utf8');
  await rename(`${path}.tmp`, path);
  return true;
}

async function main() {
  const dataset = JSON.parse(await readFile(MODELS_PATH, 'utf8'));
  const models = Array.isArray(dataset.models) ? dataset.models : [];
  if (models.length === 0) throw new Error('No models found in assets/models.json');
  let slugMap = new Map();
  try {
    const manifest = JSON.parse(await readFile(MODEL_MANIFEST_PATH, 'utf8'));
    for (const page of manifest.pages || []) slugMap.set(page.id, page.slug);
  } catch {
    slugMap = new Map();
  }
  const modelSet = new Set(models.map((model) => model.id));
  const byId = new Map(models.map((model) => [model.id, model]));
  const extraPages = [];

  // Best LLM landing pages.
  for (const def of LANDING_PAGES) {
    const { html, manifest } = renderLandingPage(def, dataset, models, slugMap, modelSet);
    await writeIfChanged(`${ROOT}${def.file}`, html);
    extraPages.push(manifest);
  }

  // Free LLM API page.
  const free = renderFreePage(dataset, models, slugMap);
  await writeIfChanged(`${ROOT}free-llm-api.html`, free.html);

  // Model directory page.
  const directory = renderDirectoryPage(dataset, models, slugMap);
  await writeIfChanged(`${ROOT}models-directory.html`, directory.html);
  extraPages.push(directory.manifest);

  // VRAM scenario guide pages.
  for (const tier of VRAM_GUIDE_TIERS) {
    const guide = renderVramGuidePage(tier, dataset);
    await writeIfChanged(`${ROOT}can-i-run-llm-on-${tier}gb-vram.html`, guide.html);
    extraPages.push(guide.manifest);
  }

  // Comparison pages.
  const compareModels = selectCompareModels(dataset, byId);
  await mkdir(COMPARE_DIR, { recursive: true });
  const existingCompareFiles = await readdir(COMPARE_DIR);
  for (const file of existingCompareFiles) {
    if (file.endsWith('.html') || file.endsWith('.tmp')) {
      await unlink(`${COMPARE_DIR}/${file}`).catch(() => {});
    }
  }
  const pairs = [];
  for (let i = 0; i < compareModels.length; i += 1) {
    for (let j = i + 1; j < compareModels.length; j += 1) {
      const a = compareModels[i];
      const b = compareModels[j];
      const { html, manifest } = renderComparePage(a, b, dataset, slugMap);
      await writeIfChanged(`${COMPARE_DIR}/${manifest.slug}.html`, html);
      pairs.push(manifest);
      extraPages.push(manifest);
    }
  }
  pairs.sort((a, b) => a.nameA.localeCompare(b.nameA) || a.nameB.localeCompare(b.nameB));
  const compareIndex = renderCompareIndexPage(pairs, dataset);
  await writeIfChanged(`${ROOT}compare-models.html`, compareIndex.html);

  const manifest = {
    schemaVersion: 1,
    updatedAt: dataset.updatedAt,
    landingPages: extraPages.filter((page) => page.type === 'best-landing'),
    comparePages: pairs,
    compareIndex: compareIndex.compareIndex,
    freePage: { path: '/free-llm-api.html', count: free.freeCount },
    extraPages,
  };
  await writeIfChanged(TOOL_MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(
    `Built ${LANDING_PAGES.length} best-LLM landing pages, free page (${free.freeCount} models), ` +
      `model directory, ${VRAM_GUIDE_TIERS.length} VRAM guides, ` +
      `${pairs.length} comparison pages from ${compareModels.map((m) => m.id).join(', ')}`,
  );
}

main().catch((err) => {
  console.error(err?.stack || err);
  process.exitCode = 1;
});
