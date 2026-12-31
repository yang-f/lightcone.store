import { readFile, writeFile, rename } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { SOURCE_DEFS, buildDataset } from './lib/dataset.mjs';

const DATA_PATH = fileURLToPath(new URL('../assets/models.json', import.meta.url));
const TMP_PATH = `${DATA_PATH}.tmp`;
const SITEMAP_PATH = fileURLToPath(new URL('../sitemap.xml', import.meta.url));
const SITEMAP_TMP_PATH = `${SITEMAP_PATH}.tmp`;
const TIMEOUT_MS = 20000;

function renderSitemap(updatedAt) {
  const lastmod = typeof updatedAt === 'string' ? updatedAt.slice(0, 10) : new Date().toISOString().slice(0, 10);
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://lightcone.store/</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>https://lightcone.store/news.html</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.8</priority>
  </url>
</urlset>
`;
}

async function ensureSitemap(updatedAt) {
  const content = renderSitemap(updatedAt);
  let existing = null;
  try {
    existing = await readFile(SITEMAP_PATH, 'utf8');
  } catch {
    existing = null;
  }
  if (existing === content) return;
  await writeFile(SITEMAP_TMP_PATH, content, 'utf8');
  await rename(SITEMAP_TMP_PATH, SITEMAP_PATH);
  console.log('Wrote sitemap.xml');
}

async function fetchJson(url, timeoutMs = TIMEOUT_MS) {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(timeoutMs),
    headers: { accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

function settleValue(result, label) {
  if (result.status === 'fulfilled') {
    const payload = result.value;
    if (Array.isArray(payload)) return payload;
    if (payload && Array.isArray(payload.data)) return payload.data;
    console.warn(`[warn] ${label} returned unexpected shape, using previous data if available`);
    return null;
  }
  const reason = result.reason?.message ?? String(result.reason);
  console.warn(`[warn] ${label} fetch failed, using previous data if available: ${reason}`);
  return null;
}

async function readPrevious() {
  try {
    const text = await readFile(DATA_PATH, 'utf8');
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function stableView(dataset) {
  if (!dataset || typeof dataset !== 'object') return JSON.stringify(dataset);
  return JSON.stringify({
    ...dataset,
    updatedAt: null,
    sources: Array.isArray(dataset.sources)
      ? dataset.sources.map(({ fetchedAt, ...rest }) => rest)
      : dataset.sources,
  });
}

async function main() {
  const previous = await readPrevious();
  const [modelsResult, usageResult, hfResult] = await Promise.allSettled([
    fetchJson(SOURCE_DEFS[0].url),
    fetchJson(SOURCE_DEFS[1].url),
    fetchJson(SOURCE_DEFS[2].url),
  ]);

  const dataset = buildDataset({
    openRouterModels: settleValue(modelsResult, SOURCE_DEFS[0].id),
    usageStats: settleValue(usageResult, SOURCE_DEFS[1].id),
    huggingFace: settleValue(hfResult, SOURCE_DEFS[2].id),
    previous,
  });

  const output = JSON.stringify(dataset, null, 2) + '\n';
  let existing = null;
  try {
    existing = await readFile(DATA_PATH, 'utf8');
  } catch {
    existing = null;
  }

  const sourceSummary = dataset.sources
    .map((s) => `${s.id}=${s.status}`)
    .join(', ');

  if (previous && existing && stableView(previous) === stableView(dataset)) {
    await ensureSitemap(previous.updatedAt ?? dataset.updatedAt);
    console.log(`No changes (${dataset.models.length} models; ${sourceSummary})`);
    return;
  }

  await writeFile(TMP_PATH, output, 'utf8');
  await rename(TMP_PATH, DATA_PATH);
  await ensureSitemap(dataset.updatedAt);
  console.log(
    `Wrote ${dataset.models.length} models; ranking sizes: ` +
      Object.entries(dataset.rankings)
        .map(([key, ids]) => `${key}=${ids.length}`)
        .join(', ') +
      `; sources: ${sourceSummary}`,
  );
}

main().catch((err) => {
  console.error(err?.stack || err);
  process.exitCode = 1;
});
