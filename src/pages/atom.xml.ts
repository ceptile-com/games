import type { APIRoute } from 'astro';
import { SITE } from '../data/site';
import { isoDay } from '../lib/format';
import { getUpdates } from '../lib/games';
import { escapeXml } from '../lib/sitemap';

/** /atom.xml — Atom 1.0 feed of the same release notes as /rss.xml. */
export const GET: APIRoute = async () => {
  const updates = await getUpdates();
  const updated = updates[0] ? `${isoDay(updates[0].data.date)}T00:00:00Z` : '2026-12-22T00:00:00Z';

  const entries = updates
    .map((update) => {
      const date = `${isoDay(update.data.date)}T00:00:00Z`;
      const href = `${SITE.url}/updates/#${update.id}`;
      return `  <entry>
    <title>${escapeXml(update.data.title)}</title>
    <id>${escapeXml(href)}</id>
    <link href="${escapeXml(href)}" rel="alternate" type="text/html"/>
    <published>${date}</published>
    <updated>${date}</updated>
    <summary>${escapeXml(update.data.summary)}</summary>
    <category term="${escapeXml(update.data.kind)}"/>
  </entry>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="en">
  <id>${escapeXml(`${SITE.url}/`)}</id>
  <title>Ceptile Games — Updates</title>
  <subtitle>Release notes for Ceptile Games and every title in the catalog.</subtitle>
  <link href="${escapeXml(`${SITE.url}/atom.xml`)}" rel="self" type="application/atom+xml"/>
  <link href="${escapeXml(`${SITE.url}/updates/`)}" rel="alternate" type="text/html"/>
  <updated>${updated}</updated>
  <author>
    <name>Ceptile Games</name>
    <uri>${escapeXml(`${SITE.url}/`)}</uri>
  </author>
${entries}
</feed>
`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/atom+xml; charset=utf-8' },
  });
};
