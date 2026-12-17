/**
 * THE TREMENDOUS TIMES — RSS 2.0 & Sitemap XML Generator
 *
 * Generates valid rss.xml (with direct ?edition=...&article=... deep links for
 * every daily story) and sitemap.xml from the current articles.json and
 * editions/index.json manifest.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

const SITE_BASE = 'https://adriangy-bot.github.io/the-tremendous-times';

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function generateRssAndSitemap(rootDir, payload, mergedIndex = null) {
  const ed = payload?.edition || {};
  const dateKey = ed.dateKey || new Date().toISOString().slice(0, 10);
  const pubDate = new Date(ed.generatedAt || Date.now()).toUTCString();
  const catMap = new Map((payload?.categories || []).map((c) => [c.id, c.label]));

  const itemsXml = (payload?.articles || [])
    .map((a) => {
      const link = `${SITE_BASE}/?edition=${encodeURIComponent(dateKey)}&article=${encodeURIComponent(a.id)}`;
      const catLabel = catMap.get(a.category) || a.category || 'Satire';
      const desc = `${a.excerpt || ''} (${a.byline ? `By ${a.byline} — ` : ''}100% Satire)`;
      return `    <item>
      <title>${escapeXml(a.headline)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <category>${escapeXml(catLabel)}</category>
      <pubDate>${escapeXml(pubDate)}</pubDate>
      <description>${escapeXml(desc)}</description>
    </item>`;
    })
    .join('\n');

  const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>The Tremendous Times — Daily U.S. News Satire</title>
    <link>${SITE_BASE}/</link>
    <atom:link href="${SITE_BASE}/rss.xml" rel="self" type="application/rss+xml" />
    <description>100% satirical parody broadsheet refreshed daily with 42 custom stories, editorial cartoons, fake classifieds, horoscopes, and open-licensed photography.</description>
    <language>en-us</language>
    <lastBuildDate>${escapeXml(pubDate)}</lastBuildDate>
    <image>
      <url>${SITE_BASE}/images/og-cover.jpg</url>
      <title>The Tremendous Times</title>
      <link>${SITE_BASE}/</link>
    </image>
${itemsXml}
  </channel>
</rss>
`;

  let editionEntries = mergedIndex;
  if (!Array.isArray(editionEntries)) {
    try {
      editionEntries = JSON.parse(
        await fs.readFile(path.join(rootDir, 'editions', 'index.json'), 'utf8')
      );
    } catch (_) {
      editionEntries = [{ dateKey }];
    }
  }

  const urls = [
    { loc: `${SITE_BASE}/`, lastmod: dateKey, changefreq: 'daily', priority: '1.0' },
    { loc: `${SITE_BASE}/awards.html`, lastmod: dateKey, changefreq: 'weekly', priority: '0.8' },
    { loc: `${SITE_BASE}/rss.xml`, lastmod: dateKey, changefreq: 'daily', priority: '0.6' },
  ];

  for (const entry of editionEntries || []) {
    if (entry?.dateKey) {
      urls.push({
        loc: `${SITE_BASE}/?edition=${encodeURIComponent(entry.dateKey)}`,
        lastmod: entry.dateKey,
        changefreq: 'never',
        priority: '0.5',
      });
    }
  }

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${escapeXml(u.loc)}</loc>
    <lastmod>${escapeXml(u.lastmod)}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>
`;

  const rssPath = path.join(rootDir, 'rss.xml');
  const sitemapPath = path.join(rootDir, 'sitemap.xml');
  await fs.writeFile(`${rssPath}.tmp`, rssXml, 'utf8');
  await fs.rename(`${rssPath}.tmp`, rssPath);
  await fs.writeFile(`${sitemapPath}.tmp`, sitemapXml, 'utf8');
  await fs.rename(`${sitemapPath}.tmp`, sitemapPath);
  return { rssPath, sitemapPath, itemCount: (payload?.articles || []).length };
}
