import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { SITE } from '../data/site';
import { getUpdates } from '../lib/games';

export async function GET(context: APIContext) {
  const updates = await getUpdates();

  return rss({
    title: 'Ceptile Games — Updates',
    description: 'Release notes for Ceptile Games and every title in the catalog.',
    site: context.site ?? SITE.url,
    trailingSlash: false,
    customData: '<language>en-us</language>',
    items: updates.map((update) => ({
      title: update.data.title,
      pubDate: update.data.date,
      description: update.data.summary,
      link: `/updates/#${update.id}`,
      categories: [update.data.kind],
    })),
  });
}
