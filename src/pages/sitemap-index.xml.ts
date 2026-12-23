import type { APIRoute } from 'astro';
import { SITE } from '../data/site';
import { escapeXml, getSitemapEntries } from '../lib/sitemap';

/**
 * /sitemap-index.xml — a one-entry sitemap index over /sitemap.xml.
 *
 * Kept so older submissions and links to the @astrojs/sitemap-era URL keep
 * working; new submissions should use https://games.ceptile.com/sitemap.xml.
 * The referenced sitemap lives in the same directory (a Google requirement).
 */
export const GET: APIRoute = async () => {
  const entries = await getSitemapEntries();
  const lastmod = [...entries.map((entry) => entry.lastmod)].sort().at(-1) ?? '';

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap>
    <loc>${escapeXml(`${SITE.url}/sitemap.xml`)}</loc>
    <lastmod>${escapeXml(lastmod)}</lastmod>
  </sitemap>
</sitemapindex>
`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
