export const STATIC_PAGES = [
  { path: '/', priority: '1.0' },
  { path: '/models.html', priority: '0.9' },
  { path: '/best-llm.html', priority: '0.9' },
  { path: '/llm-cost-calculator.html', priority: '0.9' },
  { path: '/vram-calculator.html', priority: '0.9' },
  { path: '/free-llm-api.html', priority: '0.9' },
  { path: '/tools.html', priority: '0.8' },
  { path: '/compare-models.html', priority: '0.8' },
  { path: '/news.html', priority: '0.8' },
  { path: '/open-source.html', priority: '0.7' },
];

export function renderSitemap(updatedAt, modelPages = [], extraPages = []) {
  const lastmod =
    typeof updatedAt === 'string' ? updatedAt.slice(0, 10) : new Date().toISOString().slice(0, 10);
  const entries = new Map();
  for (const page of STATIC_PAGES) {
    entries.set(page.path, { path: page.path, priority: page.priority });
  }
  for (const page of modelPages) {
    entries.set(`/models/${page.slug}.html`, { path: `/models/${page.slug}.html`, priority: '0.7' });
  }
  for (const page of extraPages) {
    if (!page || !page.path) continue;
    const path = page.path.startsWith('/') ? page.path : `/${page.path}`;
    entries.set(path, { path, priority: page.priority || '0.7' });
  }
  const body = [...entries.values()]
    .map(
      ({ path, priority }) => `  <url>
    <loc>https://lightcone.store${path}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>daily</changefreq>
    <priority>${priority}</priority>
  </url>`,
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`;
}
