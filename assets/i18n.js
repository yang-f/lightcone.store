(function () {
  const LANG_KEY = 'lightcone.lang';

  const STRINGS = {
    'meta.index.title': {
      en: 'AI Model Rankings & LLM Leaderboards 2026 | LightCone',
      zh: 'AI 模型榜单与 LLM 排行榜 2026 | LightCone',
    },
    'meta.index.desc': {
      en: 'Daily updated AI model rankings and LLM leaderboards: Artificial Analysis intelligence and coding indices, OpenRouter usage heat, cheapest API pricing, free models, long context, and newest releases.',
      zh: '每日更新的 AI 模型榜单与 LLM 排行榜：Artificial Analysis 能力与编程指数、OpenRouter 用量热度、低价榜、免费榜、长上下文榜与新模型榜。',
    },
    'meta.models.title': {
      en: 'AI Model Pricing Comparison & LLM API Cost Calculator | LightCone',
      zh: 'AI 模型价格对比与 LLM API 成本计算器 | LightCone',
    },
    'meta.models.desc': {
      en: 'Compare AI model pricing and LLM API costs across 480+ models. Search and filter by provider, modality, price, context window, capability and coding index; compare up to 4 models side by side and estimate token costs.',
      zh: '对比 480+ 个 AI 模型价格与 LLM API 成本：支持搜索、筛选、排序，最多 4 个模型并排对比，并可按 token 用量估算调用成本。',
    },
    'meta.oss.title': {
      en: 'Open Source AI Models Trending - Hugging Face Leaderboard | LightCone',
      zh: '开源 AI 模型趋势 - Hugging Face 排行榜 | LightCone',
    },
    'meta.oss.desc': {
      en: 'Trending open-source AI models from Hugging Face, updated daily. Explore open-weights LLMs by trendingScore, author, likes, downloads, pipeline tag, and recent activity.',
      zh: '每日更新的 Hugging Face 开源 AI 模型趋势榜：按 trendingScore 展示开源权重模型的作者、点赞、下载量、pipeline 标签与更新时间。',
    },
    'meta.news.title': {
      en: 'AI News Today - Daily AI Model Releases, Research & Industry Updates',
      zh: 'AI 新闻 - 每日 AI 行业动态中文摘要 | LightCone',
    },
    'meta.news.desc': {
      en: 'AI news today: daily AI industry updates, AI model releases, OpenAI, Anthropic and Google Gemini news, AI research, open-source AI, and policy news with Chinese summaries and date archive.',
      zh: 'LightCone AI 新闻：每日自动抓取 AI 领域最新动态，由 OpenCode 总结并翻译成中文，提供当日要闻轮播与历史新闻归档。',
    },

    'nav.home': { en: 'Home', zh: '首页' },
    'nav.homeAria': { en: 'Back to LightCone home', zh: '返回 LightCone 首页' },
    'common.yes': { en: 'Yes', zh: '是' },
    'common.no': { en: 'No', zh: '否' },
    'nav.rankings': { en: 'Rankings', zh: '榜单' },
    'nav.models': { en: 'Models', zh: '模型' },
    'nav.oss': { en: 'Open Source', zh: '开源趋势' },
    'nav.news': { en: 'AI News', zh: 'AI 新闻' },

    'lang.switchToZh': { en: 'Switch to Chinese', zh: '切换到中文' },
    'lang.switchToEn': { en: 'Switch to English', zh: '切换到英文' },
    'theme.toLight': { en: 'Switch to light theme', zh: '切换为白色主题' },
    'theme.toDark': { en: 'Switch to dark theme', zh: '切换为黑色主题' },

    'footer.index': { en: '© 2026 LightCone · Sources: OpenRouter, Hugging Face', zh: '© 2026 LightCone · 数据来源：OpenRouter、Hugging Face' },
    'footer.news': { en: '© 2026 LightCone · Sources: public RSS · Chinese summaries by OpenCode', zh: '© 2026 LightCone · 数据来源：公开 RSS · OpenCode 中文摘要' },
    'footer.modelIndex': { en: 'Model Index', zh: '模型索引' },

    'hero.eyebrow': { en: 'LIVE AI MODEL INDEX', zh: '实时 AI 模型索引' },
    'hero.titleAccent': { en: 'AI Model Index', zh: 'AI 模型索引' },
    'hero.tagline': {
      en: 'Inside the light cone is destiny · AI model pricing, context, and usage for developers',
      zh: '光锥之内就是命运 · 开发者 AI 模型的价格、上下文与用量全景',
    },
    'hero.desc': {
      en: 'Automatically updated models, API pricing, context length, and factual rankings.',
      zh: '自动更新最新模型、API 价格、上下文长度与事实榜单。',
    },
    'hero.updated': { en: 'Data updated', zh: '数据更新于' },
    'stat.models': { en: 'Models', zh: '收录模型' },
    'stat.providers': { en: 'Providers', zh: '提供商' },
    'stat.free': { en: 'Free models', zh: '免费模型' },
    'stat.open': { en: 'Open weights', zh: '开源权重' },

    'error.loadFailed': {
      en: 'Failed to load data. Check your connection and retry.',
      zh: '数据加载失败，请检查网络后重试。',
    },
    'error.retry': { en: 'Retry', zh: '重试' },

    'sources.updated': { en: 'Updated {time}', zh: '更新于 {time}' },
    'sources.noHistory': { en: 'No history', zh: '无历史数据' },
    'sources.stale': { en: 'Stale data', zh: '数据陈旧' },
    'sources.staleSummary': { en: 'Stale data · {detail}', zh: '数据陈旧 · {detail}' },
    'sources.staleDetail': { en: '{name} last succeeded {time}', zh: '{name} 上次成功更新 {time}' },
    'sources.never': { en: 'never', zh: '无' },

    'rankings.title': { en: 'AI Model Rankings & Leaderboards', zh: 'AI 模型榜单' },
    'board.usage.label': { en: 'Usage Heat', zh: '用量热度榜' },
    'board.usage.note': {
      en: 'OpenRouter API usage heat; reflects traffic on that platform only, not model capability.',
      zh: '基于 OpenRouter 用量统计的 API 调用热度，仅反映该平台流量，不代表模型能力强弱。',
    },
    'board.intelligence.label': { en: 'Intelligence', zh: '能力榜' },
    'board.intelligence.note': {
      en: 'Artificial Analysis Intelligence Index (via OpenRouter model data). Partial model coverage; not the only standard.',
      zh: 'Artificial Analysis Intelligence Index（来自 OpenRouter 模型数据），仅覆盖部分模型，不是唯一标准。',
    },
    'board.coding.label': { en: 'Coding', zh: '编程榜' },
    'board.coding.note': {
      en: 'Artificial Analysis Coding Agent Index (via OpenRouter model data). Partial model coverage.',
      zh: 'Artificial Analysis Coding Agent Index（来自 OpenRouter 模型数据），仅覆盖部分模型。',
    },
    'board.lowPrice.label': { en: 'Low Price', zh: '低价榜' },
    'board.lowPrice.note': {
      en: 'Sorted by blended price (0.75 × input + 0.25 × output), ascending; free models excluded.',
      zh: '按混合价（0.75 × 输入价 + 0.25 × 输出价）升序，排除免费模型。',
    },
    'board.free.label': { en: 'Free', zh: '免费榜' },
    'board.free.note': {
      en: 'Models with zero input and output price, sorted by OpenRouter usage descending.',
      zh: '输入价与输出价均为 0 的模型，按 OpenRouter 用量降序。',
    },
    'board.longContext.label': { en: 'Long Context', zh: '长上下文榜' },
    'board.longContext.note': { en: 'Sorted by context length, descending.', zh: '按上下文长度降序。' },
    'board.newest.label': { en: 'New Models', zh: '新模型榜' },
    'board.newest.note': {
      en: 'Sorted by model release date listed on OpenRouter, newest first.',
      zh: '按 OpenRouter 收录的模型发布时间降序。',
    },
    'ranking.empty': { en: 'No ranking data.', zh: '暂无榜单数据。' },
    'ranking.metric.noUsage': { en: 'No usage data', zh: '暂无数据' },
    'ranking.metric.usage': { en: '{tokens} tokens · {requests} requests', zh: '{tokens} tokens · {requests} 请求' },
    'ranking.metric.lowPrice': {
      en: 'Blended {blended} / 1M · Input {input} · Output {output}',
      zh: '混合价 {blended} / 1M · 输入 {input} · 输出 {output}',
    },
    'ranking.metric.free': { en: 'Free · {tokens} tokens', zh: '免费 · {tokens} tokens' },
    'ranking.metric.freeNoUsage': { en: 'Free · no usage', zh: '免费 · 暂无用量' },
    'ranking.metric.longContext': { en: '{context} context', zh: '{context} 上下文' },
    'ranking.metric.newest': { en: 'Released {date}', zh: '发布于 {date}' },
    'ranking.metric.intelligence': { en: 'AA Intelligence {score}', zh: 'AA 智能指数 {score}' },
    'ranking.metric.coding': { en: 'AA Coding Agent {score}', zh: 'AA 编程代理指数 {score}' },

    'compare.title': { en: 'AI Model Comparison & Cost Calculator', zh: 'AI 模型对比与成本计算' },
    'compare.selected': { en: 'Selected {n} / {max}', zh: '已选 {n} / {max}' },
    'compare.hint': {
      en: 'Click "+ Compare" in the model table below to add up to 4 models, compare pricing, context, capability indices, and estimate cost.',
      zh: '在下方模型表点击「+ 对比」添加最多 4 个模型，对比价格、上下文、能力指数并估算调用成本。',
    },
    'cost.input': { en: 'Input tokens (M)', zh: '输入 tokens（百万）' },
    'cost.output': { en: 'Output tokens (M)', zh: '输出 tokens（百万）' },
    'cost.formula': {
      en: 'Estimated cost = input tokens × input price + output tokens × output price (USD)',
      zh: '估算成本 = 输入 tokens × 输入价 + 输出 tokens × 输出价（USD）',
    },
    'compare.empty': {
      en: 'No models selected yet. Click "+ Compare" in the model table below to add up to 4.',
      zh: '还没有选择模型。在下方模型表点击「+ 对比」添加，最多 4 个。',
    },
    'compare.remove': { en: 'Remove', zh: '移除' },
    'compare.best': { en: 'Lowest cost', zh: '最低成本' },
    'compare.metric.inputPrice': { en: 'Input / 1M', zh: '输入价 / 1M' },
    'compare.metric.outputPrice': { en: 'Output / 1M', zh: '输出价 / 1M' },
    'compare.metric.blendedPrice': { en: 'Blended / 1M', zh: '混合价 / 1M' },
    'compare.metric.context': { en: 'Context', zh: '上下文' },
    'compare.metric.intelligence': { en: 'AA Intelligence', zh: 'AI 能力指数' },
    'compare.metric.coding': { en: 'AA Coding Agent', zh: '编程能力指数' },
    'compare.metric.modalities': { en: 'Input modalities', zh: '输入模态' },
    'compare.metric.tags': { en: 'Tags', zh: '标签' },
    'compare.costLabel': {
      en: 'Estimated cost (input {in}M / output {out}M)',
      zh: '预估成本（输入 {in}M / 输出 {out}M）',
    },

    'models.title': { en: 'AI Model Pricing Comparison', zh: 'AI 模型价格对比' },
    'models.hint': {
      en: 'Prices in USD / 1M tokens; blended = 0.75 × input + 0.25 × output. Capability indices from Artificial Analysis (partial coverage).',
      zh: '价格单位：USD / 百万 token；混合价 = 0.75 × 输入价 + 0.25 × 输出价。能力指数来自 Artificial Analysis（部分模型有）。',
    },
    'models.searchPlaceholder': { en: 'Search model name, ID, or provider…', zh: '搜索模型名称、ID 或提供商…' },
    'modality.all': { en: 'All modalities', zh: '全部模态' },
    'modality.text': { en: 'Text input', zh: '文本输入' },
    'modality.image': { en: 'Image input', zh: '图像输入' },
    'modality.audio': { en: 'Audio input', zh: '音频输入' },
    'modality.video': { en: 'Video input', zh: '视频输入' },
    'sort.usage': { en: 'Sort by usage heat', zh: '按用量热度排序' },
    'sort.intelligence': { en: 'Sort by AI intelligence', zh: '按 AI 能力指数排序' },
    'sort.coding': { en: 'Sort by coding index', zh: '按编程能力指数排序' },
    'sort.outputPrice': { en: 'Output price: low to high', zh: '按输出价从低到高' },
    'sort.inputPrice': { en: 'Input price: low to high', zh: '按输入价从低到高' },
    'sort.context': { en: 'Context: high to low', zh: '按上下文从大到小' },
    'sort.newest': { en: 'Newest first', zh: '按发布时间从新到旧' },
    'sort.name': { en: 'Sort by name', zh: '按名称排序' },
    'filter.open': { en: 'Open weights', zh: '开源权重' },
    'filter.free': { en: 'Free', zh: '免费' },
    'filter.tools': { en: 'Tool calls', zh: '工具调用' },
    'filter.reasoning': { en: 'Reasoning', zh: '推理' },
    'filter.favOnly': { en: 'Favorites only', zh: '仅看收藏' },
    'results.count': { en: '{n} models', zh: '共 {n} 个模型' },
    'table.model': { en: 'Model', zh: '模型' },
    'table.provider': { en: 'Provider', zh: '提供商' },
    'table.inputPrice': { en: 'Input / 1M', zh: '输入价 / 1M' },
    'table.outputPrice': { en: 'Output / 1M', zh: '输出价 / 1M' },
    'table.context': { en: 'Context', zh: '上下文' },
    'table.capability': { en: 'Capability AI / Coding', zh: '能力 AI / 编程' },
    'table.tags': { en: 'Modalities / Tags', zh: '模态 / 标签' },
    'action.favorite': { en: '☆ Favorite', zh: '☆ 收藏' },
    'action.favorited': { en: '★ Saved', zh: '★ 已收藏' },
    'action.favoriteLabel': { en: 'Favorite {name}', zh: '收藏 {name}' },
    'action.unfavoriteLabel': { en: 'Remove {name} from favorites', zh: '取消收藏 {name}' },
    'action.compare': { en: '+ Compare', zh: '+ 对比' },
    'action.compared': { en: '✓ Compared', zh: '✓ 已选对比' },
    'action.maxCompareTitle': { en: 'Up to 4 models', zh: '最多对比 4 个模型' },
    'action.removeCompareTitle': { en: 'Remove from compare', zh: '移出对比' },
    'action.addCompareTitle': { en: 'Add to compare', zh: '加入对比' },
    'empty.noMatches': {
      en: 'No matching models. Adjust your search or filters.',
      zh: '没有匹配的模型，请调整搜索或筛选条件。',
    },
    'empty.noFavorites': {
      en: 'No favorites yet. Click ☆ Favorite on a model row.',
      zh: '还没有收藏模型，点击模型行里的 ☆ 收藏。',
    },
    'tag.free': { en: 'Free', zh: '免费' },
    'tag.open': { en: 'Open', zh: '开源' },
    'tag.tools': { en: 'Tools', zh: '工具' },
    'tag.reasoning': { en: 'Reasoning', zh: '推理' },
    'tag.openWeights': { en: 'Open weights', zh: '开源权重' },
    'tag.toolCalls': { en: 'Tool calls', zh: '工具调用' },

    'oss.title': { en: 'Open Source AI Models Trending', zh: '开源 AI 模型趋势' },
    'oss.hint': {
      en: 'From the Hugging Face trending board (sorted by trendingScore, descending).',
      zh: '来自 Hugging Face 趋势榜（按 trendingScore 降序）。',
    },
    'oss.meta': {
      en: '{author} · likes {likes} · downloads {downloads}{pipeline} · updated {date}',
      zh: '{author} · 赞 {likes} · 下载 {downloads}{pipeline} · 更新 {date}',
    },
    'oss.empty': { en: 'No open-source trending data.', zh: '暂无开源趋势数据。' },

    'news.title': { en: 'AI News', zh: 'AI 新闻' },
    'news.hint': {
      en: 'Daily AI news; browse historical archives by date.',
      zh: '每日自动抓取 AI 领域新闻；可按日期查看历史归档。',
    },
    'news.meta': { en: '{date} · {count} items · updated {time}', zh: '{date} · 共 {count} 条 · 更新于 {time}' },
    'news.loading': { en: 'Loading…', zh: '加载中…' },
    'news.empty': { en: 'No news data.', zh: '暂无新闻数据。' },
    'news.original': { en: 'Original title: ', zh: '原标题：' },
    'news.readOriginal': { en: 'Read original ↗', zh: '阅读原文 ↗' },
    'news.sourceMeta': { en: 'Source: {source} · Published: {time}', zh: '来源：{source} · 发布：{time}' },
    'news.prev': { en: '‹ Previous', zh: '‹ 上一条' },
    'news.next': { en: 'Next ›', zh: '下一条 ›' },
    'news.sideTitle': { en: "Today's Headlines", zh: '当日要闻' },
    'news.dotLabel': { en: 'View item {n}: {title}', zh: '查看第 {n} 条：{title}' },
    'news.archiveFailed': { en: 'Failed to load archive for this date.', zh: '该日期的归档加载失败。' },
    'news.archiveEmpty': { en: 'No news.', zh: '暂无新闻。' },

    'model.eyebrow': { en: 'MODEL DETAILS', zh: '模型详情' },
    'model.stat.input': { en: 'Input / 1M', zh: '输入 / 1M' },
    'model.stat.output': { en: 'Output / 1M', zh: '输出 / 1M' },
    'model.stat.blended': { en: 'Blended / 1M', zh: '混合价 / 1M' },
    'model.stat.context': { en: 'Context window', zh: '上下文窗口' },
    'model.openRouter': { en: 'Open on OpenRouter ↗', zh: '在 OpenRouter 查看 ↗' },
    'model.costCalculator': { en: 'Open in cost calculator', zh: '打开成本计算器' },
    'model.pricing.title': { en: 'Pricing & Cost', zh: '价格与成本' },
    'model.pricing.item': { en: 'Pricing item', zh: '计价项' },
    'model.pricing.priceUsd': { en: 'Price (USD)', zh: '价格（USD）' },
    'model.pricing.input': { en: 'Input tokens', zh: '输入 tokens' },
    'model.pricing.output': { en: 'Output tokens', zh: '输出 tokens' },
    'model.pricing.blended': { en: 'Blended price', zh: '混合价' },
    'model.pricing.cacheRead': { en: 'Cache read', zh: '缓存读取' },
    'model.cost.input1m': { en: '1M input tokens', zh: '1M 输入 tokens' },
    'model.cost.output1m': { en: '1M output tokens', zh: '1M 输出 tokens' },
    'model.cost.input10m': { en: '10M input tokens', zh: '10M 输入 tokens' },
    'model.cost.output10m': { en: '10M output tokens', zh: '10M 输出 tokens' },
    'model.cost.blendedExample': {
      en: '1M input + 0.2M output (blended example)',
      zh: '1M 输入 + 0.2M 输出（混合示例）',
    },
    'model.details.title': { en: 'Model Details & Capabilities', zh: '模型详情与能力' },
    'model.detail.provider': { en: 'Provider', zh: '提供商' },
    'model.detail.modelId': { en: 'Model ID', zh: '模型 ID' },
    'model.detail.contextWindow': { en: 'Context window', zh: '上下文窗口' },
    'model.detail.maxOutput': { en: 'Max output', zh: '最大输出' },
    'model.detail.inputModalities': { en: 'Input modalities', zh: '输入模态' },
    'model.detail.outputModalities': { en: 'Output modalities', zh: '输出模态' },
    'model.detail.openWeights': { en: 'Open weights', zh: '开源权重' },
    'model.detail.toolCalling': { en: 'Tool calling', zh: '工具调用' },
    'model.detail.reasoning': { en: 'Reasoning', zh: '推理' },
    'model.detail.releaseDate': { en: 'Release date', zh: '发布时间' },
    'model.detail.usage': { en: 'OpenRouter usage', zh: 'OpenRouter 用量' },
    'model.capability.title': { en: 'Capability Scores', zh: '能力评分' },
    'model.capability.hint': {
      en: 'Scores from Artificial Analysis via OpenRouter model data; coverage is partial and not the only standard.',
      zh: '评分来自 OpenRouter 模型数据中的 Artificial Analysis 指标；仅覆盖部分模型，不是唯一标准。',
    },
    'model.capability.intelligence': { en: 'AA Intelligence Index', zh: 'AA 智能指数' },
    'model.capability.coding': { en: 'AA Coding Agent Index', zh: 'AA 编程代理指数' },
    'model.similar.aiCoding': { en: 'AI / Coding', zh: 'AI / 编程' },
    'model.similar.compare': { en: 'Compare', zh: '对比' },
    'model.faq.title': { en: 'FAQ', zh: '常见问题' },

    'category.模型': { en: 'Model', zh: '模型' },
    'category.研究': { en: 'Research', zh: '研究' },
    'category.产品': { en: 'Product', zh: '产品' },
    'category.行业': { en: 'Industry', zh: '行业' },
    'category.政策': { en: 'Policy', zh: '政策' },
    'category.其他': { en: 'Other', zh: '其他' },
  };

  let currentLang = (function () {
    try {
      return localStorage.getItem(LANG_KEY) === 'zh' ? 'zh' : 'en';
    } catch {
      return 'en';
    }
  })();

  function t(key, vars = {}) {
    const entry = STRINGS[key];
    if (!entry) return key;
    const template = entry[currentLang] ?? entry.en ?? key;
    return template.replace(/\{(\w+)\}/g, (_, name) =>
      vars[name] !== undefined ? String(vars[name]) : `{${name}}`,
    );
  }

  function updateLangButton() {
    const btn = document.getElementById('langToggle');
    if (!btn) return;
    const toZh = currentLang === 'en';
    btn.textContent = toZh ? 'ZH' : 'EN';
    const label = t(toZh ? 'lang.switchToZh' : 'lang.switchToEn');
    btn.setAttribute('aria-label', label);
    btn.title = label;
  }

  function applyStatic() {
    document.documentElement.lang = currentLang === 'zh' ? 'zh-CN' : 'en';
    document.documentElement.setAttribute('data-lang', currentLang);
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      el.textContent = t(el.getAttribute('data-i18n'));
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      el.setAttribute('placeholder', t(el.getAttribute('data-i18n-placeholder')));
    });
    document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
      el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria')));
    });
    document.querySelectorAll('[data-i18n-title]').forEach((el) => {
      el.title = t(el.getAttribute('data-i18n-title'));
    });
    document.querySelectorAll('[data-i18n-en], [data-i18n-zh]').forEach((el) => {
      const value =
        currentLang === 'zh'
          ? el.getAttribute('data-i18n-zh') ?? el.getAttribute('data-i18n-en')
          : el.getAttribute('data-i18n-en') ?? el.getAttribute('data-i18n-zh');
      if (value !== null) el.textContent = value;
    });
    updateLangButton();
    const pathname = window.location.pathname;
    const desc = document.querySelector('meta[name="description"]');
    if (/\/models\/[^/]+(\.html)?$/.test(pathname)) {
      const root = document.documentElement;
      const pick = (enAttr, zhAttr) => {
        const en = root.getAttribute(enAttr);
        const zh = root.getAttribute(zhAttr);
        return currentLang === 'zh' ? zh ?? en : en ?? zh;
      };
      const title = pick('data-title-en', 'data-title-zh');
      const description = pick('data-desc-en', 'data-desc-zh');
      if (title) document.title = title;
      if (desc && description) desc.setAttribute('content', description);
      return;
    }
    let metaKey = 'index';
    if (/\/news(\.html)?$/.test(pathname)) metaKey = 'news';
    else if (/\/models(\.html)?$/.test(pathname)) metaKey = 'models';
    else if (/\/open-source(\.html)?$/.test(pathname)) metaKey = 'oss';
    document.title = t(`meta.${metaKey}.title`);
    if (desc) desc.setAttribute('content', t(`meta.${metaKey}.desc`));
  }

  function setLang(lang) {
    currentLang = lang === 'zh' ? 'zh' : 'en';
    try {
      localStorage.setItem(LANG_KEY, currentLang);
    } catch {
      // Ignore storage failures.
    }
    applyStatic();
    document.dispatchEvent(new CustomEvent('lightcone:langchange', { detail: { lang: currentLang } }));
  }

  function toggleLang() {
    setLang(currentLang === 'en' ? 'zh' : 'en');
  }

  function categoryLabel(category) {
    const key = `category.${category}`;
    return STRINGS[key] ? t(key) : category || t('category.其他');
  }

  window.LightConeI18n = {
    t,
    getLang: () => currentLang,
    setLang,
    toggleLang,
    applyStatic,
    categoryLabel,
  };

  applyStatic();
  const langBtn = document.getElementById('langToggle');
  if (langBtn) langBtn.addEventListener('click', toggleLang);
})();
