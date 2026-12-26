import type { APIRoute } from 'astro';
import {
  aboutFaqs,
  browserGamesFaqs,
  catalogFaqs,
  contactFaqs,
  faqHubGroups,
  freeOnlineGamesFaqs,
  gamesForKidsFaqs,
  homeFaqs,
  noDownloadGamesFaqs,
  updatesFaqs,
  type FaqItem,
} from '../data/faq';
import { CONTENT_UPDATED, LEGAL_UPDATED, SITE } from '../data/site';
import { formatDate, isoDay } from '../lib/format';
import { gamePath, getGames, getUpdates, statusLabel } from '../lib/games';

/**
 * /llms-full.txt — the whole catalog in one markdown file for agents that want
 * to read everything in a single fetch. `llms-full.txt` is an ecosystem
 * convention (the llms.txt spec itself defines only llms.txt); this file uses
 * the common per-page grammar declared in the header comment:
 *
 *   # Title
 *   Source: <url>
 *   <blank>
 *   body
 *
 * Generated from the same content collections and FAQ data as the HTML pages.
 */
function faqBlocks(items: FaqItem[]): string {
  return items.map((item) => `### ${item.question}\n\n${item.answer}`).join('\n\n');
}

export const GET: APIRoute = async () => {
  const games = await getGames();
  const updates = await getUpdates();

  const sections: string[] = [];

  /* ------------------------------------------------------------ footer ----- */
  const footer = [
    '# Site facts',
    '',
    `Source: ${SITE.url}/about/`,
    '',
    `- Site: ${SITE.name} — ${SITE.url}/`,
    '- Publisher: Ceptile Games, a division of Ceptile — https://ceptile.com/',
    `- Founded by: Shaurya Agarwal (Ceptile)`,
    `- Contact: ${SITE.email}`,
    '- Architecture: static HTML, one stylesheet and a small same-origin script, served from Cloudflare Pages. Every page works without JavaScript.',
    '- Privacy: the catalog shows ads through Google AdSense and measures aggregate traffic with Google Tag Manager and Google Analytics (which may use cookies); the only first-party client storage is three localStorage keys (settings, recently played, saved games).',
    '- Money: every game is free to play and ad-funded; ads are shown inside the game on the game’s own address. No in-game purchases, no loot boxes, no subscriptions.',
    '- Accounts: none on this site and none in the games; progress is saved in the visitor’s browser.',
    `- Content last revised: ${formatDate(CONTENT_UPDATED)}. Legal pages: ${formatDate(LEGAL_UPDATED)}.`,
    '',
    '# About Ceptile Games',
    '',
    `Source: ${SITE.url}/about/`,
    '',
    'Ceptile Games is the games division of Ceptile, the company behind the Ceptile AI search engine at ceptile.com. Ceptile was founded by Shaurya Agarwal and builds AI search and browser tools. Ceptile Games applies the same approach to play: fast, private by default and free of clutter.',
    '',
    'We build browser games — the kind you can start during a coffee break without installing anything. The games use modern web standards such as WebGL, so they run on a laptop, a phone, a tablet and a Chromebook from the same address. Every game is free to play and funded by advertising shown inside the game; there are no accounts to create, no paywalls and no energy timers.',
    '',
    'The catalog opened on 22 December 2026. Every title gets a page here with its controls, platforms, screenshots and answers to common questions. More browser games are in development and will be added on launch day.',
    '',
    '# Contact',
    '',
    `Source: ${SITE.url}/contact/`,
    '',
    `Email ${SITE.email} for game support, privacy requests, security disclosures, press and partnerships. There is no contact form: the catalog runs no server and no database. The team aims to reply within two working days. Security disclosures follow ${SITE.url}/.well-known/security.txt.`,
    '',
    '# Privacy Policy (summary)',
    '',
    `Source: ${SITE.url}/privacy/`,
    '',
    'The full policy is at the source URL. In short: the catalog shows ads through Google AdSense, a third-party script that may use cookies and web beacons to serve and measure ads. We use Google Tag Manager with Google Analytics to measure aggregate traffic. The site stores three localStorage keys in the visitor’s browser (appearance settings, up to eight recently opened game ids and saved game ids) which are never transmitted. Cloudflare Pages, the host, processes standard server logs. Emails sent to support are used only to reply. Advertising inside each game is covered by that game’s own privacy policy. The policy lists GDPR and CCPA/CPRA rights and the contact address for requests.',
    '',
    '# Terms & Conditions (summary)',
    '',
    `Source: ${SITE.url}/terms/`,
    '',
    'The full terms are at the source URL. In short: the catalog is free to use and informational; games are separate products with their own terms on their own addresses (Planet’s are at https://planet.ceptile.com/terms and https://planet.ceptile.com/privacy-policy). Visitors may browse, share links and quote briefly with credit, and may not copy, scrape abusively, attack or misuse the site. Names, logos, text, code and artwork belong to Ceptile or its licensors. The site is provided “as is”; nothing removes rights under mandatory consumer law.',
    '',
    '# Machine-readable files',
    '',
    `Source: ${SITE.url}/llms.txt`,
    '',
    `- ${SITE.url}/llms.txt — concise site guide for agents`,
    `- ${SITE.url}/sitemap.xml — XML sitemap of every indexable page`,
    `- ${SITE.url}/rss.xml and ${SITE.url}/atom.xml — release-notes feeds`,
    `- ${SITE.url}/robots.txt — crawl rules (all crawlers welcome)`,
    `- ${SITE.url}/.well-known/security.txt — vulnerability disclosure contact`,
    '',
    '# Ceptile ecosystem',
    '',
    'Source: https://ceptile.com/',
    '',
    '- Ceptile AI Search — https://ceptile.com/ — an AI search engine with real-time web search, verifiable live citations and conversational research.',
    '- Ceptile Chat — https://chat.ceptile.com/ — free, private online messaging with @username accounts, automatic end-to-end encryption and disappearing messages.',
    '- Ceptile AI Detector — https://aidetector.ceptile.com/ — a free, private AI checker for text, images, video and audio that runs in your browser with no login.',
    '- Ceptile WebPage Builder — https://webpage.ceptile.com/ — a free drag-and-drop webpage maker with no signup and instant HTML or PDF export.',
    '- Ceptile Calculators — https://calculators.ceptile.com/ — 2,331 free, private online calculators and converters for money, health, construction, units, dates and more, with no signup.',
    '- DecodeWord — https://decodeword.ceptile.com/ — a text-to-secret-code tool with password chains, stealth prose, timers and QR codes.',
    '',
  ];
  sections.push(footer.join('\n'));

  /* ------------------------------------------------------------- header ---- */
  const header: string[] = [
    '<!-- llms-full grammar: mintlify — per page: "# Title" / "Source: <url>" / blank / body. Generated at build time from the same data as the pages. -->',
    '',
    '# Ceptile Games — full text for language models',
    '',
    `> ${SITE.name} (${SITE.url}/) is the games division of Ceptile. It publishes free browser games that open in a tab: no download, no install, no account. Games are free and ad-funded, with ads shown inside each game on that game’s own address. The catalog shows ads through Google AdSense and measures aggregate traffic with Google Tag Manager and Google Analytics. This file contains every game, every answer on the site and every release note.`,
    '',
    'Source: https://games.ceptile.com/llms-full.txt',
    '',
    `# Home`,
    '',
    `Source: ${SITE.url}/`,
    '',
    'Ceptile Games makes free browser games that open in a tab. The catalog lists every title with its controls, platforms, saving behaviour and answers to common questions. Every page is static, works without JavaScript and loads only Google AdSense and Google Tag Manager with Google Analytics as third-party scripts. Games are free to play and funded by advertising shown inside each game; there are no accounts, paywalls, in-game purchases or energy timers.',
    '',
  ];
  sections.unshift(header.join('\n'));

  /* -------------------------------------------------------------- games ---- */
  for (const game of games) {
    const d = game.data;
    const lines = [
      `# ${d.name}`,
      '',
      `Source: ${SITE.url}${gamePath(game)}`,
      '',
      d.summary,
      '',
      `- Play: ${d.url}`,
      `- Status: ${statusLabel(d.status)} (released ${d.releasedOn}, updated ${d.updatedOn})`,
      `- Publisher: ${d.publisher}`,
      `- Genres: ${d.genres.join(', ')}`,
      `- Tags: ${d.tags.join(', ')}`,
      `- Price: ${d.price}`,
      `- Players: ${d.players}`,
      `- Platforms: ${d.platforms.join(', ')}`,
      `- Technology: ${d.tech.join(', ')}`,
      `- Languages: ${d.languages} (${d.languageCodes.join(', ')})`,
      `- Offline play: ${d.offline ? 'Yes — installable as a Progressive Web App' : 'No'}`,
      `- Advertising: ${d.ads ? 'Yes, inside the game on its own address' : 'No'}`,
      `- Accounts: ${d.accounts ? 'Yes' : 'No'}`,
      '',
      `## About ${d.name}`,
      '',
      d.about.join('\n\n'),
      '',
      '## Features',
      '',
      ...d.features.map((feature) => `- **${feature.title}** — ${feature.text}`),
      '',
      '## Controls',
      '',
      '### Keyboard',
      '',
      ...d.controls.keyboard.map((control) => `- ${control.keys}: ${control.action}`),
      '',
      '### Touch',
      '',
      ...d.controls.touch.map((control) => `- ${control.keys}: ${control.action}`),
      '',
      `## Questions about ${d.name}`,
      '',
      faqBlocks(d.faq),
      '',
    ];
    sections.push(lines.join('\n'));
  }

  /* ------------------------------------------------------------ catalog ---- */
  sections.push(
    [
      '# Catalog and guide pages',
      '',
      `Source: ${SITE.url}/games/`,
      '',
      `The catalog lists ${games.length} ${games.length === 1 ? 'title' : 'titles'} with search, genre filters, sorting and saved games:`,
      '',
      ...games.map((game) => `- [${game.data.name}](${SITE.url}${gamePath(game)}): ${game.data.tagline}`),
      '',
      `## Free online games — ${SITE.url}/free-online-games/`,
      '',
      'What free online games are, how the Ceptile Games catalog works, why the games are free (advertising shown inside the game), and what is free to play right now.',
      '',
      `## Browser games — ${SITE.url}/browser-games/`,
      '',
      'What browser games are, what makes a good one, and how modern WebGL 3D games run in a tab without a download.',
      '',
      `## No-download games — ${SITE.url}/no-download-games/`,
      '',
      'Why instant-play browser games are faster and safer than downloads, and how a game can optionally be installed for offline play.',
      '',
      `## Free games for kids — ${SITE.url}/games-for-kids/`,
      '',
      'A parent-friendly guide to accounts, ads, content, offline play and classroom or Chromebook use in Ceptile Games titles.',
      '',
      `## Press kit — ${SITE.url}/press/`,
      '',
      'Logos, app icons, screenshots, brand colours, facts and boilerplate for media coverage of Ceptile Games and Planet.',
      '',
    ].join('\n'),
  );

  /* ---------------------------------------------------------------- FAQ ---- */
  const faqGroups: { title: string; items: FaqItem[] }[] = [
    { title: 'Home page questions', items: homeFaqs },
    ...faqHubGroups.map((group) => ({ title: group.title, items: group.items })),
    { title: 'Free online games page questions', items: freeOnlineGamesFaqs },
    { title: 'Browser games page questions', items: browserGamesFaqs },
    { title: 'No-download games page questions', items: noDownloadGamesFaqs },
    { title: 'Games for kids page questions', items: gamesForKidsFaqs },
    { title: 'Catalog page questions', items: catalogFaqs },
    { title: 'About page questions', items: aboutFaqs },
    { title: 'Contact page questions', items: contactFaqs },
    { title: 'Updates page questions', items: updatesFaqs },
  ];
  const totalFaqs =
    faqGroups.reduce((sum, group) => sum + group.items.length, 0) +
    games.reduce((sum, game) => sum + game.data.faq.length, 0);

  const faqLines = [
    '# Frequently asked questions',
    '',
    `Source: ${SITE.url}/faq/`,
    '',
    `Every answered question on the site (${totalFaqs} in total, including the game questions above), grouped by the page it appears on.`,
    '',
  ];
  for (const group of faqGroups) {
    faqLines.push(`## ${group.title}`, '', faqBlocks(group.items), '');
  }
  sections.push(faqLines.join('\n'));

  /* ------------------------------------------------------------ updates ---- */
  const updateLines = [
    '# Updates',
    '',
    `Source: ${SITE.url}/updates/`,
    '',
    'Release notes for Ceptile Games and its titles, newest first.',
    '',
  ];
  for (const update of updates) {
    updateLines.push(
      `## ${update.data.title} — ${isoDay(update.data.date)} (${update.data.kind})`,
      '',
      (update.body ?? update.data.summary).trim(),
      '',
    );
  }
  sections.push(updateLines.join('\n'));

  return new Response(`${sections.join('\n')}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
