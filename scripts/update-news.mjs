import { spawnSync } from 'node:child_process';
import { mkdir, readFile, readdir, rename, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import {
  NEWS_SOURCES,
  parseFeed,
  normalizeNewsItems,
  selectCandidates,
  buildTranslationPrompt,
  buildChineseSummaryPrompt,
  parseTranslationOutput,
  parseSummaryOutput,
  buildFallbackItems,
  buildNewsDataset,
  validateNewsDataset,
} from './lib/news.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const NEWS_PATH = `${ROOT}assets/news.json`;
const NEWS_TMP_PATH = `${NEWS_PATH}.tmp`;
const ARCHIVE_DIR = `${ROOT}assets/news`;
const INDEX_PATH = `${ROOT}assets/news-index.json`;
const INDEX_TMP_PATH = `${INDEX_PATH}.tmp`;
const TIMEOUT_MS = 20000;
const OPENCODE_TIMEOUT_MS = 45000;
const OPENCODE_MODELS = (
  process.env.OPENCODE_MODELS ||
  [
    process.env.OPENCODE_MODEL || 'opencode/deepseek-v4.1-flash-free',
    'opencode/hy4-flash-free',
    'opencode/nemotron-3.5-lightning-free',
    'opencode/mimo-v2.6-flash-free',
    'opencode/muse-ember-1.1-free',
    'opencode/crux-alpha-free',
  ].join(',')
)
  .split(',')
  .map((model) => model.trim())
  .filter(Boolean)
  .filter((model, index, models) => models.indexOf(model) === index);

function currentDateInShanghai(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${map.year}-${map.month}-${map.day}`;
}

async function fetchText(url, timeoutMs = TIMEOUT_MS) {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(timeoutMs),
    headers: {
      accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*',
      'user-agent': 'LightCone-NewsBot/1.0 (+https://lightcone.store)',
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
}

function runOpencode(prompt, model) {
  const bin = process.env.OPENCODE_BIN || 'opencode';
  const result = spawnSync(
    bin,
    ['run', '--standalone', '--archived', '--format', 'json', '-m', model, prompt],
    {
      cwd: tmpdir(),
      encoding: 'utf8',
      timeout: OPENCODE_TIMEOUT_MS,
      maxBuffer: 20 * 1024 * 1024,
      env: process.env,
    },
  );
  if (result.error) throw result.error;
  if (result.status !== 0) {
    const detail = (result.stderr || result.stdout || '').slice(-600);
    throw new Error(`opencode exited with ${result.status}: ${detail}`);
  }
  return result.stdout;
}

function runOpencodeStage(prompt, parser, parserArg, stageName = 'opencode') {
  let lastError = null;
  for (const model of OPENCODE_MODELS) {
    console.log(`[info] ${stageName}: trying model ${model}`);
    try {
      const stdout = runOpencode(prompt, model);
      const parsed = parser(stdout, parserArg);
      if (!parsed) throw new Error('opencode output did not contain valid JSON');
      console.log(`[info] ${stageName}: using model ${model}`);
      return { result: parsed, model };
    } catch (err) {
      lastError = err;
      console.warn(`[warn] ${stageName}: model ${model} failed: ${err.message}`);
    }
  }
  throw lastError || new Error(`All opencode models failed for ${stageName}`);
}

async function writeJsonAtomic(path, tempPath, value) {
  const text = `${JSON.stringify(value, null, 2)}\n`;
  let existing = null;
  try {
    existing = await readFile(path, 'utf8');
  } catch {
    existing = null;
  }
  if (existing === text) return false;
  await writeFile(tempPath, text, 'utf8');
  await rename(tempPath, path);
  return true;
}

async function updateNewsIndex(nowIso, date) {
  await mkdir(ARCHIVE_DIR, { recursive: true });
  let files = [];
  try {
    files = await readdir(ARCHIVE_DIR);
  } catch {
    files = [];
  }
  const dates = new Set(
    files
      .filter((name) => /^\d{4}-\d{2}-\d{2}\.json$/.test(name))
      .map((name) => name.slice(0, -5)),
  );
  dates.add(date);
  const index = {
    schemaVersion: 1,
    updatedAt: nowIso,
    dates: [...dates].sort((a, b) => b.localeCompare(a)),
  };
  await writeJsonAtomic(INDEX_PATH, INDEX_TMP_PATH, index);
  return index;
}

async function main() {
  const now = new Date();
  const nowIso = now.toISOString();
  const date = currentDateInShanghai(now);

  const results = await Promise.allSettled(
    NEWS_SOURCES.map(async (source) => {
      const xml = await fetchText(source.url);
      const items = parseFeed(xml, source.name);
      if (items.length === 0) throw new Error('feed returned no parseable items');
      return { source, items };
    }),
  );

  const sources = [];
  const allItems = [];
  results.forEach((result, index) => {
    const source = NEWS_SOURCES[index];
    if (result.status === 'fulfilled') {
      sources.push({
        id: source.id,
        name: source.name,
        url: source.url,
        fetchedAt: nowIso,
        status: 'ok',
        itemCount: result.value.items.length,
      });
      allItems.push(...result.value.items.map((item) => ({ ...item, feedId: source.id })));
    } else {
      const message = result.reason?.message ?? String(result.reason);
      console.warn(`[warn] news source ${source.id} failed: ${message}`);
      sources.push({
        id: source.id,
        name: source.name,
        url: source.url,
        fetchedAt: nowIso,
        status: 'failed',
        error: message.slice(0, 200),
      });
    }
  });

  const freshItems = normalizeNewsItems(allItems, { now, windowHours: 48 });
  const candidates = selectCandidates(freshItems, { limit: 16, maxPerSource: 3 });
  if (candidates.length === 0) {
    throw new Error('No fresh AI news candidates found; keeping existing news data');
  }

  let items = null;
  let mode = 'opencode';
  if (process.env.NEWS_SKIP_OPENCODE === '1') {
    console.log('NEWS_SKIP_OPENCODE=1, using raw feed fallback');
    items = buildFallbackItems(candidates);
    mode = 'fallback';
  } else {
    const translation = runOpencodeStage(
      buildTranslationPrompt(candidates),
      parseTranslationOutput,
      candidates,
      'translation',
    );
    const summary = runOpencodeStage(
      buildChineseSummaryPrompt(translation.result),
      parseSummaryOutput,
      translation.result,
      'summary',
    );
    items = summary.result;
    console.log(`opencode models used: translation=${translation.model}, summary=${summary.model}`);
  }

  const dataset = buildNewsDataset({ date, now, items, sources, mode });
  validateNewsDataset(dataset);

  await mkdir(ARCHIVE_DIR, { recursive: true });
  await writeJsonAtomic(NEWS_PATH, NEWS_TMP_PATH, dataset);
  await writeJsonAtomic(`${ARCHIVE_DIR}/${date}.json`, `${ARCHIVE_DIR}/${date}.json.tmp`, dataset);
  const index = await updateNewsIndex(nowIso, date);
  console.log(
    `Wrote ${dataset.items.length} news items for ${date} (mode=${mode}; candidates=${candidates.length}; archiveDays=${index.dates.length}; sources=${sources.map((s) => `${s.id}:${s.status}`).join(',')})`,
  );
}

main().catch((err) => {
  console.error(err?.stack || err);
  process.exitCode = 1;
});
