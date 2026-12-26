/**
 * Single source of truth for site-wide facts.
 * Change a value here and every page, feed and structured-data block follows.
 */
export const SITE = {
  name: 'Ceptile Games',
  domain: 'games.ceptile.com',
  url: 'https://games.ceptile.com',
  title: 'Online Games — Play Free Games in Your Browser | Ceptile Games',
  tagline: 'Free browser games that open in a tab.',
  description:
    'Play free online games and browser games at Ceptile Games. Planet, a 3D off-road game, runs in your tab — free games with no download, no login, no install.',
  email: 'support@ceptile.com',
  securityEmail: 'support@ceptile.com',
  launched: '2026-12-22',
  themeColor: '#101014',
  locale: 'en',
  /** Where players go to play the first release. Kept here so it is never mistyped. */
  parent: {
    name: 'Ceptile',
    url: 'https://ceptile.com/',
    description:
      'Ceptile is an AI-powered search engine with real-time web search, verifiable live citations and conversational research.',
  },
  ecosystem: [
    {
      name: 'Ceptile AI Search',
      url: 'https://ceptile.com/',
      description:
        'An AI search engine with real-time web search, verifiable live citations and conversational research.',
    },
    {
      name: 'Ceptile Chat',
      url: 'https://chat.ceptile.com/',
      description:
        'Free, private online messaging with @username accounts, automatic end-to-end encryption and disappearing messages.',
    },
    {
      name: 'Ceptile AI Detector',
      url: 'https://aidetector.ceptile.com/',
      description:
        'A free, private AI checker for text, images, video and audio that runs in your browser with no login.',
    },
    {
      name: 'Ceptile WebPage Builder',
      url: 'https://webpage.ceptile.com/',
      description:
        'A free drag-and-drop webpage maker with no signup and instant HTML or PDF export.',
    },
    {
      name: 'Ceptile Calculators',
      url: 'https://calculators.ceptile.com/',
      description:
        '2,331 free, private online calculators and converters for money, health, construction, units, dates and more, with no signup.',
    },
    {
      name: 'DecodeWord',
      url: 'https://decodeword.ceptile.com/',
      description:
        'A text-to-secret-code tool with password chains, stealth prose, timers and QR codes.',
    },
  ],
} as const;

export const NAV_LINKS = [
  { label: 'Games', href: '/games/' },
  { label: 'Updates', href: '/updates/' },
  { label: 'About', href: '/about/' },
  { label: 'Contact', href: '/contact/' },
] as const;

export const LEGAL_UPDATED = '2026-12-26';

/**
 * Date the editorial copy (home, catalog, landing pages, FAQ, press, about,
 * contact) was last meaningfully revised. Drives sitemap <lastmod> for those
 * pages. Games use their own `updatedOn`; the legal pages use LEGAL_UPDATED;
 * /updates/ uses the newest update entry.
 */
export const CONTENT_UPDATED = '2026-12-26';
