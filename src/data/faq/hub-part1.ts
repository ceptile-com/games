import type { FaqGroup } from './types';

/** FAQ hub, part 1: about, pricing, getting started, controls and saves. */
export const hubGroupsPart1: FaqGroup[] = [
  {
    id: 'about',
    title: 'About Ceptile Games',
    description: 'Who makes these games, what Ceptile is, and how the catalog works.',
    items: [
      {
        question: 'What is Ceptile Games?',
        answer:
          'Ceptile Games is the games division of Ceptile. It builds and publishes free browser games that open in a tab — no download, no install and no account. Planet, an endless 3D off-road driving game, is the first release.',
      },
      {
        question: 'Who owns Ceptile Games?',
        answer:
          'Ceptile Games is a product of Ceptile, the company behind the Ceptile AI search engine at ceptile.com. Ceptile was founded by Shaurya Agarwal, and the same team builds the games and the rest of the Ceptile suite.',
      },
      {
        question: 'What is Ceptile?',
        answer:
          'Ceptile (ceptile.com) is an AI-powered search engine. It searches the live web, ranks primary sources and answers with verifiable live citations and conversational follow-ups.',
      },
      {
        question: 'What other products does Ceptile make?',
        answer:
          'Alongside Ceptile Games, the suite includes Ceptile AI Search (ceptile.com), Ceptile Chat for private encrypted messaging, Ceptile AI Detector for text, images, video and audio, Ceptile WebPage Builder, Ceptile Calculators for everyday maths, money and unit conversions, and DecodeWord. Each is an independent product with its own page and policies.',
      },
      {
        question: 'Is Ceptile Games the same as Ceptile AI Search?',
        answer:
          'No. Ceptile AI Search answers questions from the live web with citations. Ceptile Games is the division that builds browser games. Both are made by the same company, so this catalog is always a click away from ceptile.com.',
      },
      {
        question: 'How is Ceptile Games different from other game portals?',
        answer:
          'Portals like Poki or CrazyGames host thousands of games from many developers. Ceptile Games is a small studio catalog: every title is our own, every game is free and ad-supported inside the game, and this catalog site shows ads through Google AdSense and measures aggregate traffic with Google Tag Manager and Google Analytics — nothing else.',
      },
      {
        question: 'How can I contact Ceptile Games?',
        answer:
          'Email support@ceptile.com. It is the same address for game support, privacy requests, security disclosures and press questions, and the contact page explains what to include.',
      },
    ],
  },
  {
    id: 'free',
    title: 'Free games, pricing and ads',
    description: 'Exactly what “free” means here, and how the games are funded.',
    items: [
      {
        question: 'Are all the games on Ceptile Games free?',
        answer:
          'Yes. Every game in the catalog is free to play from start to finish. There are no paywalls, no premium tiers and no purchases needed to unlock anything.',
      },
      {
        question: 'Why are the games free?',
        answer:
          'The games are funded by advertising shown inside them. Ads cover development and hosting, so players never pay. There are no loot boxes, no energy timers and no subscriptions.',
      },
      {
        question: 'Do I have to pay for anything inside a game?',
        answer:
          'No. In Planet, vehicles, wheels, nitro racks, armour, paint and decals are earned by playing with the Coins, Gems, Elixir and Relics you collect on the road. There is nothing to buy.',
      },
      {
        question: 'Are there loot boxes, energy timers or forced ads in the games?',
        answer:
          'There are no loot boxes and no energy timers that stop you playing. Games show advertising, which pays for them, but there is no paywall in front of a game and no purchase prompt that blocks progress.',
      },
      {
        question: 'Do I need an account or an email address to play?',
        answer:
          'No. There is nothing to sign up for, nothing to log into and no email address is requested. Saves stay in your browser on the device you use.',
      },
      {
        question: 'Does Ceptile Games have an app on the App Store or Google Play?',
        answer:
          'No, and you do not need one. Every game runs in your browser, and Planet can optionally be installed as a Progressive Web App from the browser menu so it opens like an app and works offline.',
      },
      {
        question: 'Can I block or skip ads?',
        answer:
          'Ads inside the games are what keep them free, so we ask you not to block them while playing. This catalog website also shows ads, served by Google AdSense, to pay for its own hosting.',
      },
    ],
  },
  {
    id: 'getting-started',
    title: 'Getting started',
    description: 'How to open a game, what you need, and which devices work.',
    items: [
      {
        question: 'How do I start playing a game?',
        answer:
          'Open the catalog, pick a game and press Play. The game opens on its own address in a new tab, and you can start within seconds — no install, no sign-up and no download.',
      },
      {
        question: 'Do I need to download or install anything to play?',
        answer:
          'No. Every game runs inside a modern browser. Nothing is installed on your computer or phone, and no browser extension or “player” is ever required.',
      },
      {
        question: 'Which browsers are supported?',
        answer:
          'Current versions of Chrome, Microsoft Edge, Firefox, Safari and other Chromium-based browsers on desktop, and the default browsers on iPhone, iPad and Android. A browser with WebGL2 support is recommended for 3D games like Planet.',
      },
      {
        question: 'What devices and operating systems can play Ceptile games?',
        answer:
          'Windows, macOS, Linux, ChromeOS, iOS and Android. Planet detects the device: keyboard controls on a desktop or Chromebook, touch controls on a phone or tablet, and the same address works on all of them.',
      },
      {
        question: 'Can I play on a Chromebook?',
        answer:
          'Yes. Planet runs in Chrome on any Chromebook, needs no installation, uses keyboard controls and can be installed as an offline app in one click.',
      },
      {
        question: 'Do I need a fast computer or a good graphics card?',
        answer:
          'No. Planet is designed for ordinary laptops, phones and tablets, and draws its 3D graphics through WebGL2 in the browser. If a device is struggling, close other tabs and turn off battery saver.',
      },
    ],
  },
  {
    id: 'controls',
    title: 'Controls and gameplay',
    description: 'Keyboard, touch, pause, cameras and restarting.',
    items: [
      {
        question: 'What are the keyboard controls in Planet?',
        answer:
          'W or the up arrow accelerates, S or the down arrow brakes and reverses, A and D or the left and right arrows steer, Space jumps, Shift fires nitro, V cycles the camera, G opens the Garage, M mutes audio, R restarts the planet and P or Esc pauses.',
      },
      {
        question: 'How do touch controls work on phones and tablets?',
        answer:
          'On a touch screen Planet shows left and right steering under your left thumb, and GAS, REV, JMP and NOS buttons under your right. Buttons release immediately if your thumb slides off them.',
      },
      {
        question: 'How do I pause, restart or mute a game?',
        answer:
          'In Planet press P or Esc to pause, R to restart the current planet and M to mute or unmute audio. On a computer you can also mute the browser tab itself.',
      },
      {
        question: 'What is the goal of Planet?',
        answer:
          'Follow the arrow in the sky to your objectives, collect what you find, then drive through the glowing Quantum Portal to reach the next planet. Every portal leads to a tougher world with new gravity, grip, weather and hazards.',
      },
      {
        question: 'How do I find the next objective or the portal?',
        answer:
          'A tilted 3D arrow above your truck always points to your nearest target or the unlocked portal, and the compass ribbon at the top shows your bearing, distance in metres and progress from the start.',
      },
      {
        question: 'How do I restore my hull when it is low?',
        answer:
          'At the start and end boundary of every planet there is a black hole singularity. Steer into it when your hull is low and a short dream sequence restores you to full integrity.',
      },
      {
        question: 'Can I change the camera angle?',
        answer:
          'Yes. Press V to cycle through four camera angles in Planet, from a close chase view to wider angles for spotting ramps and hazards.',
      },
    ],
  },
  {
    id: 'saves',
    title: 'Saving progress',
    description: 'Where your progress lives, how to reset it and what affects it.',
    items: [
      {
        question: 'Where is my progress saved?',
        answer:
          'In your own browser on the device you are playing on. Ceptile Games has no accounts and no server storing saves, so nothing about your progress leaves your device.',
      },
      {
        question: 'How do I reset my progress?',
        answer:
          'Clear the site data for the game in your browser settings, or use a private window for a fresh start. In Planet, clearing site data resets your vehicles, currencies and records on that device.',
      },
      {
        question: 'Can I move my save to another device or browser?',
        answer:
          'No. Because there is no account, progress stays in the browser where it was created. Installing Planet as an app on the same device keeps the same save.',
      },
      {
        question: 'Why did my progress disappear?',
        answer:
          'Usually because browser site data was cleared, the game was played in a private window, or it was opened in a different browser or on a different device. Each browser keeps its own storage.',
      },
      {
        question: 'Does playing in a private or incognito window keep my progress?',
        answer:
          'No. Private windows discard local storage when they close, so a save made there disappears. Play in a normal window to keep your progress.',
      },
    ],
  },
];
