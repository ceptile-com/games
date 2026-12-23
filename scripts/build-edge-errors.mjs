/**
 * Builds the self-contained Cloudflare edge error assets in public/cloudflare/.
 *
 * Cloudflare serves these itself when the origin cannot answer (5xx class,
 * 1000-class DNS errors, WAF blocks, rate limits and security challenges), so
 * they must work with zero external requests: one HTML file, one inline
 * <style>, an inline SVG mark. The gamepad mark is read from
 * src/components/CeptileGamesLogoDefs.astro so it can never drift from the logo.
 *
 *   npm run edge-errors
 *
 * The dashboard setup for each file is in docs/ERROR-HANDLING.md.
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const out = path.join(root, 'public', 'cloudflare');

const defs = await readFile(
  path.join(root, 'src', 'components', 'CeptileGamesLogoDefs.astro'),
  'utf8',
);
const symbol = defs.match(/<symbol\b[^>]*>([\s\S]*?)<\/symbol>/);
const viewBox = defs.match(/<symbol\b[^>]*viewBox="([^"]+)"/);
if (!symbol || !viewBox) {
  throw new Error('Could not read the gamepad symbol from CeptileGamesLogoDefs.astro');
}
const mark = `<svg viewBox="${viewBox[1]}" aria-hidden="true" focusable="false">${symbol[1]}</svg>`;

const CSS = `:root{color-scheme:dark light;--bg:#101014;--raised:#18181c;--ink:#fff;--muted:#b9b9c3;--soft:#8f8f9b;--line:rgb(255 255 255 / .12);--line-strong:rgb(255 255 255 / .24);--accent:#26bbff;--accent-ink:#04141d}
@media (prefers-color-scheme:light){:root{--bg:#f4f5f7;--raised:#fff;--ink:#0b0d10;--muted:#3b414c;--soft:#565f6d;--line:rgb(11 13 16 / .14);--line-strong:rgb(11 13 16 / .28);--accent:#0b6bcb;--accent-ink:#fff}}
*,*::before,*::after{box-sizing:border-box}
html,body{margin:0}
body{min-height:100dvh;display:flex;align-items:center;justify-content:center;padding:2rem 1.25rem;background:var(--bg);color:var(--ink);font-family:system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;font-size:1rem;line-height:1.6;-webkit-font-smoothing:antialiased}
main{width:100%;max-width:44rem}
.brand{display:flex;align-items:center;gap:.625rem;margin:0 0 2rem;font-size:1rem;font-weight:700;letter-spacing:-.01em}
.brand svg{width:2.25rem;height:2.25rem;color:var(--ink)}
.eyebrow{margin:0;font-size:.75rem;font-weight:600;letter-spacing:.09em;text-transform:uppercase;color:var(--soft)}
h1{margin:.75rem 0 0;font-size:clamp(1.75rem,4vw,2.5rem);line-height:1.08;letter-spacing:-.02em}
.lead{margin:1rem 0 0;max-width:38rem;font-size:1.0625rem;color:var(--muted)}
.box{margin:1.5rem 0 0;padding:1rem 1.125rem;border:1px solid var(--line);border-radius:.875rem;background:var(--raised);font-size:.9375rem;overflow-wrap:anywhere}
.box :where(h1,h2,h3,h4){margin:0 0 .375rem;font-size:1rem;letter-spacing:-.01em}
.box :where(p){margin:.375rem 0;color:var(--muted)}
.box :where(a){color:var(--accent)}
.actions{display:flex;flex-wrap:wrap;gap:.75rem;margin:1.75rem 0 0}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:2.75rem;padding:.625rem 1.125rem;border:1px solid transparent;border-radius:.375rem;font-size:.875rem;font-weight:600;line-height:1.2;text-decoration:none;cursor:pointer}
.btn-primary{background:var(--accent);color:var(--accent-ink)}
.btn-primary:hover{filter:brightness(1.08)}
.btn-quiet{border-color:var(--line-strong);color:var(--ink)}
.btn-quiet:hover{background:var(--raised)}
.links{margin:1.25rem 0 0;padding:0;list-style:none;display:flex;flex-wrap:wrap;gap:.5rem 1.25rem;font-size:.875rem}
.links a{color:var(--accent);text-underline-offset:.2em}
.meta{margin:2rem 0 0;padding-top:1rem;border-top:1px solid var(--line);display:grid;gap:.375rem;font-size:.75rem;color:var(--soft)}
.meta code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:.8125rem;color:var(--muted);overflow-wrap:anywhere}
.foot{margin:1rem 0 0;font-size:.75rem;color:var(--soft)}
.widget{margin:1.75rem 0 0;min-height:4.5rem}
.warn{display:block;margin:1.5rem 0 0;padding:1rem 1.125rem;border:1px solid var(--line-strong);border-radius:.875rem;background:var(--raised);font-size:.875rem;color:var(--muted)}
a:focus-visible{outline:2px solid var(--accent);outline-offset:2px}`;

/**
 * @param {object} page
 * @param {string} page.file  file name inside public/cloudflare/
 * @param {string} page.title <title>
 * @param {string} page.eyebrow small label above the heading
 * @param {string} page.heading h1
 * @param {string} page.lead first paragraph
 * @param {string} [page.box] HTML placed in a bordered box (Cloudflare tokens or copy)
 * @param {string} [page.widget] raw HTML placed before the box (challenge widget)
 * @param {string} [page.warn] noscript warning text
 * @param {Array<{label: string, href: string, primary?: boolean}>} page.actions
 * @param {Array<{label: string, href: string, external?: boolean}>} [page.links]
 * @param {string[]} [page.metaRows] rows of the diagnostics footer (tokens allowed)
 */
function render(page) {
  const actions = page.actions
    .map(
      (action) =>
        `<a class="btn ${action.primary ? 'btn-primary' : 'btn-quiet'}" href="${action.href}">${action.label}</a>`,
    )
    .join('\n      ');

  const links = page.links?.length
    ? `<ul class="links">\n${page.links
        .map(
          (link) =>
            `      <li><a href="${link.href}"${link.external ? ' target="_blank" rel="noopener"' : ''}>${link.label}</a></li>`,
        )
        .join('\n')}\n    </ul>`
    : '';

  const meta = page.metaRows?.length
    ? `<dl class="meta">\n${page.metaRows.map((row) => `      <div>${row}</div>`).join('\n')}\n    </dl>`
    : '';

  const widget = page.widget ? `\n    ${page.widget}` : '';
  const warn = page.warn ? `\n    <noscript><p class="warn">${page.warn}</p></noscript>` : '';
  const box = page.box ? `\n    <div class="box">${page.box}</div>` : '';

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta name="color-scheme" content="dark light">
<title>${page.title}</title>
<style>${CSS}</style>
</head>
<body>
  <main>
    <p class="brand">${mark}<span>Ceptile Games</span></p>
    <p class="eyebrow">${page.eyebrow}</p>
    <h1>${page.heading}</h1>
    <p class="lead">${page.lead}</p>${widget}${warn}${box}
    <div class="actions">
      ${actions}
    </div>
    ${links}
    ${meta}
    <p class="foot">Ceptile Games · games.ceptile.com</p>
  </main>
</body>
</html>
`;
}

const HOME = { label: 'Open Ceptile Games', href: 'https://games.ceptile.com/' };
const RELOAD = { label: 'Reload this page', href: '', primary: true };
const SUPPORT = { label: 'Email support', href: 'mailto:support@ceptile.com' };
const GAMES = { label: 'Browse all games', href: 'https://games.ceptile.com/games/' };
const CONTACT = { label: 'Contact', href: 'https://games.ceptile.com/contact/' };

/** @type {Array<Parameters<typeof render>[0]>} */
const pages = [
  {
    file: '5xx.html',
    title: 'Site error — Ceptile Games',
    eyebrow: 'Site error · 5xx',
    heading: 'The site is having trouble answering.',
    lead: 'Cloudflare could not get a complete page from the server behind games.ceptile.com. The fault is on our side; nothing on your device caused it.',
    box: '::CLOUDFLARE_ERROR_500S_BOX::',
    actions: [RELOAD, HOME],
    links: [GAMES, SUPPORT],
    metaRows: [
      'Ray ID: <code>::RAY_ID::</code>',
      'Quote the Ray ID if you email <a href="mailto:support@ceptile.com">support@ceptile.com</a>. Nothing about you is stored by this page.',
    ],
  },
  {
    file: '1000s.html',
    title: 'Site unreachable — Ceptile Games',
    eyebrow: 'Network error · 1xxx',
    heading: 'The site could not be reached.',
    lead: 'Cloudflare could not resolve the server address for games.ceptile.com. That is a DNS or network problem on our side, not something on your device.',
    box: '::CLOUDFLARE_ERROR_1000S_BOX::',
    actions: [RELOAD, HOME],
    links: [SUPPORT],
    metaRows: [
      'Ray ID: <code>::RAY_ID::</code>',
      'Quote the Ray ID if you email <a href="mailto:support@ceptile.com">support@ceptile.com</a>.',
    ],
  },
  {
    file: 'blocked.html',
    title: 'Request blocked — Ceptile Games',
    eyebrow: 'Security block',
    heading: 'This request was blocked by the site’s security rules.',
    lead: 'A firewall or rate-limiting rule stopped this request before it reached the site. That happens when traffic matches a protection rule: many requests in a short time, automated behaviour, or a country or network restriction.',
    box: '<p><strong>What you can do</strong></p><p>If you were only reading pages, wait about a minute and reload. If you believe the block is a mistake, email <a href="mailto:support@ceptile.com">support@ceptile.com</a> with the Ray ID below.</p>',
    actions: [RELOAD, HOME],
    links: [SUPPORT],
    metaRows: ['Ray ID: <code>::RAY_ID::</code>'],
  },
  {
    file: 'challenge.html',
    title: 'Security check — Ceptile Games',
    eyebrow: 'Security check',
    heading: 'Checking your browser before continuing.',
    lead: 'This short check protects games.ceptile.com from automated traffic. It finishes on its own in a moment.',
    widget: '<div class="widget">::CF_WIDGET_BOX::</div>',
    warn: 'This check needs JavaScript. Allow JavaScript for games.ceptile.com and reload the page.',
    actions: [RELOAD],
    metaRows: ['Ray ID: <code>::RAY_ID::</code>'],
  },
  {
    file: 'rule-error.html',
    title: 'Request failed — Ceptile Games',
    eyebrow: 'Request failed',
    heading: 'This request could not be completed.',
    lead: 'Something went wrong between your browser, Cloudflare and the server behind games.ceptile.com. If you were opening a page, trying again in a moment usually works.',
    box: '<p>Your connection and your device are fine. The fault is on our side, and it is usually brief — during a deploy or a restart.</p>',
    actions: [RELOAD, HOME],
    links: [GAMES, CONTACT, SUPPORT],
    metaRows: [
      'Ray ID: <code>::RAY_ID::</code>',
      'Quote the Ray ID if you email <a href="mailto:support@ceptile.com">support@ceptile.com</a>.',
    ],
  },
];

await mkdir(out, { recursive: true });
for (const page of pages) {
  const html = render(page);
  await writeFile(path.join(out, page.file), html, 'utf8');
  console.log(`${page.file.padEnd(18)} ${(Buffer.byteLength(html) / 1024).toFixed(1)} KB`);
}
