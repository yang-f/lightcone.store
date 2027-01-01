import { readFile, writeFile, rename } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { renderSitemap } from './lib/sitemap.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const MODELS_PATH = `${ROOT}assets/models.json`;
const MODEL_MANIFEST_PATH = `${ROOT}assets/model-pages.json`;
const TOOL_MANIFEST_PATH = `${ROOT}assets/tool-pages.json`;
const SITEMAP_PATH = `${ROOT}sitemap.xml`;

async function readJson(path, fallback) {
  try {
    return JSON.parse(await readFile(path, 'utf8'));
  } catch {
    return fallback;
  }
}

export async function buildSitemap() {
  const dataset = await readJson(MODELS_PATH, {});
  const modelManifest = await readJson(MODEL_MANIFEST_PATH, { pages: [] });
  const toolManifest = await readJson(TOOL_MANIFEST_PATH, { extraPages: [] });
  const content = renderSitemap(
    dataset.updatedAt,
    Array.isArray(modelManifest.pages) ? modelManifest.pages : [],
    Array.isArray(toolManifest.extraPages) ? toolManifest.extraPages : [],
  );
  let existing = null;
  try {
    existing = await readFile(SITEMAP_PATH, 'utf8');
  } catch {
    existing = null;
  }
  if (existing === content) {
    console.log('sitemap.xml unchanged');
    return;
  }
  await writeFile(`${SITEMAP_PATH}.tmp`, content, 'utf8');
  await rename(`${SITEMAP_PATH}.tmp`, SITEMAP_PATH);
  const urlCount = (content.match(/<url>/g) || []).length;
  console.log(`Wrote sitemap.xml (${urlCount} URLs)`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  buildSitemap().catch((err) => {
    console.error(err?.stack || err);
    process.exitCode = 1;
  });
}
