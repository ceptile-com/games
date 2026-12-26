import type { FaqGroup } from './types';

/** FAQ hub, part 2: kids and safety, technical help, Planet, releases. */
export const hubGroupsPart2: FaqGroup[] = [
  {
    id: 'kids-safety',
    title: 'Kids, safety and privacy',
    description: 'What children can see and do, what data is stored, and how ads work.',
    items: [
      {
        question: 'Are Ceptile games safe for kids?',
        answer:
          'Our games are built to be safe by design: no chat, no social features, no accounts and no downloads. Planet is a single-player off-road driving game with no shooting or combat. We still suggest an adult looks at the game page with a younger child the first time.',
      },
      {
        question: 'Is there chat or multiplayer with strangers?',
        answer:
          'No. Every Ceptile game is single-player. There is no chat, no comments, no friend lists and no lobby, so children cannot be contacted by other players.',
      },
      {
        question: 'What data does this website collect?',
        answer:
          'We use Google Tag Manager with Google Analytics to measure aggregate traffic. Your display settings and a small “Played before” label are stored in your browser and never sent to us. The third-party scripts are Google AdSense and Google Tag Manager with Google Analytics, which may use cookies. Full details are in the privacy policy.',
      },
      {
        question: 'Can a browser game give my device a virus?',
        answer:
          'A browser game runs inside the browser sandbox. It cannot install software by itself, and Ceptile Games never asks you to download a file, an extension or a “player”. If any site asks for that before letting you play, close the tab.',
      },
      {
        question: 'Do you sell or share personal data?',
        answer:
          'No. This website holds no personal data to sell. Games keep saves in your browser, and advertising inside each game is covered by that game’s own privacy policy.',
      },
      {
        question: 'Are the games ad-supported, and what does that mean for children?',
        answer:
          'Yes. Free games need a way to pay for themselves, and ours uses ads inside the game rather than purchases or subscriptions. There are no loot boxes and no in-game store asking a child for money. Parents can review the game’s privacy page and the device’s ad settings.',
      },
      {
        question: 'Do I need to sign my child up for anything?',
        answer:
          'No. There is no account, no email and no profile. A child can play in the browser and their progress stays on that device only.',
      },
      {
        question: 'What should I do if I see something that looks wrong?',
        answer:
          'Email support@ceptile.com with the page address and a screenshot. We read every report and act on anything that looks off in a game or on this site.',
      },
    ],
  },
  {
    id: 'technical',
    title: 'Technical help',
    description: 'Loading problems, sound, performance and network restrictions.',
    items: [
      {
        question: 'A game is not loading — what should I try?',
        answer:
          'Check your internet connection, refresh the page, and make sure your browser is up to date. If the game still does not load, try another browser or disable extensions that block scripts on that page, then email support@ceptile.com with your device, browser and a screenshot.',
      },
      {
        question: 'The game is slow or laggy — how can I improve performance?',
        answer:
          'Close other tabs and apps, plug in or turn off battery saver, and use a current browser with hardware acceleration enabled. A desktop or laptop will usually run 3D games more smoothly than an older phone; on mobile, turning the device sideways gives the game the full screen.',
      },
      {
        question: 'There is no sound in the game — what should I check?',
        answer:
          'Tap or click the page once first, because browsers block audio until you interact. Then check that the tab is not muted, the device volume is up, and in Planet that M has not muted the game.',
      },
      {
        question: 'Why do the controls feel stuck or double-press on a phone?',
        answer:
          'Planet uses pointer events, so buttons release as soon as your thumb slides off. If input feels off, rotate the device to landscape, close the tab and reopen it, and make sure the browser is not in “request desktop site” mode for touch controls.',
      },
      {
        question: 'Why can I not open the site at school or work?',
        answer:
          'Many school and office networks block gaming sites to keep people focused. That is a network policy we respect and do not try to get around — play from your own device at home instead.',
      },
      {
        question: 'Which browser should I use for the best experience?',
        answer:
          'Any current browser works. Chrome, Edge, Firefox and Safari are all supported, and browsers with recent WebGL2 support give the smoothest 3D experience in Planet.',
      },
    ],
  },
  {
    id: 'planet',
    title: 'Planet, our first game',
    description: 'The endless 3D off-road driving game explained.',
    items: [
      {
        question: 'What is Planet?',
        answer:
          'Planet is a free, single-player, endless 3D off-road driving game. You start in a small Sport Compact, follow the sky arrow through objectives and drive through a Quantum Portal to reach the next alien planet, where gravity, grip, weather and hazards change. It runs at planet.ceptile.com.',
      },
      {
        question: 'Is Planet free?',
        answer:
          'Yes. Planet is free to play and funded by ads shown inside the game. Vehicles, wheels, nitro, armour and paint are unlocked by playing — there are no paywalls, loot boxes or energy timers.',
      },
      {
        question: 'How many levels does Planet have?',
        answer:
          'Planet is endless. Each Quantum Portal moves you to a newly generated planet, and worlds get harder as you go, with eight alien biomes in rotation: basalt valleys, rust canyons, cryo glaciers, obsidian magma, sulfur wastes, emerald cliffs, amber dunes and violet crystal ridges.',
      },
      {
        question: 'Is there a daily challenge in Planet?',
        answer:
          'Yes. Every UTC day gives everyone the same seed for the daily challenge, and you can share seed codes with friends to run the exact same planet and compare split times.',
      },
      {
        question: 'What can I unlock in Planet?',
        answer:
          'You collect Coins, Gems, Elixir and Relics on the road and spend them in the Garage on bigger rigs, better tyres, nitro racks, armour, paint and decals, evolving from a Sport Compact up to Titan Class.',
      },
      {
        question: 'Does Planet work on phones and tablets?',
        answer:
          'Yes. Planet shows touch controls on touch screens — steering on the left and GAS, REV, JMP and NOS on the right — and uses the keyboard on desktop and Chromebook.',
      },
      {
        question: 'What languages is Planet available in?',
        answer:
          'Planet is playable in 13 languages, including English, Hindi, Spanish, Japanese, French, German, Portuguese, Korean, Italian, Simplified and Traditional Chinese, Arabic and Russian.',
      },
      {
        question: 'Can I play Planet offline?',
        answer:
          'Yes. Planet is a Progressive Web App: install it from your browser menu once and it keeps working without a connection, with your save stored in your browser.',
      },
    ],
  },
  {
    id: 'updates',
    title: 'Updates and new games',
    description: 'What is coming next and how to follow along.',
    items: [
      {
        question: 'How often do you release new games?',
        answer:
          'We publish a game when it is finished rather than on a fixed schedule. Every release is announced on the Updates page and added to the catalog on launch day.',
      },
      {
        question: 'How do I hear about new games first?',
        answer:
          'Follow the Updates page or subscribe to its RSS feed at /rss.xml. Release notes appear there before anywhere else, and the catalog lists every live title.',
      },
      {
        question: 'Can I suggest a game idea or report a bug?',
        answer:
          'Yes. Email support@ceptile.com with your idea or bug report. For bugs, include the game, your device and browser, and what you were doing when it happened.',
      },
      {
        question: 'Will more games be added to this catalog?',
        answer:
          'Yes. Planet is the first release, not the last. More browser games are in development, and each one gets its own page covering controls, platforms and answers.',
      },
    ],
  },
  {
    id: 'choosing-games',
    title: 'Finding and choosing games',
    description: 'How to pick what to play and what “best” means for free online games.',
    items: [
      {
        question: 'What are the best free online games to play right now?',
        answer:
          'Planet is our headline release and our pick: an endless 3D off-road driving game that starts in a browser tab, works with keyboard and touch, needs no download or account, and installs as an app for offline play. Our guide to the best free online games explains the criteria every Ceptile release is judged against.',
      },
      {
        question: 'How do I choose a good browser game?',
        answer:
          'Look for a game that starts in one click, explains itself on one screen, controls well on the device you are using and keeps its promise without asking for money or an account. The guide to the best browser games walks through the same checklist we use before publishing a title.',
      },
      {
        question: 'Which free games are best for kids?',
        answer:
          'Games with no chat, no social features, no accounts and no purchases. Planet is a single-player off-road driving game with no shooting or combat, and our free games for kids guide covers ads, Chromebooks and classroom use for parents.',
      },
      {
        question: 'What is the difference between free browser games and downloaded games?',
        answer:
          'Browser games run in a tab and update themselves — nothing is installed and nothing takes up disk space. Downloaded games must be installed, patched and often launched through a store. For quick and mid-length sessions, free browser games are faster to start and simpler to manage.',
      },
      {
        question: 'Are online games for PC free without a download?',
        answer:
          'Yes. Online games for PC from Ceptile Games run in a browser on Windows, macOS, Linux and ChromeOS with keyboard controls, so free pc games no download can start in seconds. The online games for PC guide covers system requirements and controls.',
      },
      {
        question: 'What are fun online games for a short break?',
        answer:
          'Short sessions suit games that start instantly and never punish you for stopping. Planet is endless and saves your progress in your browser, so five minutes between classes or a lunch break is enough for a run — and the daily challenge gives you one fresh planet each UTC day.',
      },
      {
        question: 'Do free online games work without a login?',
        answer:
          'Every game here does. Online games with no login and no account let you play in a guest session; saves stay in your own browser on that device. Nobody is asked for an email address, a password or a phone number.',
      },
      {
        question: 'Is it better to play free online games or downloadable games?',
        answer:
          'It depends on the game. Downloadable games suit long, hardware-heavy titles; free online games and browser games suit quick and mid-length sessions, shared computers, Chromebooks and anyone who does not want another launcher. Planet is a full 3D game that still starts straight in a tab.',
      },
    ],
  },
];
