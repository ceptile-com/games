/**
 * One source of truth for the XML sitemap.
 *
 * Rules this file follows (see docs/INDEXING.md):
 * - only canonical, indexable, 200-status pages (no error pages, no /styleguide/, no feeds);
 * - <lastmod> is the real date the page's content last changed — never the build time;
 * - no <priority> or <changefreq>: Google and Bing ignore both;
 * - images use only the current <image:loc> tag (caption/title are deprecated).
 */
import { getImage } from 'astro:assets';
import type { ImageMetadata } from 'astro';
import { CONTENT_UPDATED, LEGAL_UPDATED, SITE } from '../data/site';
import { getCover } from './covers';
import { isoDay } from './format';
import { gamePath, getGames, getUpdates } from './games';
import {
  LOCALES,
  localePath,
  localePathFor,
  localizedAlternates,
  TRANSLATED_LOCALES,
} from '../i18n/locales';

export interface SitemapImage {
  /** Absolute URL, on this host, that returns an image. */
  loc: string;
}

export interface SitemapEntry {
  /** Absolute URL including the trailing slash. */
  loc: string;
  /** Path only, e.g. "/games/planet/". */
  path: string;
  /** W3C date of the last real content change, YYYY-MM-DD. */
  lastmod: string;
  images: SitemapImage[];
}

/** The newest of a list of YYYY-MM-DD dates, or the fallback when empty. */
function newest(dates: string[], fallback: string): string {
  return [...dates].sort().at(-1) ?? fallback;
}

/** Absolute URL of the image Astro emits for this source at the given width. */
async function imageUrl(src: ImageMetadata, width = 1200): Promise<string> {
  const image = await getImage({ src, width });
  return new URL(image.src, SITE.url).toString();
}

async function imagesFor(keys: string[]): Promise<SitemapImage[]> {
  const seen = new Set<string>();
  const images: SitemapImage[] = [];
  for (const key of keys) {
    const loc = await imageUrl(getCover(key));
    if (seen.has(loc)) continue;
    seen.add(loc);
    images.push({ loc });
  }
  return images;
}

export async function getSitemapEntries(): Promise<SitemapEntry[]> {
  const games = await getGames();
  const updates = await getUpdates();

  const gameDates = games.map((game) => game.data.updatedOn);
  const updateDates = updates.map((update) => isoDay(update.data.date));
  const newestGame = newest(gameDates, CONTENT_UPDATED);
  const newestUpdate = newest(updateDates, CONTENT_UPDATED);
  const featured = games[0];

  const entry = async (
    path: string,
    lastmod: string,
    images: SitemapImage[] = [],
  ): Promise<SitemapEntry> => ({
    loc: `${SITE.url}${path}`,
    path,
    lastmod,
    images,
  });

  const entries: SitemapEntry[] = [
    await entry('/', newest([CONTENT_UPDATED, newestGame, newestUpdate], CONTENT_UPDATED), featured ? await imagesFor([featured.data.coverKey]) : []),
    await entry('/games/', newest([CONTENT_UPDATED, newestGame], CONTENT_UPDATED), await imagesFor(games.map((g) => g.data.coverKey))),
  ];

  for (const game of games) {
    const shots = game.data.screenshots.map((shot) => shot.key);
    entries.push(
      await entry(gamePath(game), game.data.updatedOn, await imagesFor([game.data.coverKey, ...shots])),
    );
  }

  entries.push(
    await entry('/free-online-games/', CONTENT_UPDATED),
    await entry('/best-free-online-games/', CONTENT_UPDATED),
    await entry('/browser-games/', CONTENT_UPDATED),
    await entry('/no-download-games/', CONTENT_UPDATED),
    await entry('/online-games-for-pc/', CONTENT_UPDATED),
    await entry('/games-for-kids/', CONTENT_UPDATED),
    await entry('/faq/', newest([CONTENT_UPDATED, ...updateDates], CONTENT_UPDATED)),
    await entry('/press/', CONTENT_UPDATED),
    await entry('/updates/', newest(updateDates, CONTENT_UPDATED)),
    await entry('/about/', CONTENT_UPDATED),
    await entry('/contact/', CONTENT_UPDATED),
    await entry('/privacy/', LEGAL_UPDATED),
    await entry('/terms/', LEGAL_UPDATED),
  );

  // Translated pages: home, catalog and the Planet page for every language.
  for (const locale of TRANSLATED_LOCALES) {
    entries.push(await entry(localePath(locale.code), CONTENT_UPDATED));
    entries.push(await entry(localePathFor(locale.code, 'games'), CONTENT_UPDATED));
    entries.push(await entry(localePathFor(locale.code, 'games/planet'), CONTENT_UPDATED));
  }

  return entries;
}

/** XML text escaping for element content and attribute values. */
export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/** The <urlset> document for /sitemap.xml. */
export async function buildSitemapXml(): Promise<string> {
  const entries = await getSitemapEntries();
  // Which pages exist in every language, and their suffix inside a locale.
  const clusters = new Map<string, string>();
  for (const locale of LOCALES) {
    clusters.set(localePathFor(locale.code, ''), '');
    clusters.set(localePathFor(locale.code, 'games'), 'games');
    clusters.set(localePathFor(locale.code, 'games/planet'), 'games/planet');
  }
  const alternatesFor = (suffix: string) =>
    localizedAlternates(suffix)
      .map(
        (alternate) =>
          `    <xhtml:link rel="alternate" hreflang="${escapeXml(alternate.hreflang)}" href="${escapeXml(new URL(alternate.href, SITE.url).toString())}"/>`,
      )
      .join('\n');
  const alternateCache = new Map<string, string>();
  const alternatesForPath = (pathname: string) => {
    const suffix = clusters.get(pathname);
    if (suffix === undefined) return '';
    if (!alternateCache.has(suffix)) alternateCache.set(suffix, alternatesFor(suffix));
    return alternateCache.get(suffix) ?? '';
  };

  const body = entries
    .map((item) => {
      const images = item.images
        .map(
          (image) =>
            `    <image:image>\n      <image:loc>${escapeXml(image.loc)}</image:loc>\n    </image:image>`,
        )
        .join('\n');
      return [
        '  <url>',
        `    <loc>${escapeXml(item.loc)}</loc>`,
        `    <lastmod>${escapeXml(item.lastmod)}</lastmod>`,
        images,
        alternatesForPath(item.path),
        '  </url>',
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${body}
</urlset>
`;
}
