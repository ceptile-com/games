import type { APIRoute } from 'astro';
import { SITE } from '../data/site';
import {
  aboutFaqs,
  browserGamesFaqs,
  catalogFaqs,
  contactFaqs,
  faqHubAll,
  faqHubGroups,
  freeOnlineGamesFaqs,
  gamesForKidsFaqs,
  homeFaqs,
  noDownloadGamesFaqs,
  updatesFaqs,
} from '../data/faq';
import { gamePath, getGames } from '../lib/games';

/**
 * /llms.txt — site guide for language models and agents, following the
 * llms.txt proposal (v2.1): H1 name, blockquote summary, `Base URL:` line,
 * then H2 sections of markdown link lists, with `## Optional` last.
 *
 * Generated from the same data as the pages, so counts and links never drift.
 * Google Search ignores llms.txt; assistants and coding agents read it.
 */
export const GET: APIRoute = async () => {
  const games = await getGames();

  const totalFaqs =
    homeFaqs.length +
    faqHubAll.length +
    freeOnlineGamesFaqs.length +
    browserGamesFaqs.length +
    noDownloadGamesFaqs.length +
    gamesForKidsFaqs.length +
    catalogFaqs.length +
    aboutFaqs.length +
    contactFaqs.length +
    updatesFaqs.length +
    games.reduce((sum, game) => sum + game.data.faq.length, 0);

  const gameLines = games.flatMap((game) => {
    const d = game.data;
    return [
      `- [${d.name} — game page](${SITE.url}${gamePath(game)}): ${d.summary}`,
      `- [${d.name} — play now](${d.url}): The live game, free to play in the browser at its own address.`,
    ];
  });

  const lines = [
    '# Ceptile Games',
    '',
    `> ${SITE.name} is the games division of Ceptile, the company behind the Ceptile AI search engine at ceptile.com. It publishes free browser games that open in a tab and need no download, no install and no account. Games are ad-funded: advertisements run inside each game, on that game's own address. This catalog at https://games.ceptile.com/ shows ads through Google AdSense and measures aggregate traffic with Google Tag Manager and Google Analytics. The first release is Planet, an endless 3D off-road driving game at https://planet.ceptile.com/.`,
    '',
    'Base URL: https://games.ceptile.com/',
    '',
    'Facts an agent can rely on:',
    '',
    '- Publisher: Ceptile Games, a division of Ceptile — https://ceptile.com/',
    '- Contact: support@ceptile.com',
    '- Every page on this site is static HTML served from Cloudflare Pages and is readable without JavaScript. The site shows ads through Google AdSense and measures aggregate traffic with Google Tag Manager and Google Analytics (which may use cookies).',
    '- There are no accounts, no purchases, no loot boxes and no leaderboards on this site.',
    '- Each game has its own address, its own privacy policy and stores progress in the visitor’s browser.',
    '- The catalog is in English. Planet itself is playable in 13 languages.',
    `- The site has ${totalFaqs} answered questions across its pages, all included in full in https://games.ceptile.com/llms-full.txt.`,
    '- Feeds: https://games.ceptile.com/rss.xml and https://games.ceptile.com/atom.xml',
    '',
    '## Games',
    '',
    ...gameLines,
    '',
    '## Site pages',
    '',
    '- [Home](https://games.ceptile.com/): What Ceptile Games is, the free games catalog and the rules every release follows.',
    '- [All games](https://games.ceptile.com/games/): Every title published by Ceptile Games, with search, genre filter, sorting and saved games.',
    '- [Free online games](https://games.ceptile.com/free-online-games/): What free online games are, how the catalog works and what is free to play right now.',
    '- [Best free online games](https://games.ceptile.com/best-free-online-games/): How the best free online games and best browser games are judged, and what to play first.',
    '- [Online games for PC](https://games.ceptile.com/online-games-for-pc/): Free games for PC with no download, no install and no login — browsers, keyboards and system requirements.',
    '- [Browser games](https://games.ceptile.com/browser-games/): What browser games are, what makes a good one, and how WebGL 3D runs in a tab.',
    '- [No-download games](https://games.ceptile.com/no-download-games/): Free online games with no downloads, why instant play is faster and safer, and optional offline install.',
    '- [Free games for kids](https://games.ceptile.com/games-for-kids/): A parent-friendly guide to accounts, ads, content and classroom or Chromebook use.',
    `- [FAQ](https://games.ceptile.com/faq/): ${faqHubAll.length} answers grouped into ${faqHubGroups.length} topics — about the studio, ads, controls, saves, kids, technical help and Planet.`,
    '- [Updates](https://games.ceptile.com/updates/): Release notes for Ceptile Games and every title in the catalog.',
    '- [Press kit](https://games.ceptile.com/press/): Logos, app icons, screenshots, brand colours, facts and boilerplate for media coverage.',
    '',
    '## Company and policies',
    '',
    '- [About](https://games.ceptile.com/about/): The games division, who founded Ceptile, how the site and games are built, and the wider Ceptile suite.',
    '- [Contact](https://games.ceptile.com/contact/): Support, privacy, security and press contacts — one email address, no contact form.',
    '- [Privacy Policy](https://games.ceptile.com/privacy/): How the catalog handles data — Google AdSense advertising and cookies, local storage, hosting logs and your rights; games have their own policies.',
    '- [Terms & Conditions](https://games.ceptile.com/terms/): Terms for using the catalog website. Each game has its own terms.',
    '',
    '## Feeds and machine-readable files',
    '',
    '- [llms-full.txt](https://games.ceptile.com/llms-full.txt): The full text of the catalog — every game, every answer and every release note — in one markdown file.',
    '- [sitemap.xml](https://games.ceptile.com/sitemap.xml): XML sitemap listing every indexable page with its real last-modified date and images.',
    '- [RSS feed](https://games.ceptile.com/rss.xml): Release notes feed in RSS 2.0.',
    '- [Atom feed](https://games.ceptile.com/atom.xml): The same release notes feed in Atom 1.0.',
    '- [robots.txt](https://games.ceptile.com/robots.txt): Crawl rules — every crawler is welcome; only error pages and edge assets are excluded.',
    '- [Security contact](https://games.ceptile.com/.well-known/security.txt): How to report a vulnerability responsibly (RFC 9116).',
    '',
    '## Ceptile ecosystem',
    '',
    '- [Ceptile AI Search](https://ceptile.com/): An AI search engine with real-time web search, verifiable live citations and conversational research.',
    '- [Ceptile Chat](https://chat.ceptile.com/): Free, private online messaging with @username accounts, automatic end-to-end encryption and disappearing messages.',
    '- [Ceptile AI Detector](https://aidetector.ceptile.com/): A free, private AI checker for text, images, video and audio that runs in your browser with no login.',
    '- [Ceptile WebPage Builder](https://webpage.ceptile.com/): A free drag-and-drop webpage maker with no signup and instant HTML or PDF export.',
    '- [Ceptile Calculators](https://calculators.ceptile.com/): 2,331 free, private online calculators and converters for money, health, construction, units, dates and more, with no signup.',
    '- [DecodeWord](https://decodeword.ceptile.com/): A text-to-secret-code tool with password chains, stealth prose, timers and QR codes.',
    '',
    '## Languages',
    '',
    'The home page, the all-games catalog (/games/) and the Planet page (/games/planet/) are available in 13 languages; each has its own fully translated page and hreflang cluster:',
    '',
    '- [English](https://games.ceptile.com/): Default language for the whole site.',
    '- [हिन्दी (Hindi)](https://games.ceptile.com/hi/)',
    '- [Español](https://games.ceptile.com/es/)',
    '- [日本語](https://games.ceptile.com/ja/)',
    '- [Français](https://games.ceptile.com/fr/)',
    '- [Deutsch](https://games.ceptile.com/de/)',
    '- [Português (Brasil)](https://games.ceptile.com/pt-br/)',
    '- [한국어](https://games.ceptile.com/ko/)',
    '- [Italiano](https://games.ceptile.com/it/)',
    '- [简体中文](https://games.ceptile.com/zh-cn/)',
    '- [繁體中文](https://games.ceptile.com/zh-tw/)',
    '- [العربية](https://games.ceptile.com/ar/)',
    '- [Русский](https://games.ceptile.com/ru/)',
    '',
    '## Optional',
    '',
    '',
    '- [Ceptile contact](https://ceptile.com/contact): Questions about Ceptile’s other tools are handled through the Ceptile contact page.',
    '',
  ];

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
