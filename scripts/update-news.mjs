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
const OPENCODE_TIMEOUT_MS = 180000;
const OPENCODE_MODEL = process.env.OPENCODE_MODEL || 'opencode/deepseek-v4.1-flash-free';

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

function runOpencode(prompt) {
  const bin = process.env.OPENCODE_BIN || 'opencode';
  const result = spawnSync(
    bin,
    ['run', '--archived', '--format', 'json', '-m', OPENCODE_MODEL, prompt],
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
  let mode = 'fallback';
  if (process.env.NEWS_SKIP_OPENCODE !== '1') {
    try {
      const translationPrompt = buildTranslationPrompt(candidates);
      const translationStdout = runOpencode(translationPrompt);
      const translated = parseTranslationOutput(translationStdout, candidates);
      if (!translated) throw new Error('opencode output did not contain valid translation JSON');

      const summaryPrompt = buildChineseSummaryPrompt(translated);
      const summaryStdout = runOpencode(summaryPrompt);
      const summarized = parseSummaryOutput(summaryStdout, translated);
      if (!summarized) throw new Error('opencode output did not contain valid summary JSON');
      items = summarized;
      mode = 'opencode';
    } catch (err) {
      console.warn(`[warn] opencode translation/summary failed, falling back to raw feed items: ${err.message}`);
    }
  } else {
    console.log('NEWS_SKIP_OPENCODE=1, using raw feed fallback');
  }
  if (!items) items = buildFallbackItems(candidates);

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
