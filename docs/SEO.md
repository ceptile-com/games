# Ceptile Games — SEO research, keyword map and on-page record

Research date: **22 December 2026**. Sources: Similarweb public pages (Nov 2026), kwstrends keyword reports (Dec 2026), Semrush competitor page, direct inspection of poki.com, crazygames.com, coolmathgames.com, y8.com, itch.io and their game pages, and Google Search Central documentation (Search Essentials, helpful content, structured data policies, SEO Starter Guide).

---

## 1. Market and competitor data

| Site | Visits / month (Nov 2026) | Global rank | Pages / visit | Avg. visit | Authority | Search share |
| --- | --- | --- | --- | --- | --- | --- |
| poki.com | ~203.5M | #147 | 6.13 | 08:06 | DR 91 (41.7K ref. domains) | ~45% |
| crazygames.com | ~114.8M | #375 | 3.94 | 07:08 | DR 83 (1.6K+ ref. domains) | ~42% |
| coolmathgames.com | ~19.5M | #2,425 | 3.4 | — | AS 74 | — |
| playhop.com | ~19.6M | #2,405 | 7.2 | — | AS 70 | — |

- **Poki** rank #1–2 for "poki games" (2.24M), #2 for "games" (6.12M), #1 for "poki game" (450K), #2 for "free games" (1.83M), #2 for "game" (1.22M).
- **CrazyGames** gets ~42% of its traffic from search, 49% direct. Domain age 23 years.
- Poki's tech stack is also Astro + Cloudflare — a static architecture can compete at that scale.
- Seasonality: demand peaks in December (school holidays) and dips in July; weekday lunchtime and evening peaks.

## 2. Keyword volumes (estimated, Google)

| Keyword | Volume (monthly) | Difficulty | Intent | Notes |
| --- | --- | --- | --- | --- |
| online games | ~4.1M global / 820K US | 100 | mixed | peak Dec 2025 ~990K US |
| free online games | ~410K US | 100 | transactional | the real head term to fight for |
| free games | ~673K–1.83M | — | transactional | |
| games | ~6.12M | — | navigational | dominated by brand portals |
| browser games | ~160K global / 40K US | 87 | informational | growing +47% YoY |
| free browser games | ~22K | — | informational | |
| car games / monster truck games | ~2.9M combined | high | transactional | game-level terms |
| kids games | ~165K | — | informational | |
| io games | ~976K global / 201K US | high | navigational | not a genre we make |
| free online games no downloads | long tail (10K–40K est.) | mid | transactional | low competition relative to head terms |
| free games for kids / online games for kids | long tail | mid | informational | |
| no download games / instant play games | long tail | low–mid | transactional | |
| 3D browser games / WebGL games / HTML5 games | long tail | low–mid | informational | matches Planet's tech |

The full supporting list from the brief (online games free, best free online games, play free online games, fun online games, online games to play, online games for kids, best online games, online games for pc, free online games for kids no download, web browser games, fun browser games, online browser games, good browser games, no download games) is mapped below. Additional terms discovered in research: "free pc games no download", "games for Chromebook", "3D browser game", "WebGL games", "HTML5 games", "monster truck games", "off-road games", "car games", "games for kids free", "games that work on school laptops" (handled without promising "unblocked" filter bypasses — see §6).

## 3. What the leaders do on-page (inspected live)

| Element | Poki | CrazyGames | Ceptile Games (now) |
| --- | --- | --- | --- |
| Title | "Free Online Games at Poki - Play Now!" (37 ch) | "Free Online Games, No Download \| Play Now!" | "Free Online Games & Browser Games to Play \| Ceptile Games" (57 ch) |
| Meta description | ~168 ch, keyword + benefit | 4,500+ games, no download, instant | 143 ch, keyword + game + no download |
| H1 | "Free online games on Poki" | "Free Online Games at CrazyGames" | "Games that open in a tab." (brand type) + H2s keyword-led |
| Home H2s | Top free games, exclusive, "What is Poki?" | "About CrazyGames", "Explore by Genre", "Play our Best Games" | Games, "Free online games, in plain words" + 10 keyword H3s, FAQ |
| Schema | WebSite + SearchAction + Organization + ItemList + MobileApplication + WebPage | WebSite + SearchAction + Organization + Offer + EntryPoint | Organization, WebSite + SearchAction, WebPage / CollectionPage, BreadcrumbList, ItemList, VideoGame, FAQPage |
| OG image | 1200x630 PNG | 1200x630 PNG | 1200x630 JPEG + `og:image:type/alt/width/height` |
| Breadcrumbs | yes | yes | yes on every page except home (root) |
| URL pattern | `/en/g/<game>`, `/en/<genre>` | `/game/<game>`, `/c/<genre>` | `/games/<slug>/`, `/free-online-games/` style hubs |

## 4. Google's stated requirements (what we optimised against)

From Google Search Central (2026):

- **Search Essentials** — crawlable links, helpful people-first content, words people actually search for in titles, headings, alt text and link text.
- **Helpful content / E-E-A-T** — original, complete, trustworthy content; no word-count quota for its own sake; clear who publishes the site (About page, Organization schema).
- **Structured data policies** — JSON-LD, only mark up content visible on the page, keep it accurate (VideoGame, FAQPage, BreadcrumbList, ItemList, Organization, WebSite+SearchAction).
- **No magic tricks** — "There are no secrets here that'll automatically rank your site first in Google." Ranking changes take weeks to months to show.

## 5. Keyword map (page → primary keyword → supporting)

| Page | Primary | Supporting keywords (in title, H1/lead, body) |
| --- | --- | --- |
| `/` | free online games | online games, free games, browser games, free games to play, play free online games, best free online games, fun online games, online games for pc, online games for kids, free online games no downloads, online browser games, good browser games, no download games |
| `/free-online-games/` | free online games | online games free, play free online games, best free online games, fun online games, online games to play, free games to play |
| `/browser-games/` | browser games | best browser games, web browser games, fun browser games, free browser games, online browser games, good browser games, 3D browser games, WebGL games |
| `/no-download-games/` | free online games with no downloads | no download games, online games for pc, free pc games no download, instant play games |
| `/games-for-kids/` | free games for kids | online games for kids, free online games for kids, free online games for kids no download, kids games, games for Chromebook |
| `/games/` | online games list | free online games, browser games, all games |
| `/games/planet/` | Planet free online 3D driving game | free online driving game, monster truck game, off-road game, 3D browser game, no download |

## 6. What was implemented in this repository

**Titles and meta descriptions** (every page has a unique 25–65-character title and 110–160-character description; verified automatically).

**Open Graph and Twitter** — `og:type`, `og:site_name`, `og:locale`, `og:title`, `og:description`, `og:url`, `og:image` (1200x630), `og:image:type`, `og:image:width`, `og:image:height`, `og:image:alt`, `twitter:card=summary_large_image`, `twitter:title`, `twitter:description`, `twitter:image`, `twitter:image:alt`, matching `<title>`/`description`, plus `hreflang="en"` and `hreflang="x-default"`.

**Home page long-form content** — a guide section ("Free online games, in plain words") with a table of contents and **1,155 words** across 12 keyword-led H3 sections, bringing `<main>` to ~2,700 words on the home page. It links internally to every guide page, the catalog, the game page, Privacy, Updates and RSS.

**Six substantive guide pages** (930–1,610 words of unique copy each, an FAQ with FAQPage schema, ItemList, CollectionPage, breadcrumbs, a titled 1200×630 Open Graph image, and internal links to each other and to the catalog):
- `/free-online-games/` (1,426 words)
- `/best-free-online-games/` (1,610 words)
- `/browser-games/` (1,314 words)
- `/no-download-games/` (1,339 words)
- `/online-games-for-pc/` (1,387 words)
- `/games-for-kids/` (1,379 words)

**Structured data** — `Organization` (with parent organization, contact email, ecosystem `sameAs`), `WebSite` with `SearchAction`, `WebPage`/`CollectionPage`, `BreadcrumbList`, `ItemList` (per page), `VideoGame` on the game page (now with `featureList`, `keywords`, `screenshot`, `offers`, 13 `inLanguage` codes, `datePublished`/`dateModified`), `FAQPage` on home, game page and every landing page.

**Internal linking** — footer "Browse" row on every page (7 keyword links), breadcrumbs, related-links grid on every guide page (6 links each), contextual links inside the home guide and catalog guide, header Play button, 404 links.

**Sitemap, feeds, robots and IndexNow** — `sitemap.xml` (built from `src/lib/sitemap.ts`) lists the 52 indexed URLs (16 English pages + 36 translated pages) with their real `lastmod` dates and the game images, with no `priority`/`changefreq` (Google and Bing ignore both); error pages and `/styleguide/` are excluded, and `sitemap-index.xml` points at it. `robots.txt` is one RFC 9309 wildcard group welcoming every crawler and pointing at the sitemap. `llms.txt` and `llms-full.txt` give AI agents a concise index and the full text. `rss.xml` and `atom.xml` carry the release notes. IndexNow submits changed URLs automatically after each deploy. See `docs/INDEXING.md`.

**Technical** — static HTML from Cloudflare's edge, `<1s` LCP locally, AVIF/WebP images with dimensions, self-hosted fonts, responsive layout, semantic HTML with one `<h1>` per page and no skipped heading levels, descriptive alt text, `lang="en"`, canonicals, `noindex` only on 404 and styleguide.

**Automated SEO checks** (`npm run verify`) — every run fails if a title is outside 25–65 chars, a description is outside 110–160 chars, a primary keyword is missing from title/description/H1/intro, home guide falls outside 800–1200 words, OG/Twitter tags are incomplete or `og:url` differs from canonical, hreflang is missing, or any required schema type is absent.

## 6b. Parent and sister-product backlinks (do-follow, natural)

Ceptile Games is a product of Ceptile (https://ceptile.com), an AI search engine with real-time web search, verifiable live citations and conversational research. The site links to it and to the four sister products without `nofollow`, `sponsored` or `ugc` — only `rel="noopener"` on new-tab links.

| Placement | Where | Anchor / destination |
| --- | --- | --- |
| Navbar | Every page — desktop (≥1024px) and inside the mobile menu | Button "Go to Ceptile" → https://ceptile.com/ |
| Hero | Every page — home masthead, every `PageHeader`, Planet hero, 404 | Button "Go to Ceptile" → https://ceptile.com/ |
| Footer | Every page — brand column button + copyright "a division of Ceptile" | Button "Go to Ceptile", text link "Ceptile" → https://ceptile.com/ |
| Main-content editorial section ("Part of Ceptile") | Home, About, Contact, Updates, Planet page, all six guide pages | "Go to Ceptile" button + `EcosystemList` with https://ceptile.com/, https://chat.ceptile.com/, https://aidetector.ceptile.com/, https://webpage.ceptile.com/, https://decodeword.ceptile.com/ |
| In-copy contextual links | Home guide intro, home ecosystem paragraph, each landing-page intro paragraph | Brand anchor "Ceptile" → https://ceptile.com/ (varies by page, never exact-match stuffed) |
| `Organization` schema | Every page (JSON-LD) | `parentOrganization` → Ceptile, `sameAs` → the five Ceptile product URLs |

Copy for each sister product was written from the product's own site (titles, meta descriptions, H1s, live on 22 Dec 2026):

- **Ceptile AI Search** — ceptile.com — AI search engine with real-time web search, verifiable live citations, conversational research.
- **Ceptile Chat** — chat.ceptile.com — free, private online messaging with @username accounts, automatic end-to-end encryption, group chats and disappearing messages.
- **Ceptile AI Detector** — aidetector.ceptile.com — free, private AI checker for text, images, video and audio, no login.
- **Ceptile WebPage Builder** — webpage.ceptile.com — free drag-and-drop webpage maker with no signup and instant HTML or PDF export.
- **DecodeWord** — decodeword.ceptile.com — text-to-secret-code tool with password chains, stealth prose, timers and QR codes.

`npm run verify` enforces this: every page must carry a do-follow ceptile.com link in the header, the hero, the footer and `<main>`; the nine content pages must link all five products in `<main>`; and no external link anywhere may be `nofollow`/`sponsored` or open a new tab without `noopener`.

## 7. Honest ranking reality

Ranking **#1 for "online games" or "free games" is not something on-page work alone can guarantee.** Google's own documentation says so, and the competition is decisive:

- Poki has ~203M visits/month, 203+ million visits, 41,700 referring domains and domain rating 91. CrazyGames has 23 years of age and a DR of 83.
- Both have **thousands of indexable pages** (one per game, plus genres, languages and guides). This site currently has **one game** and 52 indexed URLs (16 English + 36 translated pages in 12 languages).
- Head terms like "online games" have a keyword difficulty of 100/100.

On-page SEO makes every page *eligible* and maximises the chance for long-tail and branded/mid-tail queries now. The realistic path to the head terms is:

1. **Ship more games** — each game adds an indexable page, internal links and keyword surface (aim for 10–20 games within a year). Add genre hubs (`/genres/driving-games/`, etc.) once a genre has 3+ titles.
2. **Earn links** — link to `games.ceptile.com` from `ceptile.com`, `planet.ceptile.com` and every future game; submit to game directories, product listings, press; publish the `/press/` kit and the brand assets.
3. **Get indexed and measure** — Search Console + Bing Webmaster Tools, submit the sitemap, add IndexNow, watch queries, CTR and Core Web Vitals in the field; refresh titles and copy based on what actually ranks.
4. **Keep the site fast, fresh and safe** — weekly release notes when games update, no doorway/thin pages, no keyword stuffing (Google's spam policies), no "unblocked games" filter-bypass promises (we answer the real intent — quick play on school laptops — and tell users to follow their school's rules).
5. **Translate when there is something to translate** — Planet already ships in 13 languages; localised hub pages (`/es/`, `/hi/`, `/ja/`…) with `hreflang` are the biggest future traffic multiplier.

Tactics deliberately **not** used: hidden text, keyword-stuffed meta keywords, doorway pages, fake reviews/ratings markup, PBN links, or claiming "unblocked" access.

## 8. Post-launch checklist

- [ ] Verify `games.ceptile.com` in Google Search Console (Domain property) and Bing Webmaster Tools; submit `sitemap.xml`
- [ ] Request indexing for the 12 URLs; check Rich Results Test on `/`, `/games/planet/` and each landing page
- [ ] Add links from `ceptile.com` and `planet.ceptile.com`
- [x] IndexNow key and automatic submission on deploy (`docs/INDEXING.md`)
- [ ] Track rankings for the keyword map weekly (Search Console + a rank tracker); rewrite pages that underperform
- [ ] When a second game launches: add JSON + cover, update `/free-online-games/` copy, add genre hub if 3+ games share a genre

---

## 9. Round 2 — competitor and keyword research (23 December 2026)

### 9.1 What the leaders put on the page

Captured live from each home page (title, meta description, H1, H2 order, JSON-LD `@type`s):

| Site | Title | H1 | First H2s | Schema |
| --- | --- | --- | --- | --- |
| Poki | Free Online Games at Poki - Play Now! | Free online games on Poki | Top free games · Poki exclusive games · Ready to play? · What is Poki? | Organization · WebSite + SearchAction · WebPage · ItemList · MobileApplication · Person · ContactPoint |
| CrazyGames | Free Online Games, No Download \| Play Now! | Free Online Games at CrazyGames | About CrazyGames · Play our Best Games · Explore by Genre · Suggest a Game | Organization · WebSite + SearchAction · WebPage · MobileApplication · Offer/EntryPoint · Person |
| Coolmath Games | Cool Math Games - Free Online Games for Learning and Fun | CoolMathGames - Free Online Math Games | New This Week · Featured · Top 10 · Christmas Games | Organization · ContactPoint only |
| Armor Games | Play Free Games Online at Armor Games | (none) | Game News · New Games · Popular Games · All Games · Action Games… | none found |
| Silvergames | The Best Free Online Games on Silvergames.com | Play 6,000+ Free Online Games at Silvergames | New Games · Trending Games · Featured Games · Popular Games · **Game Guides** · Action Games | Organization · WebSite · ImageObject |
| Kizi | Play Free Online Games on Kizi.com - Life is Fun! \| Kizi | Play the Best Online Games on Kizi.com | Discover fun games to play online · Free online games for Mobile, Desktop and… | Organization · WebSite + SearchAction · PostalAddress |
| 1001Games | 1001Games - Play 3500 free online games! | Free online games on 1001Games.com | Popular games · New games · Highlighted games · Mahjong games · Car games | WebSite + SearchAction |
| Friv | Friv® \| FRIV.COM : The Best Free Games | Play unblocked games at Friv! … | (error block) | Organization |
| Miniclip | Miniclip | Play our most popular games now! | We are Miniclip · What's New | WebSite |
| Y8 | (client-rendered) | (none in HTML) | Top Picks for You · Browse Categories | none in HTML |

Takeaways used on this site:

1. The head-term pattern is **“Free Online Games …” in the title and an “Online games …” statement in the H1** — both phrases now appear in the home title (62 chars), description, H1 and 1,155-word guide.
2. Every strong competitor has **“best …” and “free online games no download” modifiers** in titles, H1s or H2s (Silvergames, Kizi, 1001Games, CrazyGames). The new `/best-free-online-games/` and `/no-download-games/` copy target those modifiers explicitly.
3. Silvergames and 1001Games rank with **guide sections beside the catalog** (“Game Guides”, genre H2s). The catalog now carries a 5-section “online games list, explained” guide under the grid, and each guide page ends with a related-links grid.
4. Structured data leaders use **WebSite + SearchAction, Organization, ItemList, CollectionPage** — already on every page here, plus `VideoGame` and `FAQPage`, which most of these lack.
5. Weak spots in competitors that this site exploits: Armor Games, Y8 and Miniclip have no H1 or no schema in the served HTML; Friv still claims “unblocked games” (we answer the real intent — instant play on a school laptop — without promising filter bypasses).

### 9.2 Google autocomplete long tails (collected 23 Dec 2026)

Seeds and the suggestions that shaped new copy:

| Seed | Suggestions used in copy |
| --- | --- |
| online games | online games free · online games for pc · online games to play · online games for kids |
| free games | free games online · free games to play · free games for pc · free games to play online · free games for laptop |
| free online games | free online games for pc · free online games to play · free online games for kids no download · free online games for kids |
| browser games | browser games pc · browser games free · browser games online |
| online games for | online games for pc free · online games for kids free |
| free games for | free games for pc without download · free games for laptop · free games for macbook |
| free online games no | free online games no downloads · free online games no install · free online games no login |
| online games no | online games no download · online games no login · online games no install |

Deliberately **not** targeted: “unblocked / not blocked” (filter-bypass promises), “for girls / for boys” (no matching content), multiplayer/couples/2-player and “free fire / GTA / Granny” game titles (not in the catalog). Target them only when a matching game exists.

### 9.3 Keyword map after round 2

| Page | Words | Primary target | Supporting targets |
| --- | --- | --- | --- |
| `/` | ~2,700 | **online games · free games** | free online games, browser games, online games free, free games to play, play free online games, fun online games, online games to play, best free online games, best online games, online games for kids, free online games no downloads, online games for pc, no download games, online games no login |
| `/free-online-games/` | ~1,430 | free online games | online games free, play free online games, free games online, free games to play, free games for pc, best free online games, fun online games |
| `/best-free-online-games/` | ~1,610 | best free online games | best online games, best browser games, best free games to play, free browser games vs downloads, best browser games for a laptop |
| `/browser-games/` | ~1,310 | browser games | best browser games, web browser games, fun browser games, free browser games, online browser games, good browser games, browser games for PC |
| `/no-download-games/` | ~1,340 | free online games with no downloads | no download games, free online games no downloads, online games with no download, online games with no install, instant play games, free games without downloading |
| `/online-games-for-pc/` | ~1,390 | online games for pc | free games for pc, free online games for pc, free pc games no download, free games for laptop, free games for macbook, browser games PC, games for Chromebook, online games with no login |
| `/games-for-kids/` | ~1,380 | free games for kids | online games for kids, free online games for kids, free online games for kids no download, online games for kids free |
| `/games/` | ~930 | online games list | online games list, free online games, browser games, online games free, best free online games |
| `/games/planet/` | ~1,820 | Planet free online 3D off-road driving game | 3D browser game, monster truck game, off-road game, no download |
| `/faq/` | ~3,200 | free online games questions | 66 answers in 10 groups incl. “Finding and choosing games” |

**Automated coverage:** `npm run verify` fails if any of 33 target phrases (the 25 requested keywords plus 8 autocomplete long tails) is missing from its mapped pages — matched with regexes that allow natural grammar (“online games free of charge”, “free online games, no downloads needed”, “online games with no login”). It also checks title/description/H1/intro keywords on all 11 content pages, word-count minimums, the home guide 800–1,200 word window, schema types and OG/Twitter completeness.

### 9.4 What changed in round 2

- **Home:** title “Online Games — Play Free Games in Your Browser | Ceptile Games” (62 ch), a new 156-character description, H1 “Free online games that open in a tab.”, keyword-rich hero paragraph, and the guide rewritten to **1,155 words / 12 H3 sections** (was 869). +4 FAQs (20).
- **New guide pages:** `/best-free-online-games/` (1,610 words) and `/online-games-for-pc/` (1,387 words), each with 8 FAQs, CollectionPage + ItemList + FAQPage + BreadcrumbList schema, a titled OG card and six related links.
- **Existing guides:** +3 FAQs each and keyword phrases added to the answers; related-links grids now point at the new pages; each has its own titled OG image. `/games-for-kids/` 11 FAQs, `/browser-games/` 11, `/no-download-games/` 11, `/free-online-games/` 11.
- **Catalog `/games/`:** 391 → **931 words** with a 5-section guide, richer intro, +3 FAQs (8), its own OG card.
- **FAQ hub:** new 10th group “Finding and choosing games” (8 Qs) → 66 on the page, **187 site-wide**.
- **Open Graph:** per-page 1200×630 titled cards (sharp-generated, screenshot + headline) for all six guides, the catalog and the FAQ; `og:image:alt` describes each card.
- **Discovery:** footer “Browse” row expanded to 7 keyword links; sitemap now 16 URLs; llms.txt lists the new pages; llms-full.txt carries 187 questions.
- **Verification:** 33-keyword coverage block, new page targets, FAQ minimums raised (hub 60, catalog 8), suite/backlink checks extended to the new pages.
