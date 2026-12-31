<p align="center">
  <img src="assets/logo-full.svg" alt="LightCone — AI Model Index" width="360">
</p>

# LightCone — 开发者 AI 模型索引

纯静态站点（GitHub Pages）：自动抓取并展示 OpenRouter 上的模型目录、API 价格、上下文长度与事实榜单，以及 Hugging Face 开源模型趋势。每天由 GitHub Actions 定时更新数据，无需后端与数据库。

支持模型收藏（localStorage）、最多 4 个模型并排对比与按 token 量估算成本、Artificial Analysis 能力/编程榜，以及将搜索、筛选、排序和对比状态同步到 URL 方便分享。

- 线上地址：https://lightcone.store/
- 机器可读数据：https://lightcone.store/assets/models.json
- 面向 AI 工具的说明：https://lightcone.store/llms.txt

## 目录结构

```
.
├── index.html                     # 模型索引主页（榜单、对比、模型表、开源趋势）
├── robots.txt                     # 爬虫规则与 sitemap 地址
├── sitemap.xml                    # 由更新脚本自动维护 lastmod
├── assets/
│   ├── app.js                     # 原生 JS：主题、加载、筛选、排序、对比、榜单渲染
│   ├── styles.css                 # 样式（深浅色主题、响应式卡片表格）
│   ├── models.json                # 由脚本生成的数据文件
│   ├── logo.svg / logo-full.svg   # 图标与横向 logo
│   ├── favicon.svg / favicon.ico  # 站点图标
│   ├── apple-touch-icon.png       # 180px 触屏图标
│   ├── og-image.png               # 1200×630 社交分享图
├── scripts/
│   ├── update-models.mjs          # 抓取三个公开数据源并写入 assets/models.json
│   └── lib/
│       ├── models.mjs             # 归一化、价格换算、用量聚合
│       ├── rankings.mjs           # 榜单计算
│       ├── dataset.mjs            # 数据集组装、陈旧回退与校验
│       └── *.test.mjs             # node:test 单元测试
├── .github/workflows/update-models.yml  # 每日定时更新并自动提交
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
```

- 数据内容无变化时不改写文件；有变化时先写 `assets/models.json.tmp` 再原子替换。
- 失败时非零退出且不改文件。

## 测试

```bash
node --test scripts/
```

测试使用本地 fixture，不访问网络。

## 自动更新与部署

`.github/workflows/update-models.yml` 每天 UTC 02:15（北京时间 10:15）运行，也支持手动 `workflow_dispatch`：

1. 运行单元测试；
2. 运行 `node scripts/update-models.mjs`；
3. 若 `assets/models.json` 有变化，由 `github-actions[bot]` 提交并推送到默认分支，GitHub Pages 随分支更新自动部署。

仓库保持 public 时，standard GitHub-hosted runner 免费；workflow 使用 `GITHUB_TOKEN`（`contents: write`），不保存 artifacts。
