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

    'nav.tools': { en: 'Tools', zh: '工具' },
    'meta.tools.title': {
      en: 'AI Tools - LLM Selector, Cost Calculator & Free API Tracker | LightCone',
      zh: 'AI 工具 - LLM 选型器、成本计算器与免费 API 追踪 | LightCone',
    },
    'meta.tools.desc': {
      en: 'Free browser-based AI tools from LightCone: best LLM selector, LLM API cost calculator, free LLM API tracker, and side-by-side model comparisons.',
      zh: 'LightCone 免费浏览器 AI 工具：最佳 LLM 选型器、LLM API 成本计算器、免费 LLM API 追踪与模型并排对比。',
    },
    'meta.best.title': {
      en: 'Best LLM Selector - Find the Best AI Model for Your Use Case | LightCone',
      zh: 'AI 模型选型器 - 按场景找到最合适的 LLM | LightCone',
    },
    'meta.best.desc': {
      en: 'Rank AI models for coding, reasoning, long context, free usage, open weights, vision, or lowest API price using live LightCone pricing and benchmark data.',
      zh: '基于 LightCone 实时价格与能力数据，按编程、推理、长上下文、免费、开源权重、视觉或最低价格推荐 AI 模型。',
    },
    'meta.calc.title': {
      en: 'LLM API Cost Calculator & Token Cost Estimator | LightCone',
      zh: 'LLM API 成本计算器与 Token 成本估算 | LightCone',
    },
    'meta.calc.desc': {
      en: 'Estimate tokens from text and calculate daily, monthly, and annual LLM API costs across 480+ models with current pricing.',
      zh: '估算文本 token 数量，并按当前价格计算 480+ 个模型的每日、每月与每年 API 调用成本。',
    },
    'meta.vram.title': {
      en: 'Local LLM VRAM Calculator - How Much VRAM to Run an LLM | LightCone',
      zh: '本地 LLM 显存计算器 - 运行大模型需要多少显存 | LightCone',
    },
    'meta.vram.desc': {
      en: 'Estimate how much GPU VRAM you need to run an open-weights LLM locally. Calculate model weights, KV cache, context length, concurrency, and recommended GPU memory.',
      zh: '估算本地运行开源 LLM 所需的 GPU 显存：计算模型权重、KV 缓存、上下文长度、并发序列与推荐显存。',
    },
    'meta.compareIndex.title': {
      en: 'AI Model Comparisons - Pricing, Context & Benchmarks | LightCone',
      zh: 'AI 模型对比 - 价格、上下文与能力 | LightCone',
    },
    'meta.compareIndex.desc': {
      en: 'Popular head-to-head AI model comparisons covering API pricing, context windows, benchmarks, modalities, and cost examples.',
      zh: '热门 AI 模型并排对比：API 价格、上下文窗口、能力指数、模态与成本示例。',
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
    'footer.contact': { en: 'Contact', zh: '联系' },
    'footer.directory': { en: 'Model Directory', zh: '模型目录' },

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
    'compare.view': { en: 'View comparison ({n})', zh: '查看对比（{n}）' },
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
    'models.directory': { en: 'Browse model directory →', zh: '查看模型目录 →' },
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
    'model.related.title': { en: 'Related tools & rankings', zh: '相关工具与榜单' },
    'model.related.directory': { en: 'All Models Directory', zh: '全部模型目录' },

    'table.usage': { en: 'Usage', zh: '用量' },

    'tools.eyebrow': { en: 'AI TOOLKIT', zh: 'AI 工具箱' },
    'tools.title': { en: 'Developer AI Tools', zh: '开发者 AI 工具' },
    'tools.hint': {
      en: 'Free browser-based tools powered by the LightCone model index. No login required.',
      zh: '基于 LightCone 模型索引的免费浏览器工具，无需登录。',
    },
    'tools.best.title': { en: 'Best LLM Selector', zh: 'AI 模型选型器' },
    'tools.best.desc': {
      en: 'Pick the best model for coding, reasoning, long context, free usage, or open weights in seconds.',
      zh: '按编程、推理、长上下文、免费或开源权重快速筛选最合适的模型。',
    },
    'tools.best.cta': { en: 'Open selector →', zh: '打开选型器 →' },
    'tools.cost.title': { en: 'LLM Cost Calculator', zh: 'LLM 成本计算器' },
    'tools.cost.desc': {
      en: 'Estimate tokens from text and compare monthly API costs across models.',
      zh: '估算文本 token 数并对比不同模型的月度 API 成本。',
    },
    'tools.cost.cta': { en: 'Calculate costs →', zh: '计算成本 →' },
    'tools.free.title': { en: 'Free LLM API Tracker', zh: '免费 LLM API 追踪' },
    'tools.free.desc': {
      en: 'All currently free models on OpenRouter, ranked by usage with context and capability details.',
      zh: '追踪 OpenRouter 上当前所有免费模型，按用量排序并展示上下文与能力信息。',
    },
    'tools.free.cta': { en: 'Browse free models →', zh: '查看免费模型 →' },
    'tools.local.title': { en: 'Local LLM VRAM Calculator', zh: '本地运行 LLM 显存计算器' },
    'tools.local.desc': {
      en: 'Estimate the GPU VRAM needed to run an open-weights LLM locally at a given quantization, context length, and concurrency.',
      zh: '估算在指定量化精度、上下文长度与并发下，本地运行开源 LLM 所需的 GPU 显存。',
    },
    'tools.local.cta': { en: 'Open VRAM calculator →', zh: '打开显存计算器 →' },
    'tools.directory.title': { en: 'All Models Directory', zh: '全部模型目录' },
    'tools.directory.desc': {
      en: 'Browse all 480+ AI models grouped by provider, with search, filters, pricing, context, and direct links.',
      zh: '按提供商浏览全部 480+ 个 AI 模型，支持搜索、筛选、价格、上下文与直达链接。',
    },
    'tools.directory.cta': { en: 'Browse directory →', zh: '查看模型目录 →' },
    'tools.compare.title': { en: 'AI Model Comparisons', zh: 'AI 模型对比' },
    'tools.compare.desc': {
      en: 'Side-by-side pricing, context, and benchmark comparisons for popular model pairs.',
      zh: '热门模型组合的价格、上下文与能力并排对比。',
    },
    'tools.compare.cta': { en: 'Browse comparisons →', zh: '查看模型对比 →' },
    'tools.landing.title': { en: 'Best LLM by Use Case', zh: '按场景推荐 LLM' },
    'tools.landing.coding': { en: 'Best LLM for Coding', zh: '最适合编程的 LLM' },
    'tools.landing.reasoning': { en: 'Best LLM for Reasoning', zh: '最适合推理的 LLM' },
    'tools.landing.oss': { en: 'Best Open-Source LLM', zh: '最佳开源 LLM' },
    'tools.landing.longContext': { en: 'Best Long-Context LLM', zh: '最佳长上下文 LLM' },
    'tools.landing.free': { en: 'Best Free LLM API', zh: '最佳免费 LLM API' },

    'best.eyebrow': { en: 'MODEL SELECTOR', zh: '模型选型' },
    'best.title': { en: 'Best LLM by Use Case', zh: '按场景选择最佳 LLM' },
    'best.hint': {
      en: 'Choose a use case to rank models from the live LightCone dataset. Results link to full model details and side-by-side comparisons.',
      zh: '选择使用场景，实时从 LightCone 数据中排序模型；结果可直达模型详情与并排对比。',
    },
    'best.use.popular': { en: 'Popular', zh: '热门' },
    'best.use.coding': { en: 'Coding', zh: '编程' },
    'best.use.reasoning': { en: 'Reasoning', zh: '推理' },
    'best.use.longContext': { en: 'Long context', zh: '长上下文' },
    'best.use.free': { en: 'Free models', zh: '免费模型' },
    'best.use.openSource': { en: 'Open source', zh: '开源权重' },
    'best.use.vision': { en: 'Vision / image input', zh: '视觉 / 图像输入' },
    'best.use.cheap': { en: 'Cheapest API', zh: '最低价 API' },
    'best.results.title': { en: 'Recommended models', zh: '推荐模型' },
    'best.results.count': { en: '{n} models ranked', zh: '已排序 {n} 个模型' },
    'best.results.empty': { en: 'No models match this use case.', zh: '没有符合条件的模型。' },
    'best.badge.top1': { en: 'Top pick', zh: '首选' },
    'best.badge.top2': { en: 'Runner-up', zh: '次选' },
    'best.badge.top3': { en: 'Third', zh: '第三' },
    'best.metric.context': { en: 'Context', zh: '上下文' },
    'best.metric.price': { en: 'Price / 1M', zh: '价格 / 1M' },
    'best.metric.coding': { en: 'Coding index', zh: '编程指数' },
    'best.metric.intelligence': { en: 'Intelligence', zh: '智能指数' },
    'best.metric.usage': { en: 'Usage', zh: '用量' },
    'best.viewDetails': { en: 'View details →', zh: '查看详情 →' },
    'best.compare': { en: 'Compare', zh: '对比' },
    'best.reason.coding': { en: 'Highest AA Coding Agent Index', zh: 'AA 编程代理指数最高' },
    'best.reason.codingFallback': { en: 'Ranked by coding index, intelligence, and usage', zh: '按编程指数、智能指数与用量排序' },
    'best.reason.reasoning': { en: 'Highest Artificial Analysis Intelligence Index', zh: 'Artificial Analysis 智能指数最高' },
    'best.reason.longContext': { en: 'Largest context window', zh: '上下文窗口最大' },
    'best.reason.free': { en: 'Free input and output pricing, ranked by usage', zh: '输入输出均免费，按用量排序' },
    'best.reason.openSource': { en: 'Open weights, ranked by capability and usage', zh: '开源权重，按能力与用量排序' },
    'best.reason.vision': { en: 'Supports image input, ranked by capability and usage', zh: '支持图像输入，按能力与用量排序' },
    'best.reason.cheap': { en: 'Lowest blended price, excluding free models', zh: '混合价最低，不含免费模型' },
    'best.reason.all': { en: 'Popular models ranked by usage', zh: '热门模型，按用量排序' },
    'best.table.rank': { en: 'Rank', zh: '排名' },
    'best.table.model': { en: 'Model', zh: '模型' },
    'best.table.provider': { en: 'Provider', zh: '提供商' },
    'best.table.input': { en: 'Input / 1M', zh: '输入 / 1M' },
    'best.table.output': { en: 'Output / 1M', zh: '输出 / 1M' },
    'best.table.context': { en: 'Context', zh: '上下文' },
    'best.table.coding': { en: 'Coding', zh: '编程' },
    'best.table.intelligence': { en: 'Intelligence', zh: '智能' },
    'best.table.tags': { en: 'Tags', zh: '标签' },
    'best.table.compare': { en: 'Compare', zh: '对比' },
    'landing.topPick': { en: 'Top recommendation', zh: '首选推荐' },
    'landing.viewSelector': { en: 'Open interactive selector →', zh: '打开交互式选型器 →' },
    'landing.compareModels': { en: 'Compare models side by side →', zh: '并排对比模型 →' },
    'landing.faq.title': { en: 'FAQ', zh: '常见问题' },
    'landing.updated': { en: 'Data updated {date}', zh: '数据更新于 {date}' },
    'landing.cta.cost': { en: 'Estimate your API cost →', zh: '估算 API 成本 →' },

    'calc.eyebrow': { en: 'COST CALCULATOR', zh: '成本计算器' },
    'calc.title': { en: 'LLM API Cost Calculator', zh: 'LLM API 成本计算器' },
    'calc.hint': {
      en: 'Estimate tokens from text, then model your request volume to compare monthly API costs across models.',
      zh: '输入文本可估算 token，再填写调用量，对比不同模型的月度 API 成本。',
    },
    'calc.text.title': { en: 'Token estimator', zh: 'Token 估算' },
    'calc.text.label': { en: 'Paste text to estimate tokens', zh: '粘贴文本估算 token' },
    'calc.text.placeholder': { en: 'Paste a prompt, document, or sample request…', zh: '粘贴提示词、文档或示例请求…' },
    'calc.text.result': { en: 'Estimated tokens: {n}', zh: '预计 tokens：{n}' },
    'calc.text.apply': { en: 'Use as input tokens per request', zh: '设为每次请求的输入 tokens' },
    'calc.text.note': {
      en: 'Estimate is heuristic (CJK characters ≈ 1 token each; other text ≈ 4 characters per token). Fast client-side estimate, not an exact tokenizer.',
      zh: '估算基于启发式规则（中日韩字符约 1 token/字，其他文本约 4 字符/token），仅供参考，不是精确分词。',
    },
    'calc.workload.title': { en: 'Workload', zh: '调用量' },
    'calc.requestsPerDay': { en: 'Requests per day', zh: '每日请求数' },
    'calc.inputTokens': { en: 'Input tokens per request', zh: '每次请求输入 tokens' },
    'calc.outputTokens': { en: 'Output tokens per request', zh: '每次请求输出 tokens' },
    'calc.presets': { en: 'Presets', zh: '场景预设' },
    'calc.preset.chatbot': { en: 'Chatbot', zh: '聊天机器人' },
    'calc.preset.rag': { en: 'RAG / document Q&A', zh: 'RAG / 文档问答' },
    'calc.preset.coding': { en: 'Coding agent', zh: '编程 Agent' },
    'calc.preset.summary': { en: 'Batch summarization', zh: '批量总结' },
    'calc.filters.open': { en: 'Open weights only', zh: '仅开源权重' },
    'calc.filters.tools': { en: 'Tool calling only', zh: '仅工具调用' },
    'calc.searchPlaceholder': { en: 'Search model or provider…', zh: '搜索模型或提供商…' },
    'calc.results.title': { en: 'Monthly cost by model', zh: '各模型月度成本' },
    'calc.results.summary': { en: 'Lowest cost', zh: '最低成本' },
    'calc.results.cheapest': { en: 'Cheapest: {name}', zh: '最低成本：{name}' },
    'calc.results.requestsLabel': { en: 'Requests / 30 days', zh: '30 天请求数' },
    'calc.results.tokensLabel': { en: 'Tokens / 30 days', zh: '30 天 tokens 总量' },
    'calc.results.cheapestLabel': { en: 'Lowest monthly cost', zh: '最低月成本' },
    'calc.results.monthly': { en: 'Monthly', zh: '每月' },
    'calc.results.perRequest': { en: 'Per request', zh: '每次请求' },
    'calc.results.annual': { en: 'Annual', zh: '每年' },
    'calc.results.requests': { en: '{n} requests / 30 days', zh: '30 天 {n} 次请求' },
    'calc.results.tokens': { en: '{in} input · {out} output tokens per request', zh: '每次请求 {in} 输入 · {out} 输出 tokens' },
    'calc.results.count': { en: '{n} models', zh: '共 {n} 个模型' },
    'calc.results.empty': { en: 'No models match the current filters.', zh: '没有符合筛选条件的模型。' },
    'calc.results.note': {
      en: 'Costs are based on list prices in models.json; prices may change. Free models show $0.',
      zh: '成本基于 models.json 中的标价，价格可能变动；免费模型显示为 $0。',
    },
    'calc.table.perRequest': { en: 'Per request', zh: '每次请求' },
    'calc.table.monthly': { en: 'Monthly', zh: '每月' },
    'calc.table.annual': { en: 'Annual', zh: '每年' },

    'free.eyebrow': { en: 'FREE MODELS', zh: '免费模型' },
    'free.title': { en: 'Free LLM API & Best Free AI Models', zh: '免费 LLM API 与最佳免费 AI 模型' },
    'free.hint': {
      en: 'Models currently listed with zero input and output price on OpenRouter, ranked by usage. Always verify provider rate limits and terms.',
      zh: '当前在 OpenRouter 上输入价与输出价均为 0 的模型，按用量排序。请以提供商的实际限流规则与条款为准。',
    },
    'free.stat.count': { en: '{n} free models', zh: '{n} 个免费模型' },
    'free.note': {
      en: 'Data refreshed automatically. Free model availability, rate limits, and terms can change without notice.',
      zh: '数据自动更新。免费模型的可用性、限流规则与条款可能随时变化。',
    },
    'free.faq.title': { en: 'Free LLM API FAQ', zh: '免费 LLM API 常见问题' },

    'comparePage.eyebrow': { en: 'MODEL COMPARISON', zh: '模型对比' },
    'comparePage.headToHead': { en: 'Head-to-head comparison', zh: '正面对比' },
    'comparePage.costComparison': { en: 'Cost comparison', zh: '成本对比' },
    'comparePage.costExample': { en: 'Example cost: 1M input + 0.2M output tokens', zh: '示例成本：1M 输入 + 0.2M 输出 tokens' },
    'comparePage.metric': { en: 'Metric', zh: '指标' },
    'comparePage.verdict': { en: 'Which model should you choose?', zh: '应该如何选择？' },
    'comparePage.openCalculator': { en: 'Open cost calculator', zh: '打开成本计算器' },
    'comparePage.liveCompare': { en: 'Open live comparison', zh: '打开实时对比' },
    'comparePage.detailsA': { en: 'View details', zh: '查看详情' },
    'comparePage.backAll': { en: 'All model comparisons', zh: '全部模型对比' },
    'comparePage.faqTitle': { en: 'FAQ', zh: '常见问题' },

    'compareIndex.eyebrow': { en: 'COMPARE MODELS', zh: '模型对比' },
    'compareIndex.title': { en: 'AI Model Comparisons', zh: 'AI 模型对比' },
    'compareIndex.hint': {
      en: 'Popular head-to-head comparisons generated from live pricing, context, and benchmark data. Open any pair for a full breakdown.',
      zh: '基于实时价格、上下文与能力数据生成的热门模型对比。打开任意组合查看完整对比。',
    },
    'compareIndex.openTool': { en: 'Open live comparison tool →', zh: '打开实时对比工具 →' },
    'compareIndex.pairs': { en: '{n} head-to-head comparisons', zh: '{n} 组模型对比' },

    'local.eyebrow': { en: 'LOCAL LLM CALCULATOR', zh: '本地 LLM 计算器' },
    'local.title': { en: 'Local LLM VRAM Calculator', zh: '本地 LLM 显存计算器' },
    'local.hint': {
      en: 'Estimate GPU memory for local open-weights models: weights, KV cache, context length, concurrency, and runtime overhead.',
      zh: '估算本地运行开源模型所需的 GPU 显存：模型权重、KV 缓存、上下文长度、并发与运行时开销。',
    },
    'local.preset': { en: 'Model architecture preset', zh: '模型架构预设' },
    'local.preset.7b': { en: '7B dense (Qwen-style)', zh: '7B 稠密（Qwen 风格）' },
    'local.preset.8b': { en: '8B dense (Llama-style)', zh: '8B 稠密（Llama 风格）' },
    'local.preset.14b': { en: '14B dense', zh: '14B 稠密' },
    'local.preset.32b': { en: '32B dense', zh: '32B 稠密' },
    'local.preset.70b': { en: '70B dense (Llama 3.3-style)', zh: '70B 稠密（Llama 3.3 风格）' },
    'local.preset.405b': { en: '405B dense (Llama 3.1-style)', zh: '405B 稠密（Llama 3.1 风格）' },
    'local.preset.custom': { en: 'Custom', zh: '自定义' },
    'local.params': { en: 'Parameters (billions)', zh: '参数量（十亿）' },
    'local.quantization': { en: 'Quantization', zh: '量化精度' },
    'local.quant.fp16': { en: 'FP16 / BF16 (16-bit)', zh: 'FP16 / BF16（16 位）' },
    'local.quant.fp8': { en: 'FP8 / INT8 (8-bit)', zh: 'FP8 / INT8（8 位）' },
    'local.quant.q6': { en: 'Q6_K (~6-bit GGUF)', zh: 'Q6_K（约 6 位 GGUF）' },
    'local.quant.q5': { en: 'Q5_K_M (~5-bit GGUF)', zh: 'Q5_K_M（约 5 位 GGUF）' },
    'local.quant.q4': { en: 'Q4_K_M (~4-bit GGUF)', zh: 'Q4_K_M（约 4 位 GGUF）' },
    'local.quant.q3': { en: 'Q3_K_M (~3-bit GGUF)', zh: 'Q3_K_M（约 3 位 GGUF）' },
    'local.quant.q2': { en: 'Q2_K (~2-bit GGUF)', zh: 'Q2_K（约 2 位 GGUF）' },
    'local.context': { en: 'Context length (tokens)', zh: '上下文长度（tokens）' },
    'local.sequences': { en: 'Concurrent sequences', zh: '并发序列数' },
    'local.kvPrecision': { en: 'KV cache precision', zh: 'KV 缓存精度' },
    'local.kv.fp16': { en: 'FP16 (2 bytes)', zh: 'FP16（2 字节）' },
    'local.kv.fp8': { en: 'FP8 (1 byte)', zh: 'FP8（1 字节）' },
    'local.overhead': { en: 'Runtime overhead (GB)', zh: '运行时开销（GB）' },
    'local.advanced': { en: 'Architecture settings', zh: '架构参数' },
    'local.layers': { en: 'Layers', zh: '层数' },
    'local.kvHeads': { en: 'KV heads', zh: 'KV 头数' },
    'local.headDim': { en: 'Head dimension', zh: 'Head 维度' },
    'local.results.title': { en: 'Estimated VRAM', zh: '预计显存' },
    'local.result.weights': { en: 'Model weights', zh: '模型权重' },
    'local.result.kv': { en: 'KV cache', zh: 'KV 缓存' },
    'local.result.overhead': { en: 'Runtime overhead', zh: '运行时开销' },
    'local.result.total': { en: 'Estimated total', zh: '预计总显存' },
    'local.result.recommended': { en: 'Recommended GPU VRAM', zh: '推荐 GPU 显存' },
    'local.result.recommendedValue': { en: '{n} GB+', zh: '{n} GB 及以上' },
    'local.result.tooLarge': { en: '>128 GB / multi-GPU', zh: '>128 GB / 多卡' },
    'local.tiers.title': { en: 'GPU VRAM fit', zh: 'GPU 显存适配' },
    'local.tiers.gpu': { en: 'GPU VRAM', zh: 'GPU 显存' },
    'local.tiers.maxContext': { en: 'Max context at this concurrency', zh: '当前并发下最大上下文' },
    'local.tiers.status': { en: 'Status', zh: '状态' },
    'local.tiers.fit': { en: 'Fits', zh: '可运行' },
    'local.tiers.noFit': { en: 'Too small', zh: '显存不足' },
    'local.tiers.note': {
      en: 'Estimates are approximate and exclude some inference engine overhead. Actual usage varies by engine, backend, and model architecture.',
      zh: '结果为近似估算，未包含所有推理引擎开销；实际占用会随引擎、后端与模型架构变化。',
    },
    'local.formula': {
      en: 'Weights = parameters × bytes per parameter · KV cache ≈ 2 × layers × KV heads × head dim × KV bytes × context × concurrency',
      zh: '权重 = 参数量 × 每参数字节数 · KV 缓存 ≈ 2 × 层数 × KV 头数 × Head 维度 × KV 字节数 × 上下文长度 × 并发数',
    },
    'local.faq.title': { en: 'FAQ', zh: '常见问题' },
    'local.faq.q1': { en: 'How is local LLM VRAM usage calculated?', zh: '本地 LLM 显存占用如何计算？' },
    'local.faq.a1': {
      en: 'Weights = parameters × bytes per parameter. KV cache ≈ 2 × layers × KV heads × head dimension × KV bytes × context length × concurrent sequences. Runtime overhead is added on top.',
      zh: '模型权重 = 参数量 × 每参数字节数；KV 缓存 ≈ 2 × 层数 × KV 头数 × Head 维度 × KV 字节数 × 上下文长度 × 并发序列数，再加上运行时开销。',
    },
    'local.faq.q2': { en: 'How much VRAM does an 8B model need?', zh: '8B 模型需要多少显存？' },
    'local.faq.a2': {
      en: 'A typical 8B model at Q4_K_M needs about 5–6 GB for an 8K context; FP16 needs about 17–19 GB. Longer context and higher concurrency increase KV cache usage.',
      zh: '典型 8B 模型在 Q4_K_M 量化、8K 上下文下约需 5–6 GB 显存；FP16 约需 17–19 GB。更长上下文或更高并发会增加 KV 缓存占用。',
    },
    'local.faq.q3': { en: 'Does quantization affect KV cache?', zh: '量化会影响 KV 缓存吗？' },
    'local.faq.a3': {
      en: 'Weight quantization mainly reduces model weight memory. KV cache is controlled separately by context length, concurrency, layers, KV heads, and KV cache precision.',
      zh: '权重量化主要降低模型权重占用；KV 缓存由上下文长度、并发数、层数、KV 头数和 KV 缓存精度单独决定。',
    },

    'directory.eyebrow': { en: 'MODEL DIRECTORY', zh: '模型目录' },
    'directory.title': { en: 'All AI Models Directory', zh: '全部 AI 模型目录' },
    'directory.hint': {
      en: 'Browse every model in the LightCone index grouped by provider. Search or filter to find pricing, context, and capability details.',
      zh: '按提供商浏览 LightCone 索引中的全部模型，可搜索或筛选价格、上下文与能力信息。',
    },
    'directory.searchPlaceholder': { en: 'Search model, ID, or provider…', zh: '搜索模型、ID 或提供商…' },
    'directory.allProviders': { en: 'All providers', zh: '全部提供商' },
    'directory.count': { en: '{n} models', zh: '共 {n} 个模型' },
    'directory.empty': { en: 'No matching models.', zh: '没有匹配的模型。' },

    'local.guides.title': { en: 'VRAM guides by GPU size', zh: '按 GPU 显存规格查看' },
    'local.guides.hint': {
      en: 'See which model sizes and quantization levels fit common GPU VRAM sizes.',
      zh: '查看常见 GPU 显存规格可运行的模型规模与量化配置。',
    },
    'vramGuide.eyebrow': { en: 'VRAM GUIDE', zh: '显存指南' },
    'vramGuide.table.model': { en: 'Architecture / model size', zh: '架构 / 模型规模' },
    'vramGuide.table.required': { en: 'Required VRAM (Q4_K_M, 8K context)', zh: '所需显存（Q4_K_M，8K 上下文）' },
    'vramGuide.table.maxContext': { en: 'Max context in {vram} GB', zh: '{vram} GB 显存下最大上下文' },
    'vramGuide.table.status': { en: 'Status', zh: '状态' },
    'vramGuide.fits': { en: 'Fits', zh: '可运行' },
    'vramGuide.noFit': { en: 'Too small', zh: '显存不足' },
    'vramGuide.quant.title': { en: '8B model by quantization (8K context)', zh: '8B 模型不同量化精度（8K 上下文）' },
    'vramGuide.quant.quant': { en: 'Quantization', zh: '量化精度' },
    'vramGuide.quant.vram': { en: 'Required VRAM', zh: '所需显存' },
    'vramGuide.quant.status': { en: 'Fits in {vram} GB', zh: '{vram} GB 是否可运行' },
    'vramGuide.cta.calculator': { en: 'Open VRAM calculator →', zh: '打开显存计算器 →' },
    'vramGuide.faq.title': { en: 'FAQ', zh: '常见问题' },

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
    const root = document.documentElement;
    if (root.hasAttribute('data-title-en') || root.hasAttribute('data-title-zh')) {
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
    else if (/\/tools(\.html)?$/.test(pathname)) metaKey = 'tools';
    else if (/\/best-llm(\.html)?$/.test(pathname)) metaKey = 'best';
    else if (/\/llm-cost-calculator(\.html)?$/.test(pathname)) metaKey = 'calc';
    else if (/\/vram-calculator(\.html)?$/.test(pathname)) metaKey = 'vram';
    else if (/\/compare-models(\.html)?$/.test(pathname)) metaKey = 'compareIndex';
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
