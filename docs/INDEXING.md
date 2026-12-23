# Crawling, sitemap, robots.txt, llms.txt and IndexNow

How games.ceptile.com presents itself to search engines, AI crawlers and indexers, and how every change is announced automatically.

Everything here is generated from the site's own data at build time, so links, counts and dates cannot drift from the pages. `npm run verify` checks all of it on every run.

---

## 1. What ships

| File | Built from | Purpose |
| --- | --- | --- |
| `/sitemap.xml` | `src/pages/sitemap.xml.ts` + `src/lib/sitemap.ts` | Canonical XML sitemap: every indexable page, its real `lastmod`, and the game images |
| `/sitemap-index.xml` | `src/pages/sitemap-index.xml.ts` | One-entry sitemap index over `/sitemap.xml` (compatibility with the earlier URL) |
| `/robots.txt` | `public/robots.txt` | Crawl rules; every crawler welcome, non-content paths blocked |
| `/llms.txt` | `src/pages/llms.txt.ts` | Concise site guide for AI agents (llms.txt v2.1 format) |
| `/llms-full.txt` | `src/pages/llms-full.txt.ts` | The whole catalog in one markdown file: games, 187 answers, release notes, policy summaries |
| `/rss.xml`, `/atom.xml` | `src/pages/rss.xml.ts`, `src/pages/atom.xml.ts` | Release-notes feeds in RSS 2.0 and Atom 1.0 |
| `/<key>.txt` | `scripts/build-indexnow.mjs` + `scripts/indexnow-config.mjs` | IndexNow ownership key (only the key, nothing else) |
| `/deploy.json` | `src/pages/deploy.json.ts` | Commit the deployment was built from; read by the IndexNow workflow |
| `<head>` links + `Link` header | `src/layouts/BaseLayout.astro`, `public/_headers` | `rel="sitemap"`, RSS, Atom, `llms.txt`, `llms-full.txt`, `rel="describedby"` |

Retired: `@astrojs/sitemap` (it stamped one `lastmod` and `priority` values on every URL and could not add images). `/sitemap-0.xml` no longer exists; `/sitemap-index.xml` still resolves.

---

## 2. Research notes (what the rules are, checked December 2026)

### 2.1 XML sitemaps

Sources: Google Search Central — [Build and submit a sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), [Image sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/image-sitemaps), [Sitemap index files](https://developers.google.com/search/docs/crawling-indexing/sitemaps/large-sitemaps); [sitemaps.org protocol](https://www.sitemaps.org/protocol.html).

- A single sitemap may hold **50,000 URLs / 50 MB uncompressed**, UTF-8, on one host. A sitemap index is only needed above that; if used, it must reference sitemaps in the **same directory or lower** and indexes cannot be nested.
- Only canonical, indexable URLs that return **200** belong in it. Redirects, `noindex` pages and error pages do not.
- `<lastmod>` is used by Google and Bing **only when it is consistently accurate** — the real date the page's content changed, never the build time. Omitting it beats faking it.
- `<priority>` and `<changefreq>` are **ignored by Google and Bing**. They remain valid in the protocol, so the site simply omits them.
- Image extension: `<image:image><image:loc>…</image:loc></image:image>` in the `http://www.google.com/schemas/sitemap-image/1.1` namespace. `<image:title>` and `<image:caption>` were removed from Google's documentation and are not used.
- Google retired the sitemap **ping** endpoint in 2023 (Bing followed). Submission now happens through `robots.txt` (`Sitemap:` line) and Search Console / Bing Webmaster Tools. There is no ping code in this repo on purpose.
- A sitemap helps discovery; it does not guarantee crawling or indexing.

### 2.2 robots.txt

Sources: [RFC 9309 (Robots Exclusion Protocol)](https://www.rfc-editor.org/rfc/rfc9309) and the 2026 crawler-token references from OpenAI, Anthropic, Perplexity, Google and Apple.

- A crawler matches its **own** `User-agent` group case-insensitively; if a group names it, it **ignores the `*` group entirely**. The classic bug: `Disallow: /private/` under `*` plus a polite `User-agent: GPTBot` / `Allow: /` group silently grants GPTBot access to `/private/`.
- Within a group the **longest matching path wins**; `Allow` wins an equal-length tie. Rule order does not matter.
- Parsers must read at least 500 KiB; content past that may be ignored. Crawlers may cache the file for up to 24 hours. A 5xx response for robots.txt makes RFC-compliant crawlers assume the whole site is disallowed, so robots.txt is a plain static file with no logic behind it.
- Search engines need CSS, JS, fonts and images to render pages, so blocking them hurts. `noindex` is done with a meta tag (and `X-Robots-Tag`), never by a `Disallow` rule — a blocked page can't be seen to be `noindex`.
- AI crawler tokens in 2026 include search/answer crawlers (`OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot`, `Googlebot`, `Applebot`, chat-time fetchers `ChatGPT-User`, `Claude-User`, `Perplexity-User`) and training/control tokens (`GPTBot`, `ClaudeBot`, `Google-Extended`, `Applebot-Extended`, `CCBot`, `meta-externalagent`). This site wants all of them, so no token needs its own group.

### 2.3 IndexNow

Sources: [indexnow.org/documentation](https://www.indexnow.org/documentation), [Yandex IndexNow API reference](https://yandex.com/support/webmaster/en/indexnow/reference), 2026 response-code write-ups.

- Protocol: `POST https://api.indexnow.org/indexnow` with `Content-Type: application/json; charset=utf-8` and `{ "host", "key", "keyLocation", "urlList" }`. The shared endpoint forwards to every participating engine: **Bing, Yandex, Seznam, Naver, Yep, Amazon**. **Google does not participate.**
- Key: 8–128 characters of `a-z A-Z 0-9 -`. Ownership is proven by a file on the host whose entire content is the key: at `https://<host>/<key>.txt` (or a `keyLocation` on the same host). No registration exists. Engines fetch the key file when they first see a submission.
- Up to **10,000 URLs per request**. Submit only URLs that were added, updated or deleted — not the whole site every time.
- Response codes: `200` accepted and key validated · `202` received, key validation pending (also success) · `204` nothing to process · `400` malformed request · `403` key not valid for host · `422` URL or `keyLocation` not on the host · `429` rate limited · `5xx` endpoint trouble. `429` and `5xx` are retried with backoff; `400/403/422` are not.
- A 200 means *received*, not *indexed*. Each engine still decides whether and when to crawl.

### 2.4 llms.txt and llms-full.txt

Sources: [llmstxt.org (v2.1)](https://llmstxt.org/), `llmstxt.org/core.md`, and 2026 analyses of the `llms-full.txt` convention.

- The spec defines **llms.txt only**: an H1 site name (the one required part), a blockquote summary, an optional standalone `Base URL: https://…/` line, free-form detail paragraphs/lists (H3+ allowed), then H2 sections whose bodies are markdown link lists `- [name](url): notes`. `## Optional` is conventionally last.
- v2.1 recommends link relations: `rel="describedby"` pointing at `/llms.txt`, and `rel="alternate" type="text/markdown"` for markdown versions of pages. This site adds `describedby` both as a `<link>` element and as an HTTP `Link:` header so non-HTML resources carry it too.
- `llms-full.txt` is **not** in the spec; it is an ecosystem convention for "everything in one file". The file here declares its grammar in a header comment (Mintlify style: `# Title` / `Source: <url>` / blank / body) and is generated from the same content collections as the pages.
- Google states that Search **ignores** llms.txt; it neither helps nor harms rankings. It exists for assistants and agents that choose to fetch it (Lighthouse's agentic-browsing checks audit for it).

---

## 3. Sitemap design

`src/lib/sitemap.ts` is the single source of truth.

**URLs (52 today):** the 16 English pages (home, catalog, game page, six guides, FAQ, press, updates, about, contact, privacy, terms) plus 36 translated pages: home, `/games/` and `/games/planet/` in each of the 12 languages (`/hi/…`, `/es/…`, `/ja/…`, `/fr/…`, `/de/…`, `/pt-br/…`, `/ko/…`, `/it/…`, `/zh-cn/…`, `/zh-tw/…`, `/ar/…`, `/ru/…`). All three clusters carry `<xhtml:link rel="alternate" hreflang>` entries.

Excluded: `/styleguide/` (noindex), all 27 error pages (noindex), `404.html`, feeds, text files, `/deploy.json`, `/cloudflare/*`.

**`lastmod` policy** — the date the page's own content last changed:

| Page | Date source |
| --- | --- |
| Game pages | the game's `updatedOn` (`src/content/games/<slug>.json`) |
| `/games/`, home | newest of `CONTENT_UPDATED`, game `updatedOn`, newest update entry |
| Guide pages, `/faq/`, `/press/`, `/about/`, `/contact/` | `CONTENT_UPDATED` (`src/data/site.ts`) |
| `/updates/` | newest entry in `src/content/updates/` |
| `/privacy/`, `/terms/` | `LEGAL_UPDATED` (`src/data/site.ts`) |

Bump `CONTENT_UPDATED` when you revise editorial copy; game and update dates come from frontmatter automatically.

**Images** use `<image:image><image:loc>` only (no deprecated caption/title) and point at the exact Astro-optimised files the pages render: the game cover on `/` and `/games/`, and the cover plus both screenshots on `/games/planet/`. Absolute URLs, same host, verified to return `image/*`.

**Adding a page or a game:** add the game JSON (or the page) and, for new static pages, extend the entry list in `src/lib/sitemap.ts`. `npm run verify` fails if an indexed page is missing from the sitemap or a non-indexable URL appears in it.

---

## 4. robots.txt design

```
User-agent: *
Allow: /

Disallow: /404.html
Disallow: /cloudflare/
Disallow: /cdn-cgi/
Disallow: /deploy.json

Sitemap: https://games.ceptile.com/sitemap.xml
```

- **One wildcard group, no named groups.** That is the only structure where a `Disallow` rule cannot be dropped by a named bot (RFC 9309 group override), and it allows every search engine, AI crawler and archive by default.
- **Blocked:** `/404.html` (the 404 body), `/cloudflare/` (self-contained Cloudflare edge error assets), `/cdn-cgi/` (Cloudflare internals such as challenge scripts), `/deploy.json` (build metadata for the IndexNow workflow). None is content.
- **Allowed, deliberately:** every page, `/_astro/*`, `/fonts/*`, `/theme.js`, `/brand/*`, `/og/*`, `/<key>.txt`, `llms.txt`, `llms-full.txt`, feeds and sitemaps. Search engines render pages with our CSS and JS; IndexNow engines must be able to fetch the key file.
- **No `Crawl-delay`** (Google ignores it), **no `Disallow: /*?`** (search query parameters are handled by the canonical tag on `/games/`), **no blocking of `noindex` pages** (crawlers must see the `noindex` meta).
- The sitemap is advertised with the single absolute `Sitemap:` line. Comments in the file also point humans at `llms.txt` and `llms-full.txt`.

---

## 5. llms.txt and llms-full.txt

**`/llms.txt`** (`src/pages/llms.txt.ts`, ~5.7 KB, under the 10,000-byte guideline): H1, blockquote summary, `Base URL:` line, a short facts list, then H2 sections `Games`, `Site pages`, `Company and policies`, `Feeds and machine-readable files`, `Ceptile ecosystem`, and `Optional` last. Counts (FAQ totals, games) are computed from the data files, so they stay accurate.

**`/llms-full.txt`** (`src/pages/llms-full.txt.ts`, ~57 KB): every game with facts, about text, features, controls and FAQ; the guide-page summaries; all 187 answered questions grouped by page; both release notes in full; honest summaries of the privacy policy and terms (with links to the full legal text); site facts; the Ceptile ecosystem. It is assembled from the content collections and `src/data/faq`, so editing a page's FAQ or adding a game updates it on the next build.

Both files are served as `text/plain; charset=utf-8`, cached for an hour, linked from every page's `<head>` and from the `Link:` response header.

---

## 6. IndexNow: key, script, workflow

> **Preview domains are noindex.** `public/_headers` sets `X-Robots-Tag: noindex` for `https://ceptile-games.pages.dev/*` and `https://*.ceptile-games.pages.dev/*`, so the Pages mirror and deployment URLs can never be indexed; only `https://games.ceptile.com` is canonical (canonical tags + hreflang also point there).

### 6.1 Key and key file

- Key: `73ac616ba9474820cb8b62ea4016e3a3` in `scripts/indexnow-config.mjs` (32 hex characters — valid 8–128).
- `scripts/build-indexnow.mjs` runs at the start of `npm run build`, writes `public/<key>.txt` with **only** the key (no newline, no HTML) and removes key files left by an older key.
- Key location: `https://games.ceptile.com/73ac616ba9474820cb8b62ea4016e3a3.txt`. The key is public by design: the file must be fetchable by engines. `robots.txt` allows it, `_headers` caches it for an hour.
- To rotate: change `key` and `keyLocation` in `scripts/indexnow-config.mjs`, rebuild, deploy. The old file is removed by the build script.

### 6.2 `scripts/indexnow.mjs`

```
node scripts/indexnow.mjs --all
node scripts/indexnow.mjs --changed=<from>..<to>   # git range from a push
node scripts/indexnow.mjs --urls=/games/,/faq/
```

Options: `--commit=<sha> --wait=<seconds>` (wait for production to report the commit), `--deploy-origin=<url>` (where `/deploy.json` is read; the workflow uses the always-live `https://ceptile-games.pages.dev`), `--origin=<url>` (canonical host for URLs and the key check; defaults to `https://games.ceptile.com`), `--endpoint=<url>`, `--retry-ms=<n>`, `--dry-run`, `--summary=<file>` (appends a markdown summary; the workflow points this at `$GITHUB_STEP_SUMMARY`).

What it does, in order:

1. **Waits for the deploy.** With `--commit` and `--wait`, it polls `https://games.ceptile.com/deploy.json` (served `no-store`) until `commit` matches the pushed SHA (Cloudflare Pages sets `CF_PAGES_COMMIT_SHA` in the build). If production never reports the commit within the window it logs that and exits 0 without submitting — no pings for a deploy that is not live.
2. **Verifies the key file.** Fetches `keyLocation` and compares its trimmed body with the key. A wrong key is a hard error (exit 1). While the custom domain DNS is pending (fetch failed / NXDOMAIN / 404) it logs that the key file is not reachable yet and exits 0, so the workflow stays green and starts submitting automatically once DNS is live.
3. **Works out the URLs.**
   - `--all`: every URL in the live `/sitemap.xml`.
   - `--changed=<range>`: runs `git diff --name-only` across the range and maps changed files (below). A zero SHA (first push) or missing history (force-push, shallow clone) falls back to the full sitemap.
   - `--urls=`: explicit list, filtered to indexable paths on this host.
4. **Submits** one JSON POST to `https://api.indexnow.org/indexnow` (`host`, `key`, `keyLocation`, `urlList`, custom User-Agent). `429` and `5xx`/network errors are retried up to 4 attempts with linear backoff (`--retry-ms`, default 5 s × attempt). `200`/`202`/`204` succeed; `400`/`403`/`422` fail fast with an explanation. `--all` is capped at IndexNow's 10,000-URL limit.

**Changed-file mapping** (`mapChangedFiles`):

| Changed path | URLs submitted |
| --- | --- |
| `src/content/games/<slug>.json` | `/games/<slug>/`, `/games/`, `/` |
| `src/content/updates/*.md` | `/updates/` |
| `src/pages/<name>.astro` | `/<name>/` (deleted pages too, so engines recrawl and drop them) |
| `src/pages/games/index.astro` | `/`, `/games/` |
| `src/pages/updates/index.astro` | `/updates/` |
| `src/components/`, `src/layouts/`, `src/styles/`, `src/scripts/`, `src/lib/`, `src/data/` (except `errors.ts`), `astro.config.mjs`, `package*.json`, `public/theme.js`, `_headers`, `_redirects`, `site.webmanifest`, fonts, brand, `og/`, favicons, `src/pages/games/[slug].astro` | the full sitemap (every page's markup or behaviour changed) |
| anything else (`docs/`, `.github/`, `scripts/`, `README.md`, tests) | nothing — a docs-only push submits nothing |

Paths are always filtered through `isIndexablePath` (no `/styleguide/`, error pages, `/cloudflare/`, assets or feeds) and de-duplicated.

### 6.3 Automatic runs: `.github/workflows/indexnow.yml`

- Triggers on every **push to `main`**, **every 6 hours** (cron `23 */6 * * *`, full sitemap, catches late DNS/deploy changes) and on demand (`workflow_dispatch` submits every URL immediately). Deploy confirmation reads `https://ceptile-games.pages.dev/deploy.json`; submitted URLs are always on `https://games.ceptile.com`.
- Checks out full history (`fetch-depth: 0`), uses Node from `.nvmrc`, and runs `node scripts/indexnow.mjs` with the push's `before..sha`, `--commit <sha> --wait 1500`.
- Concurrency group `indexnow-<ref>` with `cancel-in-progress: false`, so queued pushes each get their own run instead of cancelling one another.
- A docs-only push exits in seconds with "nothing to submit"; a content push waits for Cloudflare Pages, then submits only its changed URLs. Nothing needs to be run by hand.
- Requirement: the Cloudflare Pages project must be connected to this repository (so pushes deploy `dist/` and `deploy.json` carries the commit). First run after the site is deployed will confirm the key file and submit.

Manual runs:

```bash
# everything, straight away (e.g. after the first deploy)
npm run indexnow -- --all

# preview the payload without sending
npm run indexnow -- --all --dry-run
```

### 6.4 What IndexNow does and does not do

- Bing, Yandex, Seznam, Naver, Yep and Amazon receive the submission through the shared endpoint. Google does not participate in IndexNow; Google discovers changes through crawling, the sitemap, Search Console and links.
- A `200` means the engines received the URLs. Crawling and indexing are still their decision.
- Because submissions happen per deploy with only the changed URLs, no manual "request indexing" step is needed for these engines — and repeated identical submissions are avoided.

---

## 7. Discovery links in `<head>` and HTTP headers

`src/layouts/BaseLayout.astro` emits on every page:

```html
<link rel="alternate" type="application/rss+xml" … href="/rss.xml" />
<link rel="alternate" type="application/atom+xml" … href="/atom.xml" />
<link rel="sitemap" type="application/xml" title="Sitemap" href="/sitemap.xml" />
<link rel="alternate" type="text/plain" title="llms.txt" href="/llms.txt" />
<link rel="alternate" type="text/plain" title="llms-full.txt" href="/llms-full.txt" />
<link rel="describedby" type="text/plain" title="llms.txt (site guide for AI agents)" href="/llms.txt" />
```

`public/_headers` adds `Link: </llms.txt>; rel="describedby"; type="text/plain"` to every response, so non-HTML files carry the relation too (the llms.txt v2.1 recommendation).

---

## 8. Verification

`npm run verify` (after `npm run serve:dist`) includes a **crawl and indexing system** block that fails on any of:

- **robots.txt** — 200, `text/plain`, no BOM, under 500 KiB, no `Crawl-delay`, exactly one `User-agent: *` group, `Allow: /`, the four expected `Disallow` rules, no asset/page blocks, exactly one `Sitemap:` line pointing at `https://games.ceptile.com/sitemap.xml`, and an RFC 9309 longest-match simulation showing `/`, `/games/`, `/games/planet/`, `/faq/`, sitemap, feeds, `theme.js`, `/_astro/*`, fonts and `/<key>.txt` allowed while `/404.html`, `/cloudflare/5xx.html`, `/cdn-cgi/...` and `/deploy.json` are blocked.
- **sitemap.xml** — XML declaration, sitemaps.org + image namespaces, no `<priority>`/`<changefreq>`/`<image:title>`/`<image:caption>`, no unescaped `&`, no duplicates; exactly the 52 indexed URLs (missing or extra URLs fail); every `lastmod` is `YYYY-MM-DD`, not in the future, not older than the site; no error, styleguide or cloudflare URLs; every image `image:loc` is on this host, returns 200 `image/*`; every listed URL returns 200 and is not `noindex`.
- **sitemap-index.xml** — valid index referencing only `/sitemap.xml`; `/sitemap-0.xml` is gone.
- **feeds** — `rss.xml` and `atom.xml` exist, Atom is `application/atom+xml` with self link and complete entries, and both carry the same number of items.
- **llms.txt** — H1 first, blockquote, `Base URL:`, all required H2 sections with `Optional` last, under 10,000 bytes, mentions the sitemap/feeds/robots/security/game page, and every internal link resolves.
- **llms-full.txt** — declares its grammar, > 30 KB, carries the required sections and at least 170 questions, and all internal URLs resolve.
- **deploy.json** — valid JSON with site/commit/builtAt, `no-store`, `X-Robots-Tag: noindex`.
- **IndexNow** — key format, `keyLocation` and origin match the config, and `/<key>.txt` returns exactly the key.
- **head + header discovery** — the `<link>` relations above are present and the `Link` header carries `describedby`.

Useful manual checks after a deploy:

```bash
curl -sI https://games.ceptile.com/sitemap.xml | grep -i content-type
curl -s  https://games.ceptile.com/robots.txt
curl -s  https://games.ceptile.com/73ac616ba9474820cb8b62ea4016e3a3.txt
curl -s  https://games.ceptile.com/deploy.json
curl -sI https://games.ceptile.com/ | grep -i '^link:'
curl -s  https://games.ceptile.com/llms.txt | head -n 12
```

And in each search platform:

- **Google Search Console** — add `games.ceptile.com` as a Domain property (DNS TXT), submit `https://games.ceptile.com/sitemap.xml` under Sitemaps, check Settings → Crawl stats and the robots.txt report.
- **Bing Webmaster Tools** — import from Google Search Console (or verify), submit the same sitemap; IndexNow submissions appear under IndexNow / URL Submission.
- **Yandex Webmaster** — add the site, confirm, submit the sitemap; IndexNow arrives through the shared endpoint.
- **Seznam, Naver, Yep, Amazon** — receive IndexNow submissions; no separate account needed.

`scripts/indexnow.mjs` can be tested end to end against any local server (it was verified against `serve-dist` with a mock endpoint): 429 retries, 403/422 fail-fast, dry-run payload, changed-file mapping, zero-SHA fallback and key verification.

---

## 9. Honest expectations

Nothing in a sitemap, robots.txt, llms.txt or IndexNow makes a site rank first. They make sure search engines and AI agents can **find, crawl and understand** every page quickly and without errors; ranking itself comes from content quality, intent match, authority and links. This setup removes every technical obstacle; the next levers are content (more games, updated guides), internal linking and real external links — see `docs/SEO.md` §7–8.

## 10. Sources

- Google Search Central: [Build and submit a sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap) · [Image sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/image-sitemaps) · [Sitemap index files](https://developers.google.com/search/docs/crawling-indexing/sitemaps/large-sitemaps)
- [sitemaps.org protocol](https://www.sitemaps.org/protocol.html)
- [RFC 9309 — Robots Exclusion Protocol](https://www.rfc-editor.org/rfc/rfc9309)
- [IndexNow documentation](https://www.indexnow.org/documentation) · [Yandex IndexNow API reference](https://yandex.com/support/webmaster/en/indexnow/reference)
- [llms.txt v2.1](https://llmstxt.org/) · [llmstxt.org/core.md](https://llmstxt.org/core.md)
- 2026 crawler-token and response-code references used for the token lists and status-code handling (crawlclick, ai-crawlers, autoindexnow, IndexNow for Python).
