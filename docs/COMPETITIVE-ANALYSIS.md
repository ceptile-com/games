# Ceptile Games — competitive analysis and roadmap

Research date: **22 December 2026**. Pages inspected live: poki.com, poki.com/en/g/2048, crazygames.com, crazygames.com/game/moto-x3m, itch.io/games/html5, y8.com, armorgames.com, coolmathgames.com, nytimes.com/games, frvr.com, neal.fun (blocked by bot protection). Also the Ceptile properties ceptile.com and planet.ceptile.com, whose facts and structure this site mirrors (llms.txt, 13 hreflang locales, FAQ/VideoGame schema, PWA).

## Who the competitors actually are

| Type | Sites | Why they matter |
| --- | --- | --- |
| Mega portals | Poki, CrazyGames, Y8 | Tens of millions of players, thousands of games, ratings, favorites, leaderboards |
| Indie catalogs | itch.io | 800k+ browser-playable games, tags, devlogs, collections |
| Curated/learning | Coolmath Games, Armor Games, Kongregate | Handpicked catalogs, quests, badges, accounts |
| Brand game hubs | NYT Games, FRVR | A single company listing its own games as destinations (our closest model) |

Ceptile Games is **not** trying to be a 1,000-game portal. It is a **branded catalog** for one publisher's games — the NYT Games / FRVR model — so the parity bar is: every game is easy to find, every game page answers every question, and the hub is faster and cleaner than any portal.

## Feature matrix (what was observed on 22 Dec 2026)

| Feature | Poki | CrazyGames | itch.io | NYT Games | Ceptile Games (now) |
| --- | --- | --- | --- | --- | --- |
| Search | Yes, header | Yes, header | Yes | No (curated) | Yes, on `/games/` (instant, URL-synced) |
| Genre/category filters | Yes (categories) | Yes (genres + tags) | Yes (tags) | No | Yes (auto-generated pills, appears at 2+ genres) |
| Sorting | Popular/new | Hot/new/updated | Multiple | No | Featured / Newest / A to Z |
| URL reflects filter state | Partial | Partial | Yes | n/a | Yes (`?q=&genre=&sort=`) |
| "New"/"Updated" sections | Yes | Yes | Yes | Yes | Yes — `/updates/` page + RSS |
| Continue playing / recently played | Yes (cookies/account) | Yes (account) | Library | Stats | Yes — "Played before" label via localStorage |
| Favorites | Account | Account | Collections | Yes | Not yet (no accounts by design) |
| Ratings / comments | Yes | Yes | Yes | No | Not yet (would need a backend) |
| In-page play + fullscreen | Yes | Yes | Yes | Yes | Links out to the game (do-follow) |
| Per-game how-to-play, controls, FAQ | Yes | Yes | Dev notes | Yes | Yes |
| Screenshots / gameplay video | Yes | Yes + video | Yes | Yes | Cover art only — **gap** |
| Related / similar games | Yes | Yes | Yes | Yes | Section exists, appears at 2+ games |
| Game structured data | ItemPage, Breadcrumb, FAQ | VideoObject, FAQ, Breadcrumb | Minimal | NewsArticle | Organization, WebSite, WebPage, Breadcrumb, **VideoGame**, FAQPage, ItemList |
| Multi-language | 20+ | 10+ | Community | English | English only — **gap** (Planet itself ships 13) |
| Ads | Heavy | Heavy | Some | Paywall/subscription | **None on the catalog; ad-funded inside the games** |
| Accounts required | No | No | Optional | Yes for stats | **No** |
| Third-party trackers | Many | Many | Some | Many | **None** |
| AI/LLM discovery files | No | No | No | No | **Yes** (`llms.txt`, machine-readable summary) |
| Privacy-first, no cookies | No | No | No | No | **Yes** |

## What each competitor does well that we should match or beat

**Poki**
- Game pages are structured as *How it works → Controls → Tips → Who created it → Similar games → About → Related categories → FAQ*. We already cover every section except tips and similar games.
- Very strong internal linking (related categories, similar games) that keeps sessions alive. Our equivalent will be genre pages and "more games" once the catalog grows.
- Clean item page schema (ItemPage + BreadcrumbList + FAQPage). We exceed this with `VideoGame`.

**CrazyGames**
- Explicit fact rows on the game page (Developer, Release Date, Platforms, Last Updated, Controls). Our facts panel has all of these and more.
- "Updated" feed as a discovery surface. Our `/updates/` plus RSS is the same idea, without ads interrupting the browsing experience.
- Heavy on leaderboards and daily hooks. Planet already has a daily UTC challenge with shareable seed codes — surfacing "Today's Planet challenge" on the hub would match this without any backend.

**itch.io**
- Tags, filters and URL state are first-class. Ours are URL-driven and work without JavaScript for the base catalog.
- Devlogs. Our Updates page is a lighter version; a per-game devlog tag can come later.

**NYT Games / FRVR**
- A single page that simply lists every game as a first-class destination, branded around the company. That is exactly what this site now is, minus the account wall.
- FRVR uses almost no structured data — an easy place to beat them.

## Where Ceptile Games is already better

1. **Speed.** Static HTML from Cloudflare's edge: ~7.7 KB gzipped HTML, ~7.3 KB CSS, ~1.1 KB JS, two self-hosted fonts, one AVIF image. No framework runtime; the only third-party requests are Google AdSense and Google Tag Manager/Google Analytics.
2. **No accounts, no trackers, and no ad tech on the catalog.** The games are ad-funded like the portals', but the hub that indexes them carries no ad code, no consent banners and no trackers, so it stays as fast and private as a static brochure — a real differentiator to state on every page. Every game page also states plainly that the game is ad-supported and points to the game's own privacy policy for its ad partners.
3. **Security.** Strict CSP with no inline script or style, HSTS, COOP/CORP, Permissions-Policy, no cookies, no external requests. None of the mega portals can ship this because of ad tech.
4. **Structured data and AI discoverability.** `VideoGame`, `ItemList`, `FAQPage`, `BreadcrumbList`, `Organization`, `WebSite`, plus `llms.txt` and a plain-language feed. Competitors are thin here.
5. **The game page is a single source of truth.** Controls, platforms, release/update dates, tech, languages, offline support, ads/accounts status, FAQ and official guides are all in one page with anchor links.
6. **Works without JavaScript.** Search, filters and navigation degrade gracefully; competitors are JS-only apps.
7. **Privacy by architecture.** localStorage only, documented in a privacy policy that matches the build exactly.

## Ideas to make it better (prioritised)

### Ship next (high impact, no backend)
1. **Real screenshots and a gameplay clip on the Planet page.** One cover image is thin next to Poki/CrazyGames. Capture 3–4 in-game frames (AVIF, `loading="lazy"`, explicit dimensions) and a muted 10–15 s WebM/MP4 loop with a poster; add `VideoObject` and `screenshot` to the `VideoGame` schema.
2. **Annotated table of contents on game pages.** Sticky in-page nav (About, Features, Controls, FAQ) on long pages — CrazyGames' sections are scannable and ours will be at 2+ feature blocks.
3. **Localised hub in the 13 languages Planet already supports.** `/es/`, `/hi/`, `/ja/`… with `hreflang` and translated metadata and UI strings. This is the single biggest traffic multiplier and the infrastructure (subpath i18n in Astro) is built in. It also mirrors what Planet already does.
4. **Genre landing pages** (`/genres/driving/`, `/genres/off-road/`) generated automatically with unique copy from game data, once there are enough games to make them substantive (3+ per genre). Add `CollectionPage`/`ItemList` schema.
5. **A "Today's Planet challenge" strip on the home page** linking to `planet.ceptile.com/daily-challenge` — matches CrazyGames daily hooks with zero backend.
6. **IndexNow + sitemap ping on deploy.** A Cloudflare Pages deploy hook that pings IndexNow (Bing/Yandex) and Google's sitemap ping so new games are indexed within hours. Key file goes in `public/`.
7. **`/press/` kit** with logos, product facts, screenshots and a short boilerplate for media, with `ImageObject` schema.
8. **Ad transparency on game pages.** Already shown: a curly-quoted “Ad-supported” pill and an “Ads: Ad-supported” fact row on `/games/planet/`, plus a section in `/privacy/` that explains ads run inside each game on its own address. Next: link each game's own privacy policy from its facts panel, and keep the `ads` flag in the game JSON as the single switch for all of it.

### Worth doing when the catalog grows
8. **Build-time search index (Pagefind)** when there are 25+ games; today the client filter is faster and smaller.
9. **Favorites in localStorage** ("My games" filter) — competitor parity without accounts.
10. **Continue playing row** on the home page built from the existing `ceptile-games:played` key.
11. **BizDev-ready data:** optional `embedUrl` per game so a game can be played inside a modal/iframe on its page (with `frame-src` narrowed to `https://planet.ceptile.com`), plus a fullscreen button — matching Poki/CrazyGames without giving up the do-follow outbound link.
12. **Per-game devlogs** using the existing updates collection with a `game` filter (`/updates/?game=planet`), and an RSS feed per game.
13. **Player stats** (players today, total runs) if Planet ever exposes a tiny read-only JSON endpoint: a `build`-time fetch with a static fallback keeps the site static and safe.

### Operational hardening
14. **Cloudflare Web Analytics** (cookieless) or nothing at all — if enabled, update the privacy policy first; the current policy states none is enabled.
15. **CSP reporting endpoint** (`report-uri` / `report-to` via Cloudflare) in report-only mode for a week, then enforce.
16. **Uptime + Core Web Vitals monitoring** (Cloudflare Health Checks or an external checker) with an alert to the support mailbox.
17. **Submit HSTS preload** once every `*.ceptile.com` host is HTTPS-only (the header already sends `preload`).
18. **Legal review** of `/privacy/` and `/terms/` by counsel before launch; renew `public/.well-known/security.txt` `Expires` yearly.
19. **`<meta name="theme-color">` variants** for light-mode browser chrome, and a print stylesheet for the legal pages.
20. **Automated link checker in CI** (the existing `scripts/verify.mjs` already fails on broken internal links and nofollow game links; run it on every PR).

## 9. Feature-parity record (checked 22 Dec 2026)

Recon method: fetched and scanned the home, game, FAQ and parents pages of poki.com, crazygames.com, armorgames.com, coolmathgames.com, y8.com, itch.io, gamepix.com, playhop.com, frvr.com and kongregate.com, then compared every feature they expose.

| Feature seen on competitor sites | Ceptile Games status |
| --- | --- |
| Search with instant filtering | ✅ `/games/` search with `/` keyboard shortcut, URL-synced |
| Genre / category filters | ✅ genre pills (appear at 2+ genres), URL-synced |
| Sorting (new, popular, updated, A–Z) | ✅ Featured, Newest, Recently updated, A to Z |
| "Random game" (Armor Games) | ✅ "Surprise me" button on the catalog |
| Screenshots / media gallery | ✅ new: 2 real in-game screenshots on `/games/planet/`, native `<dialog>` lightbox with Previous/Next, arrow keys, Esc, caption, counter |
| How to play + controls | ✅ controls tables (keyboard + touch), new Tips section (7 tips) |
| Related / similar games | ✅ "More games" grid + related-links blocks |
| Favorites / saved games | ✅ new: bookmark button on cards and game page → `localStorage`, "Saved (n)" filter on the catalog, empty state |
| Continue playing / recently played | ✅ new: "Continue playing" strip on the home page + "Played before" badges, `localStorage` |
| Share / copy link | ✅ Copy-link tool with clipboard fallback and live announcement |
| Dark mode | ✅ dark + light themes, System/Light/Dark, text-size slider, reduce-motion switch |
| FAQ (Poki: 27 Qs) | ✅ 187 questions across 13 pages (`docs/FAQ.md`) + FAQPage JSON-LD |
| Parents / kids safety page | ✅ `/games-for-kids/` parent guide + FAQ |
| Press / media assets | ✅ new: `/press/` with boilerplate, facts, downloadable logos, icons, screenshots, colours, usage rules |
| Language switching | ⏳ English-only hub at launch; Planet itself ships 13 languages. `hreflang` scaffolding is in place for future locales. |
| Accounts, cloud saves, ratings, comments, leaderboards, achievements | ❌ deliberate: no backend, no accounts, no personal data. localStorage features (saved, recently played, settings) give the useful part without a login. |
| In-page play + fullscreen embed | ❌ Planet sends `frame-ancestors 'none'` and `X-Frame-Options: DENY`, so it cannot be framed; Play opens it in a new tab (do-follow link). |
| App store apps | ❌ not needed: games run in the browser; Planet installs as a PWA. |
| Developer submissions portal | ❌ Ceptile Games is a studio catalog, not an open portal; partnership contact is on `/contact/`. |
| Genre landing pages | ⏳ planned once a genre has 3+ games (avoids thin duplicate pages today). |

New automated checks in `npm run verify` cover every ✅ above: gallery open/wrap/arrow-key/Escape and image loading, save/unsave + Saved filter + persistence + empty state, "Recently updated" sort, `/` shortcut, Surprise me navigation, Continue playing strip + badge persistence, the press page, and a CSP check that no page contains an inline `style` attribute.

## Deliberately rejected (and why)

- **Ad networks, ad slots or interstitials on the catalog site** — the games are ad-funded and the ads belong inside them, on their own addresses. Keeping games.ceptile.com free of ad code is what lets it keep its strict CSP, sub-second loads and zero-cookie privacy promise; ad serving, consent and measurement stay with each game and its partners under that game's policy. (The catalog does state honestly that every game is ad-supported.)
- **Accounts, comments, ratings in a database** — they need a backend, moderation and a privacy budget; the brief says no API/database, and none of the competitors' account features beat instant play.
- **Embedding third-party analytics or fonts** — every third-party request widens the CSP and slows first paint.
- **Copies of competitor UI** — the visual system follows `DESIGN.md` (dark cinematic surfaces, one electric blue accent, Inter/Inter Tight, hairline borders, 1.5rem cards) and keeps a distinct Ceptile mark and voice.
