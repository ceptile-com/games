/**
 * Builds the social share images in public/og/ from the real Planet gameplay
 * screenshot: the default site cards plus one titled card for every guide page.
 *
 * Favicons, app icons and site.webmanifest are generated with
 * RealFaviconGenerator and live directly in public/ — this script does not
 * touch them, so `npm run assets` is always safe to run.
 *
 *   npm run assets
 *
 * Requires `sharp`, which ships with Astro.
 */
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const pub = path.join(root, 'public');
const SHOT = path.join(root, 'src/assets/games/planet-shot-2.jpg');
const OG_DIR = path.join(pub, 'og');

await mkdir(OG_DIR, { recursive: true });

const WIDTH = 1200;
const HEIGHT = 630;

/** Copy for the titled cards. Lines are set by hand so nothing clips. */
const CARDS = [
  {
    file: 'free-online-games.jpg',
    eyebrow: 'CEPTILE GAMES',
    lines: ['Free online games', 'to play now'],
    footer: 'Free to play · No download · No login',
  },
  {
    file: 'best-free-online-games.jpg',
    eyebrow: 'CEPTILE GAMES',
    lines: ['The best free online', 'games to play right now'],
    footer: 'How we choose them · Play free now',
  },
  {
    file: 'browser-games.jpg',
    eyebrow: 'CEPTILE GAMES',
    lines: ['Browser games that', 'run in any tab'],
    footer: 'WebGL 3D · Keyboard and touch',
  },
  {
    file: 'no-download-games.jpg',
    eyebrow: 'CEPTILE GAMES',
    lines: ['Free online games', 'with no downloads'],
    footer: 'No install · No app store · No permissions',
  },
  {
    file: 'online-games-for-pc.jpg',
    eyebrow: 'CEPTILE GAMES',
    lines: ['Online games for PC,', 'free, no download'],
    footer: 'Windows · macOS · Linux · ChromeOS',
  },
  {
    file: 'games-for-kids.jpg',
    eyebrow: 'CEPTILE GAMES',
    lines: ['Free games for kids', 'to play online'],
    footer: 'No accounts · No chat · No downloads',
  },
  {
    file: 'games.jpg',
    eyebrow: 'CEPTILE GAMES',
    lines: ['The online games list:', 'every free game'],
    footer: 'Search, filter and sort the catalog',
  },
  {
    file: 'faq.jpg',
    eyebrow: 'CEPTILE GAMES',
    lines: ['Free online games:', 'questions answered'],
    footer: 'Devices · Saves · Kids · Privacy',
  },
];

/** Escapes text for SVG. */
const esc = (value) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function cardSvg({ eyebrow, lines, footer }) {
  const lineHeight = 74;
  const startY = lines.length > 1 ? 268 : 306;
  const headline = lines
    .map(
      (line, index) =>
        `<text x="76" y="${startY + index * lineHeight}" font-family="Inter Tight, Inter, Segoe UI, Arial, Helvetica, sans-serif" font-size="66" font-weight="700" letter-spacing="-2.5" fill="#ffffff">${esc(line)}</text>`,
    )
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
  <defs>
    <linearGradient id="scrim" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#05070b" stop-opacity="0.95"/>
      <stop offset="0.58" stop-color="#05070b" stop-opacity="0.82"/>
      <stop offset="1" stop-color="#05070b" stop-opacity="0.34"/>
    </linearGradient>
    <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0.42" stop-color="#05070b" stop-opacity="0"/>
      <stop offset="1" stop-color="#05070b" stop-opacity="0.92"/>
    </linearGradient>
  </defs>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#scrim)"/>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#floor)"/>
  <rect x="0" y="488" width="${WIDTH}" height="142" fill="#05070b" opacity="0.8"/>
  <rect x="76" y="112" width="46" height="4" rx="2" fill="#26bbff"/>
  <text x="138" y="120" font-family="Inter, Segoe UI, Arial, Helvetica, sans-serif" font-size="22" font-weight="600" letter-spacing="4" fill="#9fd8f5">${esc(eyebrow)}</text>
  ${headline}
  <text x="76" y="548" font-family="Inter, Segoe UI, Arial, Helvetica, sans-serif" font-size="23" font-weight="500" fill="#c9c9d3">${esc(footer)}</text>
  <text x="1124" y="548" text-anchor="end" font-family="Inter, Segoe UI, Arial, Helvetica, sans-serif" font-size="23" font-weight="600" fill="#ffffff">games.ceptile.com</text>
</svg>`;
}

async function writeCard(definition) {
  const base = await sharp(SHOT)
    .resize(WIDTH, HEIGHT, { fit: 'cover', position: 'centre' })
    .toBuffer();
  await sharp(base)
    .composite([{ input: Buffer.from(cardSvg(definition)), top: 0, left: 0 }])
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(path.join(OG_DIR, definition.file));
  console.log(`og/${definition.file}`);
}

// Default cards: the bare screenshot crops used by pages without a titled card.
await sharp(SHOT)
  .resize(WIDTH, HEIGHT, { fit: 'cover', position: 'centre' })
  .jpeg({ quality: 82, mozjpeg: true })
  .toFile(path.join(OG_DIR, 'ceptile-games.jpg'));

await sharp(SHOT)
  .resize(WIDTH, HEIGHT, { fit: 'cover', position: 'attention' })
  .jpeg({ quality: 82, mozjpeg: true })
  .toFile(path.join(OG_DIR, 'planet.jpg'));

for (const card of CARDS) await writeCard(card);

console.log('Social images written to public/og/');
