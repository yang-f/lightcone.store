export function renderSitemap(updatedAt, modelPages = []) {
  const lastmod =
    typeof updatedAt === 'string' ? updatedAt.slice(0, 10) : new Date().toISOString().slice(0, 10);
  const urls = [
    { loc: 'https://lightcone.store/', priority: '1.0' },
    { loc: 'https://lightcone.store/models.html', priority: '0.9' },
    { loc: 'https://lightcone.store/news.html', priority: '0.8' },
    { loc: 'https://lightcone.store/open-source.html', priority: '0.7' },
    ...modelPages.map((page) => ({
      loc: `https://lightcone.store/models/${page.slug}.html`,
      priority: '0.7',
    })),
  ];
  const body = urls
    .map(
      ({ loc, priority }) => `  <url>
    <loc>${loc}</loc>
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
