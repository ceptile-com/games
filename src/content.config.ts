import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * Games published by Ceptile Games.
 * Add a new JSON file to src/content/games/ and it appears in the catalog,
 * on its own page, in the sitemap, in the structured data and in llms.txt.
 */
const games = defineCollection({
  loader: glob({
    pattern: '*.json',
    base: './src/content/games',
    generateId: ({ entry }) => entry.replace(/\.json$/, ''),
  }),
  schema: z.object({
    name: z.string().min(1),
    url: z.url(),
    tagline: z.string().min(1),
    seoTitle: z.string().optional(),
    seoDescription: z.string().optional(),
    summary: z.string().min(1),
    status: z.enum(['live', 'beta', 'upcoming']),
    releasedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    updatedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    genres: z.array(z.string().min(1)).min(1),
    tags: z.array(z.string().min(1)),
    price: z.string().min(1),
    players: z.string().min(1),
    platforms: z.array(z.string().min(1)).min(1),
    tech: z.array(z.string().min(1)).min(1),
    languages: z.number().int().positive(),
    languageCodes: z.array(z.string().min(2)).default(['en']),
    offline: z.boolean(),
    ads: z.boolean(),
    accounts: z.boolean(),
    publisher: z.string().min(1),
    coverKey: z.string().min(1),
    coverAlt: z.string().min(1),
    screenshots: z
      .array(z.object({ key: z.string().min(1), alt: z.string().min(1), caption: z.string().min(1) }))
      .default([]),
    playLabel: z.string().min(1),
    order: z.number().int().default(100),
    about: z.array(z.string().min(1)).min(1),
    features: z
      .array(z.object({ title: z.string().min(1), text: z.string().min(1) }))
      .min(1),
    controls: z.object({
      keyboard: z.array(z.object({ keys: z.string().min(1), action: z.string().min(1) })),
      touch: z.array(z.object({ keys: z.string().min(1), action: z.string().min(1) })),
    }),
    faq: z.array(z.object({ question: z.string().min(1), answer: z.string().min(1) })),
    links: z.array(z.object({ label: z.string().min(1), url: z.url() })),
  }),
});

/** Dated notes shown on /updates/ and in the RSS feed. */
const updates = defineCollection({
  loader: glob({
    pattern: '*.md',
    base: './src/content/updates',
    generateId: ({ entry }) => entry.replace(/\.md$/, ''),
  }),
  schema: z.object({
    title: z.string().min(1),
    date: z.coerce.date(),
    summary: z.string().min(1),
    kind: z.enum(['site', 'release', 'update']).default('update'),
    game: z.string().optional(),
  }),
});

export const collections = { games, updates };
