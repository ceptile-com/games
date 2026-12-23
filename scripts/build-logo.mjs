/**
 * Builds the optimised Ceptile GAMES logo assets (gamepad mark) from the brand SVG master.
 * The Ceptile AI logo (parent company) is downloaded from ceptile.com and lives in public/brand/ as
 * ceptile-ai-logo-{light,dark}.{png,webp}.
 *
 *  input : src/assets/brand/ceptile-games-logo-raw.svg  (master: white
 *          background + black wordmark + red dots + green plus)
 *  output: src/assets/brand/ceptile-games-logo.svg (adaptive: outline = currentColor, for inline <use>)
 *          public/brand/ceptile-games-logo.svg     (adaptive currentColor standalone)
 *          public/brand/ceptile-games-logo-light.svg (dark outline, for light backgrounds)
 *          public/brand/ceptile-games-logo-dark.svg  (white outline, for dark backgrounds)
 *          public/brand/ceptile-games-logo-light.png (1200px wide, transparent)
 *          public/brand/ceptile-games-logo-dark.png  (1200px wide, transparent)
 *
 * Run: node scripts/build-logo.mjs
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { optimize } from 'svgo';
import sharp from 'sharp';

const root = process.cwd();
const rawPath = path.join(root, 'src/assets/brand/ceptile-games-logo-raw.svg');
const raw = await readFile(rawPath, 'utf8');

/* 1. Collect the wordmark / swoosh paths (everything filled black in the master). */
const wordPaths = [...raw.matchAll(/<path fill="#000000" d="([^"]+)"/g)].map((m) => m[1]);
if (wordPaths.length !== 6) {
  throw new Error(`Expected 6 wordmark paths, found ${wordPaths.length}`);
}

/* 2. The four red dots and the green plus are simple circles and rectangles:
      rebuild them cleanly instead of keeping the traced clip-paths. */
const circles = [
  { cx: 974.46, cy: 551.81, r: 42.19 },
  { cx: 974.46, cy: 770.12, r: 42.19 },
  { cx: 867.97, cy: 660.2, r: 42.19 },
  { cx: 1085.86, cy: 660.2, r: 42.19 },
];
const rects = [
  { x: 468.64, y: 551.81, w: 91.53, h: 218.31 },
  { x: 405.25, y: 614.43, w: 218.31, h: 91.53 },
];

/** Draws the logo in the master's 1500×1500 coordinate space, optionally shifting it to the origin. */
const build = (wordFill, shift = null) => {
  const body = [
    ...circles.map((c) => `<circle cx="${c.cx}" cy="${c.cy}" r="${c.r}" fill="#ff2942"/>`),
    ...rects.map((r) => `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="#00d200"/>`),
    ...wordPaths.map((d) => `<path fill="${wordFill}" d="${d}"/>`),
  ].join('');
  if (!shift) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1500 1500">${body}</svg>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${shift.w} ${shift.h}"><g transform="translate(${-shift.x} ${-shift.y})">${body}</g></svg>`;
};

const minify = (svg) =>
  optimize(svg, {
    multipass: true,
    floatPrecision: 1,
    plugins: [
      'preset-default',
      { name: 'convertPathData', params: { floatPrecision: 1, transformPrecision: 1 } },
      { name: 'cleanupNumericValues', params: { floatPrecision: 1 } },
      { name: 'removeDimensions' },
    ],
  }).data;

/* 3. Render once, trim the transparent margins and turn the trimmed box back into a viewBox. */
const adaptiveRaw = build('currentColor');
const probeWidth = 1500;
const probe = await sharp(Buffer.from(adaptiveRaw), { density: 96 })
  .resize({ width: probeWidth })
  .png()
  .toBuffer();
const trimmedMeta = await sharp(probe).metadata();
const trimmed = await sharp(probe)
  .trim({ threshold: 5 })
  .png()
  .toBuffer({ resolveWithObject: true });
const scale = 1500 / (trimmedMeta.width ?? probeWidth);
// sharp reports trim offsets as negative distances from the top-left corner.
const vb = {
  x: Math.round(-(trimmed.info.trimOffsetLeft ?? 0) * scale),
  y: Math.round(-(trimmed.info.trimOffsetTop ?? 0) * scale),
  w: Math.round(trimmed.info.width * scale),
  h: Math.round(trimmed.info.height * scale),
};

const adaptive = minify(build('currentColor', vb));
const lightSvg = minify(build('#0b0d10', vb));
const darkSvg = minify(build('#ffffff', vb));

await mkdir(path.join(root, 'public/brand'), { recursive: true });
await writeFile(path.join(root, 'src/assets/brand/ceptile-games-logo.svg'), adaptive, 'utf8');
await writeFile(path.join(root, 'public/brand/ceptile-games-logo.svg'), adaptive, 'utf8');
await writeFile(path.join(root, 'public/brand/ceptile-games-logo-light.svg'), lightSvg, 'utf8');
await writeFile(path.join(root, 'public/brand/ceptile-games-logo-dark.svg'), darkSvg, 'utf8');

const renderPng = async (svg, file) => {
  const image = sharp(Buffer.from(svg), { density: 300 }).resize({ width: 1200 });
  await image.png({ compressionLevel: 9 }).toFile(path.join(root, 'public/brand', file));
};

await renderPng(lightSvg, 'ceptile-games-logo-light.png');
await renderPng(darkSvg, 'ceptile-games-logo-dark.png');

console.log('viewBox:', vb, '| adaptive svg bytes:', adaptive.length);
console.log('wrote src/assets/brand/ceptile-games-logo.svg and public/brand/ceptile-games-logo-*.{svg,png}');
