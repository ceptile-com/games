import type { FaqItem } from './types';

export const catalogFaqs: FaqItem[] = [
  {
    question: 'How do I find a game in the catalog?',
    answer:
      'Use the search box to type a name, genre or tag, pick a genre pill to narrow the list, or change the sort order. Every game card links straight to Play and to its full page with controls, features and answers.',
  },
  {
    question: 'Can I search by genre or sort the list?',
    answer:
      'Yes. Search matches names, taglines, genres and tags, and filters appear as pills as soon as the catalog has more than one genre. Sort by Featured, Newest first or A to Z.',
  },
  {
    question: 'Can I share a filtered catalog link?',
    answer:
      'Yes. Search, genre and sort are written into the page address as you filter, so copying the link from your browser bar opens the same view for whoever you send it to.',
  },
  {
    question: 'Are the games in the catalog free?',
    answer:
      'Every title listed here is free to play in your browser and needs no account or download. Games are funded by ads shown inside them, and this catalog page shows ads through Google AdSense.',
  },
  {
    question: 'How often are new games added?',
    answer:
      'Games are added on launch day, each with its own page, cover art, controls and FAQ. Release notes are posted on the Updates page and in the RSS feed.',
  },
  {
    question: 'Can I play these free games on PC, phone and Chromebook?',
    answer:
      'Yes. Every title in this online games list is a browser game, so the same address works on Windows, macOS, Linux, ChromeOS, iOS and Android. See the online games for PC guide for keyboard controls and desktop details.',
  },
  {
    question: 'What is the best free online game in the catalog?',
    answer:
      'Planet is the first release and the featured title: an endless 3D off-road driving game with evolving vehicles, eight alien biomes and a daily challenge. Our guide to the best free online games explains how every title is judged.',
  },
  {
    question: 'Do the games need Flash, a plug-in or a download?',
    answer:
      'No. The games use HTML5, WebGL and JavaScript, which are built into modern browsers. There is no Flash, no extension, no plug-in and no download, and the catalog works on a Chromebook or school laptop without installing anything.',
  },
];

export const aboutFaqs: FaqItem[] = [
  {
    question: 'What is Ceptile Games?',
    answer:
      'Ceptile Games is the games division of Ceptile. It builds small, fast browser games that open in a tab with no download and no account, starting with Planet, an endless 3D off-road driving game.',
  },
  {
    question: 'Who is behind Ceptile Games?',
    answer:
      'The same team behind Ceptile (ceptile.com), an AI-powered search engine with real-time web search and verifiable live citations. Ceptile was founded by Shaurya Agarwal, and Ceptile Games is one of several Ceptile products, alongside Ceptile Chat, Ceptile AI Detector, Ceptile WebPage Builder, Ceptile Calculators and DecodeWord.',
  },
  {
    question: 'How are Ceptile Games built?',
    answer:
      'The games use modern web standards such as WebGL2, and the catalog is a static site served from Cloudflare’s edge network. There is no application server, no database and no first-party ad code; ads are served by Google AdSense, and every page is readable without JavaScript.',
  },
  {
    question: 'How does Ceptile Games make money?',
    answer:
      'Games are free to play and funded by advertising shown inside each game on its own address. The catalog website also shows ads through Google AdSense and carries no sponsorships; there are no paywalls or subscriptions in any game.',
  },
  {
    question: 'Does Ceptile Games accept game submissions or partnerships?',
    answer:
      'There is no open submissions portal yet. For publishing, press or partnership questions, email support@ceptile.com with a short description and a link to what you have made.',
  },
  {
    question: 'How can I keep up with new releases?',
    answer:
      'Follow the Updates page or subscribe to its RSS feed. New games appear in the catalog on launch day and every release gets a short note with what changed.',
  },
];

export const contactFaqs: FaqItem[] = [
  {
    question: 'How quickly does Ceptile Games reply?',
    answer:
      'We aim to reply within two working days. Including your device, browser and the exact step where something went wrong helps us answer in the first message instead of asking follow-up questions.',
  },
  {
    question: 'How do I report a bug in a game?',
    answer:
      'Email support@ceptile.com with the game name, what you were doing, what happened and, if you can, a screenshot. Bug reports about controls, loading or saves are read first by the team that builds the game.',
  },
  {
    question: 'How do I make a privacy request?',
    answer:
      'Email support@ceptile.com with the subject “Privacy request”. This website stores nothing about you, and games keep saves in your own browser, so there is usually nothing to export or erase — but we answer every request.',
  },
  {
    question: 'How do I report a security vulnerability?',
    answer:
      'Email support@ceptile.com with the subject “Security disclosure”. Our security.txt at /.well-known/security.txt lists the same address and the disclosure policy. Please include enough detail to reproduce the issue and give us time to fix it before publishing.',
  },
  {
    question: 'Where do I get help with other Ceptile products?',
    answer:
      'Ceptile AI Search, Ceptile Chat, Ceptile AI Detector, Ceptile WebPage Builder, Ceptile Calculators and DecodeWord each have their own site and support information. Start at ceptile.com to reach the rest of the Ceptile suite.',
  },
];

export const updatesFaqs: FaqItem[] = [
  {
    question: 'How often does Ceptile Games post updates?',
    answer:
      'Whenever a game or the site changes in a way worth knowing about: a new release, a new feature or a new page. Every entry is dated and kept here, so the page doubles as a changelog.',
  },
  {
    question: 'How do I subscribe to updates?',
    answer:
      'Use the RSS feed at /rss.xml in any RSS reader. Every update entry is included, and the feed is also listed on the page so you can subscribe in one click.',
  },
  {
    question: 'Will new games be announced here first?',
    answer:
      'Yes. A new browser game gets a release note on this page on launch day and a page in the catalog at the same time, so this is the earliest place to hear about it.',
  },
  {
    question: 'Where can I find notes for one specific game?',
    answer:
      'Each game page describes that title’s features, controls and platforms, and update entries that mention a game link directly to its page. You can also browse the whole catalog for everything live today.',
  },
];
