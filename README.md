<p align="center">
  <img src="assets/logo-full.svg" alt="LightCone — AI Model Index" width="360">
</p>

# LightCone — 开发者 AI 模型索引

纯静态站点（GitHub Pages）：自动抓取并展示 OpenRouter 上的模型目录、API 价格、上下文长度与事实榜单，以及 Hugging Face 开源模型趋势。每 3 小时由 GitHub Actions 定时更新数据并重建静态模型详情页，无需后端与数据库。

支持模型收藏（localStorage）、最多 4 个模型并排对比（跨页面持久化到 localStorage）与按 token 量估算成本、Artificial Analysis 能力/编程榜，以及将搜索、筛选、排序和对比状态同步到 URL 方便分享。

站点按导航拆分为独立页面：首页 `/` 默认展示榜单，`models.html` 合并模型列表与对比/成本计算，`open-source.html` 展示开源趋势，`news.html` 展示 AI 新闻。

界面支持中英文切换，默认英文，偏好保存在 `localStorage`（`lightcone.lang`）。

为 Top 100 热门模型自动生成静态 SEO 详情页（`/models/<slug>.html`），包含价格表、成本示例、能力指数、相似模型对比与 FAQ，支持中英文切换，并加入 `sitemap.xml`；首页模型名优先链接到对应详情页。

独立「AI 新闻」标签页（`news.html`）：GitHub Actions 抓取多个公开 RSS 源，调用免费 OpenCode 模型生成中文标题与摘要，并以轮播 + 要闻列表展示，支持按日期查看历史归档 `assets/news/YYYY-MM-DD.json`（依次尝试多个免费 OpenCode 模型；全部失败时保留旧数据，不发布英文原文）。

- 线上地址：https://lightcone.store/
- 机器可读数据：https://lightcone.store/assets/models.json
- 面向 AI 工具的说明：https://lightcone.store/llms.txt

## 目录结构

```
.
├── index.html                     # 首页：Hero + 默认榜单
├── models.html                    # 模型页：对比/成本计算 + 模型列表
├── tools.html                     # AI 工具中心
├── best-llm.html                  # 交互式 AI 模型选型器
├── llm-cost-calculator.html       # Token 估算与 LLM API 成本计算器
├── vram-calculator.html           # 本地 LLM 显存/VRAM 计算器
├── best-llm-for-coding.html       # 按场景生成的 SEO 落地页（自动生成）
├── best-llm-for-reasoning.html
├── best-open-source-llm.html
├── best-long-context-llm.html
├── free-llm-api.html              # 免费 LLM API 列表（自动生成）
├── models-directory.html          # 全部模型目录（自动生成）
├── can-i-run-llm-on-*-vram.html   # 按显存规格的本地运行指南（自动生成）
├── compare-models.html            # 模型对比索引（自动生成）
├── compare/                       # A vs B 静态模型对比页（自动生成）
├── open-source.html               # 开源趋势页
├── news.html                      # AI 新闻页（轮播 + 归档）
├── models/                        # 自动生成的 Top 100 模型详情页（英文 SEO）
├── robots.txt                     # 爬虫规则与 sitemap 地址
├── sitemap.xml                    # 由更新/构建脚本自动维护
├── assets/
│   ├── app.js                     # 原生 JS：主题、加载、筛选、排序、对比、榜单渲染
│   ├── news.js                    # AI 新闻轮播与历史归档
│   ├── styles.css                 # 样式（深浅色主题、响应式卡片表格）
│   ├── models.json                # 由脚本生成的数据文件
│   ├── model-pages.json           # 已生成模型详情页清单（id → slug/url）
│   ├── tool-pages.json            # 已生成工具落地页与对比页清单
│   ├── model.js                   # 模型详情页主题切换
│   ├── page.js                    # 工具/静态页主题切换
│   ├── best-llm.js                # 模型选型器交互逻辑
│   ├── cost-calculator.js         # Token 与成本计算器逻辑
│   ├── models-directory.js        # 模型目录搜索与筛选
│   ├── vram-calculator.js         # 本地 LLM 显存计算逻辑
│   ├── news.json                  # 当天 AI 新闻（含中文摘要）
│   ├── news-index.json            # 新闻归档日期索引
│   ├── news/YYYY-MM-DD.json       # 每日新闻归档
│   ├── logo.svg / logo-full.svg   # 图标与横向 logo
│   ├── favicon.svg / favicon.ico  # 站点图标
│   ├── apple-touch-icon.png       # 180px 触屏图标
│   ├── og-image.png               # 1200×630 社交分享图
├── scripts/
│   ├── update-models.mjs          # 抓取三个公开数据源并写入 assets/models.json
│   ├── build-model-pages.mjs      # 生成 Top 100 模型详情页与清单
│   ├── build-tool-pages.mjs       # 生成最佳模型落地页、免费 API 页与 A vs B 对比页
│   ├── build-sitemap.mjs          # 汇总所有页面生成 sitemap.xml
│   ├── update-news.mjs            # 抓取 RSS、调用 OpenCode 生成中文新闻摘要并归档
│   └── lib/
│       ├── models.mjs             # 归一化、价格换算、用量聚合
│       ├── rankings.mjs           # 榜单计算
│       ├── dataset.mjs            # 数据集组装、陈旧回退与校验
│       ├── news.mjs               # RSS/Atom 解析、去重、OpenCode 输出解析
│       ├── sitemap.mjs            # sitemap 生成（首页、新闻页、模型详情页）
│       └── *.test.mjs             # node:test 单元测试
├── .github/workflows/
│   ├── update-models.yml          # 每 3 小时更新模型数据、重建详情页并自动提交
│   └── update-news.yml            # 每日定时更新 AI 新闻并自动提交
├── llms.txt
└── README.md
```

## 数据源与榜单口径

| 来源 | 用途 |
| --- | --- |
| OpenRouter Models API `https://openrouter.ai/api/v1/models` | 模型列表、模态、上下文、价格、开放权重、支持参数 |
| OpenRouter Usage Stats `https://openrouter.ai/api/frontend/v1/public/stats/rankings/models` | 近期模型用量（用量榜/免费榜排序） |
| Hugging Face API `https://huggingface.co/api/models?sort=trendingScore&limit=30` | 开源模型趋势榜 |

- 价格统一换算为 **USD / 百万 token**；混合价 `blendedPerM = 0.75 × 输入价 + 0.25 × 输出价`。
- 排除 OpenRouter 上价格字段为负的路由/元模型；仅收录输出模态包含 `text` 的模型。
- 能力指数来自 OpenRouter 模型数据中的 Artificial Analysis 指标：`benchmarks.intelligenceIndex`、`benchmarks.codingAgentIndex`（仅部分模型有）。
- 榜单（每榜最多 20 个）：
  - `usage`：统计窗口内 prompt + completion token 总量降序（OpenRouter 用量热度，不代表能力）
  - `intelligence`：Artificial Analysis Intelligence Index 降序
  - `coding`：Artificial Analysis Coding Agent Index 降序
  - `lowPrice`：混合价升序（不含免费模型）
  - `free`：输入/输出价均为 0，按用量降序
  - `longContext`：上下文长度降序
  - `newest`：发布时间降序
  - `openSourceTrending`：Hugging Face `trendingScore` 降序
- 每个来源带 `status`（`ok` / `stale`）与 `fetchedAt`。可选来源抓取失败时复用上一次数据并标记 `stale`；模型来源失败或校验不通过时脚本非零退出、不写文件，旧数据保持在线。

## 本地预览

```bash
python3 -m http.server 4173
# 打开 http://localhost:4173/
```

## 更新数据

需要 Node.js 20+，无需安装依赖：

```bash
node scripts/update-models.mjs
node scripts/build-model-pages.mjs
node scripts/build-tool-pages.mjs
node scripts/build-sitemap.mjs
```

- 数据内容无变化时不改写文件；有变化时先写 `assets/models.json.tmp` 再原子替换。
- `build-model-pages.mjs` 每次按最新 `assets/models.json` 重新生成 Top 100 模型详情页与清单。
- `build-tool-pages.mjs` 生成按场景推荐落地页、免费模型页、热门 A vs B 对比页及 `assets/tool-pages.json`。
- `build-sitemap.mjs` 汇总静态页、模型详情页、工具落地页与对比页生成 `sitemap.xml`。
- 失败时非零退出且不改文件。

## 测试

```bash
node --test scripts/
```

测试使用本地 fixture，不访问网络。

## AI 新闻

```bash
node scripts/update-news.mjs
```

- 抓取 OpenAI、DeepMind、Hugging Face、The Verge、TechCrunch、MIT Technology Review、Google News 的公开 RSS
- 按顺序尝试 `opencode/deepseek-v4.1-flash-free`、`opencode/hy4-flash-free`、`opencode/nemotron-3.5-lightning-free`、`opencode/mimo-v2.6-flash-free`、`opencode/muse-ember-1.1-free`、`opencode/crux-alpha-free` 等免费 OpenCode 模型（可用 `OPENCODE_MODELS` 覆盖）：先翻译成中文，再生成 100–120 字中文摘要
- 所有模型都失败时脚本非零退出并保留旧数据，避免把英文原文发布到页面
- 本地调试可设置 `NEWS_SKIP_OPENCODE=1` 使用原始 RSS 内容兜底
- 输出 `assets/news.json`、`assets/news/YYYY-MM-DD.json` 与 `assets/news-index.json`
- `news.html` 页面以轮播展示当日新闻详情（中文标题、摘要、原标题、来源时间、原文链接），并支持按日期切换历史归档

## 自动更新与部署

`.github/workflows/update-models.yml` 每 3 小时运行一次，也支持手动 `workflow_dispatch`：

1. 运行单元测试；
2. 运行 `node scripts/update-models.mjs` 抓取最新模型数据；
3. 运行 `node scripts/build-model-pages.mjs` 重建 Top 100 模型详情页；
4. 运行 `node scripts/build-tool-pages.mjs` 重建最佳模型落地页、免费模型页与 A vs B 对比页；
5. 运行 `node scripts/build-sitemap.mjs` 更新 sitemap；
6. 若生成文件有变化，由 `github-actions[bot]` 提交并推送到默认分支，GitHub Pages 随分支更新自动部署。

仓库保持 public 时，standard GitHub-hosted runner 免费；workflow 使用 `GITHUB_TOKEN`（`contents: write`），不保存 artifacts。
