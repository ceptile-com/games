# Ceptile Games — launch checklist

## 0. Repo status — ready to deploy

Everything that lives in this repository is finished and verified: `npm run check` (0 errors), `npm run build` (81 pages), `npm run verify` (all checks including the responsive matrix, the real offline PWA test and the 12-language i18n suite) and `npm audit --omit=dev --audit-level=high` (0 vulnerabilities). The only open items below are steps that need the GitHub repository, the Cloudflare dashboard/zone, search-engine accounts, or legal counsel.

## 1. Before the first deploy (already done in this repo)

- [x] `npm run check` — 0 errors, 0 warnings, 0 hints
- [x] `npm run build` — 81 static pages (16 English content pages, 36 translated pages across 12 languages, `/styleguide/`, `/offline/`, 27 error pages) + `sitemap.xml`, `sitemap-index.xml`, `rss.xml`, `atom.xml`, `llms.txt`, `llms-full.txt`, `deploy.json`, `sw.js` and the IndexNow key file
- [x] `npm run serve:dist` + `npm run verify` — all checks pass (console/CSP errors, metadata, JSON-LD, images, links, a11y, responsive matrix 17 routes × 15 viewports, PWA/offline, catalog behaviour, mobile menu, "Played before", sitemap, i18n suite)
- [x] `npm audit --omit=dev --audit-level=high` → **0 vulnerabilities** (css-what ^8.1.0 and domutils ^4.1.2 pinned via `overrides`)
- [x] Error system (`docs/ERROR-HANDLING.md`): branded 404 (`dist/404.html`, real 404 status, search + diagnostics + report), pages at `/400/`…`/530/` plus `/4xx/` and `/5xx/` from `src/data/errors.ts`, self-contained Cloudflare edge assets in `public/cloudflare/`, client fault/offline notices, `no-store` + `X-Robots-Tag: noindex` headers, error pages excluded from the sitemap and robots
- [x] Security headers in `public/_headers`: strict CSP with the Google AdSense allowlist (`pagead2.googlesyndication.com`, `*.googlesyndication.com`, `*.doubleclick.net`, `*.adtrafficquality.google`, `*.google.com`, `*.gstatic.com`, `*.googleusercontent.com`, `style-src 'unsafe-inline'` for ad slots); no inline script or style in the static HTML
- [x] `astro check` with `astro/tsconfigs/strictest` (0 errors/warnings/hints); Lightning CSS minifier; hover prefetch via the Speculation Rules API
- [x] GitHub Actions CI (`.github/workflows/ci.yml`): install → audit → type-check → build → headless-Chrome verification on every push
- [x] Game links are do-follow (`rel="noopener"`, no `nofollow`)
- [x] Parent backlink to ceptile.com (do-follow) in navbar, hero, footer and main content of every page; sister products (chat, aidetector, webpage, decodeword) linked in the main-content "Part of Ceptile" sections — all verified by `npm run verify`
- [x] FAQ system: 187 visible questions across 13 pages with matching `FAQPage` JSON-LD (`docs/FAQ.md`). Note: Google stopped showing FAQ rich results on 7 May 2026; the value now is in visible Q&A for People Also Ask / AI answers, and the markup stays valid for other engines and tools
- [x] Crawl and indexing system (`docs/INDEXING.md`): `robots.txt` (single `User-agent: *` group per RFC 9309, everything allowed except `/404.html`, `/cloudflare/`, `/cdn-cgi/`, `/deploy.json`, one `Sitemap:` line), `sitemap.xml` generated from `src/lib/sitemap.ts` with 52 URLs (16 English + 36 translated), real `lastmod` dates, image entries and `<xhtml:link>` hreflang alternates, Atom + RSS feeds, `llms.txt` (v2.1) and `llms-full.txt`, `<head>` / `Link` discovery, IndexNow key file, `deploy.json`, and the automatic `.github/workflows/indexnow.yml` deploy ping — all checked by `npm run verify`
- [x] Responsive + PWA (`docs/RESPONSIVE-PWA.md`): Android-style bottom tab bar below 768px, safe-area and 44px touch targets, installable `site.webmanifest` (any + maskable icons, shortcuts, screenshots), generated service worker with `/offline/` fallback, install meta tags, and a verification matrix of 17 routes × 15 viewports (320px–2560px) plus a real offline test
- [x] i18n (`docs/I18N.md`): 12 languages × 3 fully translated pages (home, games catalog, Planet page) with hreflang clusters (13 languages + x-default), Arabic RTL, language menus, FAQPage schema, sitemap xhtml alternates — all verified by `npm run verify`
- [x] `site.webmanifest`, `.well-known/security.txt`
- [x] On-page SEO pass 2: head terms *online games* / *free games* in the home title, description, H1 and 1,155-word guide; two new guide pages (`/best-free-online-games/`, `/online-games-for-pc/`); expanded catalog copy (931 words); 187 FAQs; titled Open Graph cards for every guide; all 25 requested keywords plus 8 researched long tails verified on their mapped pages (`docs/SEO.md`)

## 2. Deploy to Cloudflare Pages

- [x] Repository pushed to GitHub: **https://github.com/ceptile-com/games** (branch `main`)
- [x] Cloudflare Pages project **`ceptile-games`** created (account `97ec14bf1a9a9ff30229d36f747e9587`), build config already set to `npm run build` → `dist`, production branch `main`
- [x] First production deployment live: **https://ceptile-games.pages.dev** (deployment `1c31d55d.ceptile-games.pages.dev`); `npm run deploy` rebuilds and deploys again via Wrangler
- [ ] Connect the GitHub repository to the existing `ceptile-games` Pages project in the dashboard (**Settings → Builds & deployments → Connect to Git**); Cloudflare Pages will then build every push to `main` automatically (settings are already preset)
- [ ] **DNS record for the custom domain** — the domain `games.ceptile.com` is already attached to the Pages project and waits for DNS: in the **ceptile.com** zone add `CNAME` · name `games` · target `ceptile-games.pages.dev` · **Proxied**. Pages verifies and issues the certificate automatically; the current pending error is `CNAME record not set`
- [ ] Confirm `https://games.ceptile.com/` loads after the DNS record propagates
- [ ] Node version: **24 LTS** — already pinned by `.nvmrc` and `.node-version`; optionally set `NODE_VERSION=24` (the Pages v3 build image defaults to 22.23.4 and honours either override)
- [ ] Deploy, open the `*.pages.dev` URL and check `/`, `/games/`, `/games/planet/`, `/updates/`, `/rss.xml`, `/does-not-exist/` (should be the branded 404 page with HTTP 404)
- [ ] Confirm error pages respond as designed: `curl -sI https://games.ceptile.com/does-not-exist/` → 404; `/500/` → 200 with `cache-control: no-store` and `x-robots-tag: noindex`; `/cloudflare/5xx.html` → 200 and contains `::CLOUDFLARE_ERROR_500S_BOX::`
- [ ] Custom domain → add **`games.ceptile.com`**; wait for the certificate; confirm HTTP → HTTPS redirect
- [ ] Point the `games` DNS record at the Pages project if Cloudflare has not done it automatically
- [ ] Confirm response headers on the live domain: `curl -sI https://games.ceptile.com/` shows `content-security-policy`, `strict-transport-security`, `x-frame-options`, `referrer-policy`, `permissions-policy`
- [ ] Confirm `/_astro/*` and `/fonts/*` return `cache-control: public, max-age=31536000, immutable`
- [ ] Confirm `/play` redirects to `https://planet.ceptile.com/`
- [ ] Check the PWA on a real phone: Chrome (Android) → Install app → opens standalone with the bottom tab bar and status bar in `#101014`; iPhone Safari → Add to Home Screen; DevTools → Application → Manifest shows no installability errors and `/sw.js` is activated
- [ ] Confirm `/sw.js` is served with `cache-control: no-cache` and `/offline/` returns 200 with `no-store` and `x-robots-tag: noindex`
- [ ] Confirm the crawler files on the live domain: `curl -sI https://games.ceptile.com/sitemap.xml` → 200 `application/xml`; `/robots.txt` → 200; `/llms.txt` and `/llms-full.txt` → 200 `text/plain`; `/atom.xml` → 200 `application/atom+xml`; `curl -s https://games.ceptile.com/73ac616ba9474820cb8b62ea4016e3a3.txt` → exactly the key; `curl -s https://games.ceptile.com/deploy.json` → the deployed commit SHA
- [ ] Keep the GitHub repository connected to the Cloudflare Pages project: pushes to `main` deploy `dist/` and the IndexNow workflow can then confirm the deploy through `/deploy.json`
- [ ] After the first deploy, open the Actions tab → **IndexNow** → **Run workflow** (mode `all`) once, so every URL is submitted together (later pushes submit only what changed)
- [ ] In the Cloudflare dashboard for the `ceptile.com` zone: **Rules → Settings → Error Pages** → Custom page → set 5XX Errors to `https://games.ceptile.com/cloudflare/5xx.html`, 1XXX Errors to `…/cloudflare/1000s.html`, WAF / IP-country / rate-limiting blocks to `…/cloudflare/blocked.html`, and challenges to `…/cloudflare/challenge.html` (or keep Cloudflare's default challenge page). Preview each one from the dashboard (`docs/ERROR-HANDLING.md` §5.2)
- [ ] Add one **Custom Error Rule** for 500, 501, 503, 505 and other statuses (Error Pages skip those): condition `http.response.status_code ge 400 and http.response.status_code ne 404 and http.response.status_code lt 600`, custom error asset `https://games.ceptile.com/cloudflare/rule-error.html`, status unchanged. Confirm a normal `/does-not-exist/` still shows the site's own 404 (`docs/ERROR-HANDLING.md` §5.3)
- [ ] Do **not** add an unconditional Custom Error Rule (it would replace the site's 404), and do not point an Error Page at `/404.html`

## 3. Search and AI engines

- [ ] Add `games.ceptile.com` in **Google Search Console** as a Domain property (DNS TXT), open Sitemaps and submit `https://games.ceptile.com/sitemap.xml`; check the Settings → robots.txt report shows no errors, and the international targeting report shows no hreflang errors for the three 13-language clusters (home, `/games/`, `/games/planet/`)
- [ ] In **Bing Webmaster Tools** import the site from Google Search Console (or verify), submit the same sitemap; IndexNow submissions appear under IndexNow / URL Submission
- [ ] In **Yandex Webmaster** add the site and submit `https://games.ceptile.com/sitemap.xml`; IndexNow arrives through the shared endpoint (Seznam, Naver, Yep and Amazon need no account)
- [ ] Check the first IndexNow workflow run in GitHub Actions: it should log "key file verified", "Cloudflare Pages is serving commit …" and "accepted (200/202)"; a docs-only push should log "nothing to submit" 
- [ ] Request indexing for the 16 English URLs (including `/faq/`) and spot-check the translated clusters (`/hi/`, `/es/games/`, `/ar/games/planet/`); validate structured data with the Schema Markup Validator on `/`, `/faq/`, `/games/planet/` and the six landing pages (`/free-online-games/`, `/best-free-online-games/`, `/browser-games/`, `/no-download-games/`, `/online-games-for-pc/`, `/games-for-kids/`)
- [ ] Follow `docs/SEO.md` §7–8: link from ceptile.com and planet.ceptile.com, track the keyword map weekly, ship more games to grow indexable pages
- [ ] Validate structured data with the Rich Results Test and `validator.schema.org` on `/` and `/games/planet/`
- [x] IndexNow key file and automatic deploy ping (`.github/workflows/indexnow.yml`, `scripts/indexnow.mjs`) — verify the first workflow run after the repo is connected to Pages
- [ ] Link to `https://games.ceptile.com/` from `planet.ceptile.com` and `ceptile.com` (footer or ecosystem list) so the hub inherits authority

## 4. Security housekeeping

- [x] `public/.well-known/security.txt` reviewed — `Expires: 2027-12-31`; renew yearly
- [ ] In the AdSense dashboard confirm `games.ceptile.com` is verified (the `google-adsense-account` meta and the site script are live) and ads.txt is not required for auto ads
- [ ] Quick check after launch: view a live page's source for the `adsbygoogle.js` script and check DevTools console shows no CSP violations from Google ad domains
- [ ] Add a Cloudflare CSP report-only policy if you want violation telemetry, then enforce after a clean week
- [ ] Submit the domain to the HSTS preload list only after every `*.ceptile.com` host is HTTPS-only
- [ ] Have counsel review `/privacy/` (14 sections, v1.0) and `/terms/` (17 sections, v1.0) before launch — each claim in both documents maps to something in the codebase and is checked by `npm run verify` (`legal & company pages` block)
- [ ] Align the ad copy on `planet.ceptile.com`: this hub now states plainly that every game is free and ad-funded, but Planet's own `llms.txt`/FAQ still claim “no ad networks or tracking scripts”. Update those pages (and Planet's privacy policy) so both sites tell the same story
- [ ] Confirm the `ads` flag in each `src/content/games/<slug>.json` is accurate; it drives the “Ad-supported” pill, the “Ads” fact row and the features/FAQ copy on the game page
- [ ] If you ever enable Cloudflare Web Analytics, update `/privacy/` (it currently states no analytics are enabled) and the date in `LEGAL_UPDATED`

## 5. After launch

- [ ] Set up uptime monitoring (Cloudflare Health Checks or similar) on `https://games.ceptile.com/`
- [ ] Review `/styleguide/` in both themes before launch (it is `noindex` and not linked in navigation)
- [ ] Add 3–4 real Planet screenshots and a muted gameplay clip to `/games/planet/` (see `docs/COMPETITIVE-ANALYSIS.md`, idea 1)
- [ ] Add the next game: cover art → `src/content/games/<slug>.json` → optional `/og/<slug>.jpg` → optional update entry
- [ ] Translate the remaining English-only pages into the 12 languages — home, `/games/` and `/games/planet/` are done (`docs/I18N.md` §7); next are the six guides, FAQ hub, press, updates, about, contact and legal pages
- [ ] Run `npm run verify` against `VERIFY_BASE=https://games.ceptile.com` after the first deploy to confirm production behaves like `dist/`

## 6. Release process for every new game

1. Add cover art to `src/assets/games/` and the JSON file to `src/content/games/`
2. Optional: `public/og/<slug>.jpg` (1200×630) and an entry in `src/content/updates/`
3. `npm run check && npm run build && npm run serve:dist` (in another terminal) `&& npm run verify`
4. Commit and push — Cloudflare Pages deploys automatically
5. Confirm the new page is in `https://games.ceptile.com/sitemap.xml` and request indexing in Search Console (Bing and Yandex are pinged automatically by the IndexNow workflow)
