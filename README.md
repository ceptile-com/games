# Ceptile Games — games.ceptile.com

The official catalog website for **Ceptile Games**, the games division of [Ceptile](https://ceptile.com).
It lists every game Ceptile Games publishes, starting with [Planet](https://planet.ceptile.com), and links to each one with a normal (do-follow) link.

- **Framework:** Astro 7.5 — static output, zero UI-framework islands, Content Layer collections (`glob` loaders + zod schemas), `astro:assets` image pipeline (AVIF/WebP/JPEG srcsets via sharp).
- **Styling:** Tailwind CSS v4.3 through `@tailwindcss/vite`, CSS-first `@theme` design tokens, minified with Lightning CSS (Vite 8 default).
- **Runtime JS:** one small module (~3.4 KB compressed) for the mobile menu, appearance settings, share tool, gallery lightbox, My games/played lists and the catalog filters, plus Astro's prefetch (~1.1 KB compressed) which uses the **Speculation Rules API** in Chromium (hover prerender) and falls back to `<link rel="prefetch">` elsewhere, and a 0.5 KB `/theme.js` that applies the saved theme before first paint. Every page is complete without JavaScript.
- **Toolchain:** Node 24 LTS (`.nvmrc`, `.node-version`, `engines`), npm 11 pinned via `packageManager`, TypeScript 6 with `astro/tsconfigs/strictest` (`astro check`: 0 errors, 0 warnings, 0 hints), GitHub Actions CI running check → build → headless-Chrome verification on every push.
- **Hosting:** Cloudflare Pages — static assets only, no Functions, no database, no API keys, global edge cache, HSTS + custom headers from `public/_headers`.
- **Fonts:** self-hosted Inter and Inter Tight variable fonts (latin subset), preloaded from the same origin.
- **Design:** `DESIGN.md` describes the visual system (dark surface hierarchy, electric blue accent, Inter / Inter Tight, 1.5rem cards, 1px hairlines), extended with a complete light theme.
- **Theme & UI system:** dark and light themes built from one set of semantic CSS variables (a single `data-theme` attribute on `<html>` re-maps every colour), plus a universal component layer — buttons, icon buttons, pills, panels, fields, selects, segmented controls, switches, range sliders, menus, pagination-style TOC chips, keyboard keys and accordions — all styled once in `src/styles/components.css` and used on every page. A live style guide lives at `/styleguide/` (noindex, not in the sitemap).
- **Appearance settings:** an Appearance popover in the header (native `<details>` + segmented radios + range input + switch) controls Theme (System / Light / Dark), Text size (87.5%–137.5%) and Reduce motion. Choices persist in `localStorage["ceptile-games:settings"]` and are applied by `/theme.js` before first paint — no theme flash, no inline script (CSP-safe).
- **Monetisation:** the games are free and ad-funded (ads run inside each game on its own address), and the catalog shows Google AdSense auto ads. Copy that describes a game's ad status reads from the `ads` field in `src/content/games/<slug>.json`.

### Architecture notes

- **Static-first, no backend.** Every page is pre-rendered HTML at build time. Nothing to scale, patch or crash at runtime; Cloudflare serves the same bytes from every edge location.
- **Strict header CSP, not a meta CSP.** Security headers live in `public/_headers` (edge-applied, supports `frame-ancestors` and `upgrade-insecure-requests`). Astro's built-in `<meta>` CSP was deliberately not enabled because it cannot express those directives. `script-src` is `'self' 'inline-speculation-rules'`: the only inline script-like blocks allowed are Speculation Rules data, everything else must be a same-origin file, and the build keeps `assetsInlineLimit: 0` + `inlineStylesheets: 'never'` so no JS or CSS is ever inlined.
- **Progressive enhancement.** Filters, search, sorting and the mobile menu are layered on top of complete server-rendered HTML; the URL carries the filter state and deep links work with JavaScript disabled.
- **Type safety.** `astro/tsconfigs/strictest` (including `noUncheckedIndexedAccess`) is clean; content is validated by zod at build time so a malformed game entry fails the build instead of shipping.
- **TypeScript 6, not 7.** `@astrojs/check` currently declares a peer range of `^5 || ^6`, so TypeScript 6.0.3 is the newest version the type checker supports.
- **Cloudflare Pages serves Node 24 through `.nvmrc`.** The Pages v3 build image defaults to Node 22.23.4 and supports any version via `.nvmrc` / `NODE_VERSION`; Node 24 is the current LTS line Astro 7 targets (`engines: >=24`).

## Commands

| Command | What it does |
| --- | --- |
| `npm install` | Install dependencies (Node 24 LTS+; `.nvmrc` pins 24 for Cloudflare Pages) |
| `npm run dev` | Start the dev server on `localhost:4321` |
| `npm run build` | Build the static site into `dist/` (first writes the IndexNow key file, the Cloudflare edge error assets and the service worker) |
| `npm run preview` | Preview `dist/` exactly like Cloudflare Pages (alias of `serve:dist`, port 4321). `astro preview` is not used: it ignores `_headers`, `_redirects` and serves Astro's own 404 for paths without a trailing slash |
| `npm run check` | Type-check `.astro` and `.ts` files (`astro check`) |
| `npm run assets` | Regenerate the social share images (`public/og/*.jpg`) — default crops plus one titled card per guide page — from the Planet gameplay screenshot |
| `npm run edge-errors` | Rebuild the self-contained Cloudflare error assets in `public/cloudflare/*.html` (see `docs/ERROR-HANDLING.md`) |
| `npm run logo` | Rebuild the optimised Ceptile Games logo (adaptive SVG, light/dark SVG + PNG in `public/brand/`) from the gamepad SVG master |
| `npm run serve:dist` | Serve `dist/` exactly like Cloudflare Pages on port 4321 or the given port (applies `public/_headers`, `_redirects`, directory redirects, 404.html) |
| `npm run verify` | End-to-end checks of `dist/` in headless Chrome (see below) |
| `npm run indexnow` | Submit URLs to IndexNow by hand: `npm run indexnow -- --all`, `--urls=/faq/`, or `--changed=<from>..<to>` (see `docs/INDEXING.md`) |
| `npm run build-indexnow` | Rewrite `public/<key>.txt` from `scripts/indexnow-config.mjs` (also runs inside `npm run build`) |
| `npm run build-sw` | Regenerate `public/sw.js` with a fresh cache version (also runs inside `npm run build`) |


### Verification

`npm run verify` needs `npm run serve:dist` running on port 4321 (or set `VERIFY_BASE`). It uses the locally installed Chrome/Edge through `puppeteer-core` (set `CHROME_PATH` if Chrome is somewhere else) and fails the run on any of:

- console errors, page errors, CSP violations or failed requests on every page
- wrong canonical URL, missing title/description, missing or multiple `<h1>`, skipped heading levels
- images that fail to load, lack `alt` or lack explicit `width`/`height`
- links that open a new tab without `rel="noopener"`, or any `nofollow` link
- controls or links without an accessible name
- horizontal overflow at 1440px or 390px, desktop nav visible on mobile
- missing / invalid JSON-LD, fonts not loading, stylesheet not applied
- catalog behaviour: search, empty state, clear, sort, genre filter, URL deep links
- hover prefetch: Speculation Rules injected under the strict CSP (or the prefetch-link fallback)
- appearance settings: theme switching, text-size slider, reduce-motion switch, persistence across reloads, reset to defaults
- WCAG contrast of every text/background token pair in both dark and light themes (computed from the live CSS variables)
- light theme layouts with no horizontal overflow, including 137.5% text at 390px wide
- the style guide page (all controls named, single `h1`, `noindex`, no console errors)
- the copy-link tool writing the page URL to the clipboard and announcing the result
- competitor-parity features: screenshot gallery (native dialog — open, wrap, arrow keys, Escape, images load), save/unsave + Saved filter + persistence + empty state, "Recently updated" sort, `/` search shortcut, Surprise me random game, Continue playing strip and Played-before badge, and no inline `style` attributes anywhere (CSP)
- on-page SEO: unique titles (25–65 chars), meta descriptions (110–160 chars), primary keyword in title/description/H1/intro, home guide length 800–1200 words, complete Open Graph + Twitter tags, `hreflang`, required JSON-LD types per page, internal links to every landing page
- target keyword coverage: all 25 requested keywords plus 8 researched long tails must appear naturally on their mapped pages (title/description/H1 or `<main>` copy)
- FAQ system: exactly one `FAQPage` node per FAQ page, JSON-LD question count = visible question count, every marked-up answer identical to the visible answer, no duplicate or too-short questions, minimum counts per page (home 12, hub 50, Planet 15, landing pages 8) and 120+ questions site-wide (144 today)
- mobile menu: opens, closes on Escape, closes on outside click
- "Played before" localStorage marker
- error system: all 27 error pages (26 `/<code>/` routes for 4xx, 5xx, Cloudflare 520–530 and generic 4xx/5xx, plus `404.html`) return 200 with `noindex`, one focused `h1`, one primary action and no inline styles; `no-store` + `X-Robots-Tag` headers; an unknown address returns a real 404 with live diagnostics, a working search form, Copy details and a report mailto; `?code=` resolves `/4xx/` and `/5xx/`; all five Cloudflare edge assets are self-contained, token-bearing and under 1.5 MB; uncaught error and rejection notices, dismiss and the offline notice all work
- every internal link and anchor resolving
- responsive matrix: all 17 routes at 15 viewports (320px–2560px, phones, tablets, landscape, 4K) with no overflow, the bottom tab bar shown only below 768px, ≥40px tab touch targets, and the tab bar Menu button opening the header menu
- i18n (`docs/I18N.md`): 12 languages (Hindi, Spanish, Japanese, French, German, Portuguese (Brazil), Korean, Italian, Chinese Simplified/Traditional, Arabic, Russian) × 3 fully translated pages (home, games catalog, Planet page) with correct `lang`/`dir` (Arabic RTL), 14 hreflang links and `x-default` per page, matching FAQPage schema, language menus and sitemap alternates
- PWA (`docs/RESPONSIVE-PWA.md`): installable manifest (any + maskable 192/512 icons, shortcuts, narrow + wide screenshots), `<head>` install meta, `/sw.js` headers, `/offline/` page, and a real offline test (service worker activates, an unvisited URL falls back to `/offline/`, a cached page reopens offline)
- crawl and indexing system (`docs/INDEXING.md`): `robots.txt` (single RFC 9309 wildcard group, content allowed, error/edge paths blocked, sitemap listed, RFC 9309 longest-match simulation); `sitemap.xml` (16 indexable URLs, real `lastmod` dates, image entries that return images, no `priority`/`changefreq`, no noindex/error URLs, every URL 200); `sitemap-index.xml`; `rss.xml` + `atom.xml` carrying the same items; `llms.txt` (v2.1 structure, under 10 KB, all links resolve); `llms-full.txt` (187 questions, all links resolve); `deploy.json` (`no-store`, `noindex`); the IndexNow key file served exactly; `<link>` relations and the `Link` header

Screenshots of each page (desktop + mobile) are written to `.verify/` for visual review.

## Project layout

```
public/
  _headers              Cloudflare Pages headers: strict CSP, HSTS, Permissions-Policy, cache rules
  theme.js              classic blocking script that applies saved theme/size/motion before first paint
  _redirects            /play -> planet.ceptile.com and friendly legacy paths
  robots.txt            crawl rules: one wildcard group, every crawler welcome, error/edge paths blocked
  site.webmanifest      PWA manifest: icons, shortcuts, screenshots, standalone display
  sw.js                 generated service worker: offline fallback + asset caching (scripts/build-sw.mjs)
  pwa-*.png, screenshots/  install icons (any + maskable) and install-sheet screenshots
  <indexnow-key>.txt    IndexNow ownership key, written on every build from scripts/indexnow-config.mjs
  cloudflare/           self-contained edge error assets for Cloudflare Custom Errors (5xx, 1000s, blocked, challenge, rule-error)
  site.webmanifest      installable site metadata (favicon set generated with RealFaviconGenerator)
  fonts/                self-hosted Inter + Inter Tight (latin variable woff2)
  og/                   social share images (1200x630)
  .well-known/security.txt  RFC 9116 vulnerability disclosure contact
src/
  data/site.ts          site-wide facts: name, URL, email, parent company, Ceptile ecosystem
  data/errors.ts        every error page's copy and rules, plus the standard HTTP reason phrases
  i18n/                 locales.ts (13 locales + hreflang helpers), types.ts, content/<code>.ts (home), content/extras-*.ts (catalog + Planet), content/index.ts
  content.config.ts     content collection schemas (zod)
  content/games/        one JSON file per game  <- add new games here
  content/updates/      one Markdown file per release note  <- add news here
  lib/                  helpers: covers, formatting (Intl), game queries, JSON-LD builders, sitemap builder
  scripts/site.ts       the only runtime script: mobile menu, appearance settings, share tool, catalog, "Played before", error surface and error-page tools
  styles/                Tailwind v4 entry that imports fonts.css, theme.css (tokens, dark + light), base.css (element defaults, theme attributes) and components.css (universal UI kit)
  components/           Header, Footer, Icon, CeptileGamesLogo, CeptileGamesLogoDefs, CeptileAiLogo, GameCard, Faq, Gallery, EcosystemList, AppearanceMenu, Breadcrumbs, PageHeader, SectionHead, CtaBand, RelatedLinks, CeptileButton, CeptileSuite, ErrorPage
  layouts/BaseLayout.astro  <head> (SEO, Open Graph, JSON-LD, hreflang alternates), skip link, header, footer
  layouts/LocalizedLayout.astro  fully localized layout for /<lang>/ pages (RTL-aware)
  data/faq/             every FAQ answer in one place: home, hub (9 groups), landing pages, catalog/about/contact/updates
  pages/                index, [lang]/ (12 translated home pages), games/, games/[slug], faq, free-online-games, best-free-online-games, browser-games, no-download-games, online-games-for-pc, games-for-kids, press, updates/, about, contact, privacy, terms, styleguide (noindex), offline (noindex), 404, [code] (all other error pages), rss.xml, atom.xml, sitemap.xml, sitemap-index.xml, llms.txt, llms-full.txt, deploy.json
scripts/
  build-assets.mjs      favicons, app icons and OG images via sharp
  build-edge-errors.mjs self-contained Cloudflare error assets from the shared template
  build-sw.mjs          writes public/sw.js with a fresh cache version
  build-indexnow.mjs    writes/rotates the IndexNow key file in public/
  indexnow-config.mjs   IndexNow host, key, keyLocation and endpoint (single source of truth)
  indexnow.mjs          IndexNow submitter: waits for the deploy, maps changed files to URLs, POSTs with retries
  serve-dist.mjs        Cloudflare-Pages-like local server for dist/
  verify.mjs            headless-browser test suite
```

## Adding a new game

1. Add the cover art to `src/assets/games/<key>.jpg` (16:9, ~1600px wide or larger). Astro converts it to AVIF/WebP/JPEG at build time.
2. Create `src/content/games/<slug>.json`. Copy `planet.json` and change the fields; the schema in `src/content.config.ts` validates it at build time. `status: "upcoming"` lists a game without treating it as live.
3. Optional: add a social card at `public/og/<slug>.jpg` (1200x630) — the game page looks for `/og/<slug>.jpg`.
4. Optional: add a release note in `src/content/updates/` (Markdown with `title`, `date`, `summary`, `kind`).
5. Run `npm run build && npm run serve:dist` and check `/games/<slug>/`.

The catalog grid, genre filters, search, sitemap, RSS feed, JSON-LD `ItemList`, footer links and header "Play" button all read from the content collections and update automatically. When a second genre exists, the genre filter pills appear on `/games/`.

## Deploying to Cloudflare Pages

- GitHub: **https://github.com/ceptile-com/games** (`main`)
- Cloudflare Pages project: **`ceptile-games`** → live at https://ceptile-games.pages.dev
- One-command deploy from this machine (Wrangler, already logged in): `npm run deploy` (builds, then `wrangler pages deploy dist --project-name=ceptile-games --branch=main`). `npm run deploy:preview` publishes to the `preview` branch.
- Custom domain `games.ceptile.com` is attached to the project; it becomes active once the `ceptile.com` DNS zone has `CNAME games → ceptile-games.pages.dev` (proxied). Connecting the repo in the Pages dashboard enables automatic builds on every push (build config already pre-set to `npm run build` → `dist`).


1. Push this repository to GitHub/GitLab.
2. Cloudflare dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Build settings:
   - **Framework preset:** Astro
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Environment variable:** `NODE_VERSION=24` (or rely on `.nvmrc` / `.node-version`, which is already in the repo)
4. Deploy, then add the custom domain `games.ceptile.com` under **Custom domains**. Cloudflare issues the certificate and redirects HTTP to HTTPS automatically.

There is no adapter, no server and no secrets: the build emits plain static files, and `public/_headers`, `_redirects`, `robots.txt` and `.well-known/` are copied into `dist/` as-is.

After the first deploy:

- Point the `games` DNS record at the Pages project (Cloudflare does this when you add the custom domain).
- Submit `https://games.ceptile.com/sitemap.xml` in Google Search Console and Bing Webmaster Tools (see `docs/INDEXING.md` §8 for the full checklist).
- Keep this repository connected to the Pages project: every push to `main` then triggers `.github/workflows/indexnow.yml`, which waits for the deploy and submits the changed URLs to IndexNow automatically.
- HSTS is sent with `includeSubDomains; preload` — only enable preload submission once every `*.ceptile.com` host is HTTPS-only.

## Crawling, indexing and IndexNow

`docs/INDEXING.md` is the full reference and the research record. Summary:

- **Sitemap** — `/sitemap.xml` (plus `/sitemap-index.xml`) is generated from `src/lib/sitemap.ts`: the 16 indexable English pages plus 36 translated pages — home, catalog and Planet page in 12 languages (52 URLs in all), each with the real date its content changed (`updatedOn` for games, newest update date for `/updates/`, `LEGAL_UPDATED` for legal pages, `CONTENT_UPDATED` for editorial pages), the game images as `<image:loc>`, and no `<priority>`/`<changefreq>` (Google and Bing ignore both). `@astrojs/sitemap` was removed.
- **robots.txt** — one `User-agent: *` group (a named group would override it under RFC 9309), `Allow: /`, `Disallow` only for `/404.html`, `/cloudflare/`, `/cdn-cgi/` and `/deploy.json`, and one absolute `Sitemap:` line. Every search engine, AI crawler and archive is allowed; CSS, JS, fonts and the IndexNow key stay crawlable.
- **llms.txt / llms-full.txt** — `/llms.txt` follows the llms.txt v2.1 proposal (H1, blockquote, `Base URL:`, H2 link sections, `Optional` last) and `/llms-full.txt` carries the whole catalog (games, all 144 answers, release notes, policy summaries) in one markdown file. Both are generated from the content collections; `rel="describedby"` is in every page's `<head>` and in the `Link` header. Google Search ignores llms.txt — it is for assistants and agents.
- **Feeds** — `/rss.xml` and `/atom.xml` from the same update entries.
- **IndexNow** — key file `/<key>.txt` written on every build from `scripts/indexnow-config.mjs`; the key is sent in the JSON POST to `https://api.indexnow.org/indexnow` (Bing, Yandex, Seznam, Naver, Yep, Amazon — Google does not take part). `.github/workflows/indexnow.yml` runs on every push to `main`: `scripts/indexnow.mjs` waits until `https://games.ceptile.com/deploy.json` reports the pushed commit, checks the key file, maps the changed files to URLs (docs-only pushes submit nothing) and retries 429/5xx. `deploy.json` is served `no-store` and `noindex`. Manual runs: `npm run indexnow -- --all`.

## Error handling

`docs/ERROR-HANDLING.md` is the full reference: the page catalogue (4xx, 5xx, Cloudflare 520–530, generic `/4xx/` and `/5xx/`), the copy rules, the client fault surface and the Cloudflare dashboard setup.

- **404** is `dist/404.html` (`src/pages/404.astro`), served by Cloudflare Pages with a real 404 status (with or without a trailing slash — in `astro dev` a small Vite middleware in `astro.config.mjs` adds the slash internally so Astro's own "404: Not Found" template never appears): live address and UTC time in a diagnostics row, **Copy details**, a report mailto, a GET search form into `/games/?q=` and recovery links. It works without JavaScript.
- **Every other code** is a page at `/<code>/` generated from `src/data/errors.ts` through `ErrorPage.astro`. Transient errors lead with **Try again** (a reload that works even when Cloudflare serves the page at the original address); server errors say plainly that the fault is ours.
- **Cloudflare edge errors** use the self-contained assets in `public/cloudflare/` (`5xx`, `1000s`, `blocked`, `challenge`, `rule-error`) — one HTML file each with inline CSS and the inline gamepad mark, Cloudflare tokens wired, no external requests. Point Cloudflare's Custom Error Pages / Custom Error Rules at them as described in `docs/ERROR-HANDLING.md`.
- **In the browser**, `src/scripts/site.ts` catches uncaught errors and rejected promises and shows one `role="alert"` notice with Reload and Dismiss, shows an offline notice that clears itself when the connection returns, and every `localStorage` access is guarded. Error handling sends nothing anywhere; the site's only third-party requests are Google AdSense and Google Tag Manager/Google Analytics, both allowlisted in `connect-src`.

## AdSense

Content pages (English and localized) load Google AdSense auto ads; error, offline, style-guide and legal/contact pages set `noAds` and load no ad code:

```html
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1307106797085034" crossorigin="anonymous"></script>
<meta name="google-adsense-account" content="ca-pub-1307106797085034" />
```

The CSP in `public/_headers` permits only Google's ad and analytics hosts (`pagead2.googlesyndication.com`, `*.googlesyndication.com`, `*.doubleclick.net`, `*.adtrafficquality.google`, `*.google.com`, `*.gstatic.com`, `*.googleusercontent.com`, `fundingchoicesmessages.google.com`, `*.googletagmanager.com`, `*.google-analytics.com`, `*.analytics.google.com`) plus `style-src 'unsafe-inline'` for the ad slots; every other third party is still blocked. The privacy policy (version 1.2) explains AdSense cookies, Google Tag Manager/Analytics and how to control them. `npm run verify` checks the scripts on sample pages and the CSP allowlist.

## Google Tag Manager

Every page — English, localized, error, offline and legal — loads the Google Tag Manager container `GTM-5FJQNH8J` immediately after `<head>`:

```html
<script async src="https://www.googletagmanager.com/gtm.js?id=GTM-5FJQNH8J"></script>
<script is:inline src="/gtm-init.js"></script>
```

`/gtm-init.js` is a same-origin copy of the `dataLayer`/`gtag` bootstrap so the strict CSP needs no inline-script exception, and a hidden `<noscript>` iframe is placed at the start of `<body>` for clients without JavaScript. `npm run verify` checks for exactly one container tag on sampled pages, the bootstrap file, the CSP allowlist and the privacy policy text.

## Security model

- **No backend, no database, no secrets** in the repository or the build.
- **Content-Security-Policy** (from `public/_headers`): `default-src 'none'; script-src 'self' 'inline-speculation-rules'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; manifest-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests`. The only exception is `/cloudflare/*`, the edge error assets that Cloudflare serves in place of the site: they get `default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; frame-ancestors 'none'` because they are single self-contained files with one inline `<style>` and are never loaded as part of the site's own pages. `'inline-speculation-rules'` only permits `<script type="speculationrules">` data blocks that Astro's prefetch injects; it does not allow executable inline JavaScript. There are still **no inline styles**: theme and text-size changes are expressed as `data-*` attributes on `<html>` (`/theme.js` runs from the same origin), never as `style` attributes.
  There are **no inline scripts and no inline styles** in the output — JSON-LD blocks are data, not script, and are not subject to `script-src`. `astro.config.mjs` sets `inlineStylesheets: 'never'` and `vite.build.assetsInlineLimit: 0` so this stays true.
- **Other headers:** HSTS (2 years), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, a restrictive `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin`, `X-XSS-Protection: 0`.
- **Third-party requests:** Google AdSense (ads) and Google Tag Manager with Google Analytics (aggregate traffic). Fonts, styles and images are first-party; no other third-party scripts run and all other hosts are blocked by CSP.
- **External links** use `target="_blank" rel="noopener"` and stay do-follow (no `nofollow`, no `sponsored`).
- **Client storage:** three `localStorage` keys on the visitor's own device — `ceptile-games:settings` (theme, text size, motion), `ceptile-games:played` (recently opened games, up to 8) and `ceptile-games:saved` (My games). None is ever transmitted; all are documented in `/privacy/` and verified by `npm run verify`.
- **User input:** the search box filters server-rendered cards with `textContent`/`hidden` only — no `innerHTML`, no `eval`, so there is no injection surface.
- All JSON-LD is serialized with `<` escaped (`\u003c`).

## FAQ system

`docs/FAQ.md` records the research, Google's 2026 position on FAQ markup, the question inventory and the writing rules.

- **187 questions across 13 pages**: `/` 20, `/faq/` 66 in 10 groups, `/games/planet/` 18, six landing pages 8–11 each (`/free-online-games/` 11, `/browser-games/` 11, `/no-download-games/` 11, `/games-for-kids/` 11, `/best-free-online-games/` 8, `/online-games-for-pc/` 8), `/games/` 8, `/about/` 6, `/contact/` 5, `/updates/` 4.
- **One source of truth**: every answer lives in `src/data/faq/` (or the `faq` array of a game JSON). `Faq.astro` renders the visible accordion and `faqSchema()` emits the matching `FAQPage` JSON-LD from the same array.
- **Why it is worth doing:** Google retired FAQ rich results on 7 May 2026 (FAQPage markup is still valid Schema.org and still read by other engines/tools); what drives People Also Ask and AI answers is the visible, well-phrased Q&A. The FAQ hub page (`/faq/`) adds ~2,700 words of question-style content and is linked from every FAQ section, the footer and `llms.txt`.

## SEO

`docs/SEO.md` records the keyword research (volumes, difficulty), the competitor analysis (Poki, CrazyGames, Coolmath, itch.io, Y8), Google's 2026 guidance, the full keyword map and what was implemented on-page.

- **Home** targets the head terms *online games* / *free games* / *free online games*: title, meta description, H1 ("Free online games that open in a tab."), a 1,155-word guide section (`[data-seo-guide]`) with a table of contents, and a 20-question FAQ with `FAQPage` schema.
- **Six landing pages** target the supporting clusters: `/free-online-games/`, `/best-free-online-games/`, `/browser-games/`, `/no-download-games/`, `/online-games-for-pc/`, `/games-for-kids/` — each 1,000–1,600 words of unique copy, an FAQ, `CollectionPage` + `ItemList` + `FAQPage` + `BreadcrumbList` schema, its own titled Open Graph image and internal links to the catalog and each other. The research, competitor analysis and keyword map are in `docs/SEO.md`.
- **Game page** targets *Planet free online 3D driving game* with `VideoGame` schema (feature list, keywords, offers, 13 languages).
- **Every page** has canonical + `hreflang` (en, x-default), Open Graph + Twitter tags with a 1200×630 image, one `h1`, descriptive heading hierarchy, and the sitemap carries `lastmod` and priorities.
- **Parent backlinks (do-follow):** Ceptile Games is a product of Ceptile (ceptile.com, an AI search engine). Every page carries a "Go to Ceptile" button in the navbar (lg+ and inside the mobile menu), the hero and the footer, plus a do-follow `ceptile.com` link in `<main>`. Home, About, Contact, Updates, the Planet page and all four landing pages include a "Part of Ceptile" section (`CeptileSuite`) linking ceptile.com and the sister products — chat.ceptile.com, aidetector.ceptile.com, webpage.ceptile.com and decodeword.ceptile.com — with `rel="noopener"` only (no `nofollow`).
- **Not used on purpose:** keyword meta tags, doorway pages, hidden text, fake rating markup and “unblocked games” filter-bypass promises.

## Updating site-wide facts

- Company details, email, ecosystem links, tagline, launch date: `src/data/site.ts`
- Legal pages "Last updated" date: `LEGAL_UPDATED` in `src/data/site.ts`
- Security contact expiry: `public/.well-known/security.txt` (RFC 9116 requires a future `Expires`; renew it yearly)
- Social preview image: `public/og/ceptile-games.jpg`

## Notes

- `package.json` pins patched transitive versions of `css-what` (^8.1.0) and `domutils` (^4.1.2) via `overrides`, which clears every advisory from Astro's build-time SVG optimizer without downgrading Astro. `npm audit --omit=dev --audit-level=high` reports 0 vulnerabilities and the CI audit step passes.
- `images/` holds the original generated key art; the site itself uses real Planet gameplay screenshots (`src/assets/games/planet-shot-*.jpg`) everywhere — cover, gallery, cards, social images.
- **Ceptile Games logo** (gamepad mark, master `src/assets/brand/ceptile-games-logo-raw.svg`): `node scripts/build-logo.mjs` generates the adaptive inline SVG (`src/assets/brand/ceptile-games-logo.svg`, used via `<CeptileGamesLogo />` as the header/footer brand mark) and light/dark SVGs + PNGs in `public/brand/ceptile-games-logo-*`.
- **Ceptile AI logo** (parent company: spiral icon + wordmark, downloaded from ceptile.com): `public/brand/ceptile-ai-logo-{light,dark}.{png,webp}`. `<CeptileAiLogo />` shows the white artwork in dark theme and the black artwork in light theme; it appears on every “Go to Ceptile” button, the “Part of Ceptile” sections and the press kit.
