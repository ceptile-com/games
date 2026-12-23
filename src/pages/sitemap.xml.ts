import type { APIRoute } from 'astro';
import { buildSitemapXml } from '../lib/sitemap';

/** /sitemap.xml — the canonical XML sitemap. Listed in robots.txt and llms.txt. */
export const GET: APIRoute = async () => {
  const xml = await buildSitemapXml();
  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
