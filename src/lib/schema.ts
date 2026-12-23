import { SITE } from '../data/site';
import { gamePath, type Game } from './games';

export const ORG_ID = `${SITE.url}/#organization`;
export const WEBSITE_ID = `${SITE.url}/#website`;

function absolute(path: string): string {
  return new URL(path, SITE.url).toString();
}

export function organizationSchema(): Record<string, unknown> {
  return {
    '@type': 'Organization',
    '@id': ORG_ID,
    name: SITE.name,
    url: `${SITE.url}/`,
    logo: {
      '@type': 'ImageObject',
      url: `${SITE.url}/web-app-manifest-512x512.png`,
      width: 512,
      height: 512,
    },
    email: SITE.email,
    description: SITE.description,
    foundingDate: SITE.launched,
    parentOrganization: {
      '@type': 'Organization',
      name: SITE.parent.name,
      url: SITE.parent.url,
    },
    sameAs: SITE.ecosystem.map((item) => item.url),
  };
}

export function websiteSchema(): Record<string, unknown> {
  return {
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    name: SITE.name,
    url: `${SITE.url}/`,
    description: SITE.description,
    inLanguage: SITE.locale,
    publisher: { '@id': ORG_ID },
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${SITE.url}/games/?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

export function webPageSchema(options: {
  path: string;
  name: string;
  description: string;
}): Record<string, unknown> {
  return {
    '@type': 'WebPage',
    '@id': `${absolute(options.path)}#webpage`,
    url: absolute(options.path),
    name: options.name,
    description: options.description,
    inLanguage: SITE.locale,
    isPartOf: { '@id': WEBSITE_ID },
    publisher: { '@id': ORG_ID },
  };
}

export function collectionPageSchema(options: {
  path: string;
  name: string;
  description: string;
}): Record<string, unknown> {
  return {
    '@type': 'CollectionPage',
    '@id': `${absolute(options.path)}#webpage`,
    url: absolute(options.path),
    name: options.name,
    description: options.description,
    inLanguage: SITE.locale,
    isPartOf: { '@id': WEBSITE_ID },
    about: { '@id': ORG_ID },
    publisher: { '@id': ORG_ID },
  };
}

export function breadcrumbSchema(
  items: { name: string; path: string }[],
): Record<string, unknown> {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absolute(item.path),
    })),
  };
}

export function faqSchema(items: { question: string; answer: string }[]): Record<string, unknown> {
  return {
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: { '@type': 'Answer', text: item.answer },
    })),
  };
}

export function gameSchema(game: Game, imagePath: string): Record<string, unknown> {
  const d = game.data;
  return {
    '@type': 'VideoGame',
    '@id': `${absolute(gamePath(game))}#game`,
    name: d.name,
    url: d.url,
    mainEntityOfPage: absolute(gamePath(game)),
    description: d.summary,
    image: absolute(imagePath),
    screenshot: absolute(imagePath),
    genre: d.genres,
    keywords: [d.name, ...d.genres, ...d.tags, 'free online game', 'browser game', 'no download'].join(', '),
    featureList: d.features.map((feature) => feature.title),
    gamePlatform: d.platforms,
    playMode: 'SinglePlayer',
    applicationCategory: 'Game',
    applicationSubCategory: 'Browser game',
    operatingSystem: 'Any modern web browser',
    isAccessibleForFree: true,
    inLanguage: d.languageCodes,
    datePublished: d.releasedOn,
    dateModified: d.updatedOn,
    author: { '@id': ORG_ID },
    publisher: { '@id': ORG_ID },
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
      url: d.url,
    },
    sameAs: [d.url, ...d.links.map((link) => link.url)],
  };
}

export function itemListSchema(
  games: Game[],
  path: string,
  name = 'Ceptile Games catalog',
): Record<string, unknown> {
  return {
    '@type': 'ItemList',
    name,
    url: absolute(path),
    numberOfItems: games.length,
    itemListElement: games.map((game, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: game.data.name,
      url: absolute(gamePath(game)),
    })),
  };
}
