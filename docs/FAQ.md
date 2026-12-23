# Ceptile Games — FAQ system research and inventory

Research date: **22 December 2026**.

## 1. What search engines do with FAQs in 2026

- **August 2023** — Google limited FAQ rich results (from `FAQPage` structured data) to well-known, authoritative government and health websites.
- **7 May 2026** — Google stopped showing FAQ rich results for all sites and retired the FAQ search appearance, the Search Console FAQ report and FAQ support in the Rich Results Test. Google says unused structured data causes no problems, so leaving `FAQPage` markup in place is harmless.
- **`FAQPage` JSON-LD remains a valid Schema.org type.** Other search engines, AI answer engines and crawlers can still read it, and it makes the question/answer pairs explicit in the page's structured data.
- **What actually drives People Also Ask (PAA) and AI answers is the visible question-and-answer content** — clear question phrasing that matches how people search, a direct answer in the first sentence, specifics, and the page being indexed and relevant to the query. Google's structured data policy requires that everything marked up is **visible on the page**.
- Google's quality rules for FAQ-style content: one clear answer per question, no promotional or advertising content inside answers, complete question and answer text, and accurate, up-to-date information.

So the system here does both: a complete, visible FAQ on every relevant page, **and** a matching `FAQPage` JSON-LD block generated from the same source of truth.

## 2. What competitors do (inspected live)

| Site | FAQ presence | Structure | Schema |
| --- | --- | --- | --- |
| Poki | Dedicated FAQ (`/en/c/faq`) with **27 questions** | Four groups: Playing Games, Safety & Privacy, Accounts, About & ads | `FAQPage` + `Question` + `Answer` |
| CrazyGames | No public FAQ page; a 6-question "Information for parents" page | Safety-focused Q&A | Organization only |
| CoolMath Games | `/faq` has no visible question list | — | — |
| Y8 | No FAQ page found | — | — |

Poki's questions were the most useful template. Rephrased into patterns, the recurring intents across Poki and third-party "people also ask" content were:

- **Safety:** Are online games safe? Can I get a virus? Is it safe for kids? Is there chat? What data is collected? Do you sell data?
- **Cost:** Are the games free? Why are they free? Is there an ad-free version? Can I block ads?
- **Access:** Do I need to download anything? Can I play on a phone, tablet or Chromebook? Can I play at school or work? Which browsers work?
- **Progress:** Where is my progress saved? How do I reset it? Why did it disappear? Can I move a save between devices?
- **Troubleshooting:** Why is the site not loading? Why is it laggy? There is no sound. Controls feel stuck.
- **Accounts:** Do I need an account? Is an account safe? Can I delete it? (Our answer is always "there are no accounts".)
- **About the product:** What is this site? Who makes it? How is it different? Does it have an app? Can I play offline?

## 3. The system we built

**Single source of truth:** `src/data/faq/`
- `types.ts` — `FaqItem`, `FaqGroup`
- `home.ts` — `homeFaqs` (16)
- `hub-part1.ts`, `hub-part2.ts` — the 9-category `/faq/` hub (58)
- `landing.ts` — `freeOnlineGamesFaqs`, `browserGamesFaqs`, `noDownloadGamesFaqs`, `gamesForKidsFaqs` (8 each)
- `pages.ts` — `catalogFaqs`, `aboutFaqs`, `contactFaqs`, `updatesFaqs`
- `index.ts` — re-exports and `faqHubAll` (flat list for JSON-LD)

Planet's 18 gameplay questions live in `src/content/games/planet.json` under `faq`.

**Rendering:** `src/components/Faq.astro` renders native `<details>/<summary>` accordions (with `name` grouping so one answer opens at a time per group). The visible list and the `FAQPage` JSON-LD are built from the same array, so they can never drift.

**JSON-LD:** `faqSchema(items)` in `src/lib/schema.ts` emits

```json
{
  "@type": "FAQPage",
  "mainEntity": [
    { "@type": "Question", "name": "…", "acceptedAnswer": { "@type": "Answer", "text": "…" } }
  ]
}
```

inside the page's `@graph` with `@context: "https://schema.org"`. One `FAQPage` node per page, listing every visible question on that page.

## 4. Inventory — **187 questions across 13 pages**

| Page | Questions | Topics |
| --- | --- | --- |
| `/` (home) | 20 | what Ceptile Games is, best games now, free, account, downloads, devices, kids, safety, why free, Chromebook, saves, offline, releases, tracking, who Ceptile is, contact |
| `/faq/` (hub) | **66** in 10 groups | About Ceptile Games (7) · Free games, pricing and ads (7) · Getting started (6) · Controls and gameplay (7) · Saving progress (5) · Kids, safety and privacy (8) · Technical help (6) · Planet (8) · Updates and new games (4) · Finding and choosing games (8) |
| `/games/planet/` | 18 | price, download, phones, saves, levels, privacy, goal, currencies, hull recovery, keyboard controls, touch controls, offline, biomes, daily challenge, kids, languages, ads, requirements |
| `/free-online-games/` | 11 | free, no download, phone, kids, best game now, why ad-supported, school Chromebooks, safe + saves, free games online, quick-break picks, PC |
| `/best-free-online-games/` | 8 | best games now, what makes one best, laptop/Chromebook, free vs paid, kids, browser vs download, safety, how often updated |
| `/browser-games/` | 11 | what browser games are, supported browsers, free, Chromebook, phone, technology, vs downloads, offline, best browser games, web browser games free, PC |
| `/no-download-games/` | 11 | what they are, PC without install, safety, start speed, optional install, storage, fake "download" warnings, offline, free online games no downloads, no download/no install on PC, instant play games |
| `/online-games-for-pc/` | 8 | what they are, no download, browsers, hardware, free, no login/install, keyboard controls, MacBook/Chromebook |
| `/games-for-kids/` | 11 | suitable for kids, no account, ads, Chromebooks, session length, parent ad advice, no chat, offline for trips, no-download kids games, free to play, laptops |
| `/games/` | 8 | finding games, search/sort, shareable filter links, free, new games, PC/phone/Chromebook, best game in the catalog, Flash/plug-in |
| `/about/` | 6 | what/ who / how built / how funded / submissions / following releases |
| `/contact/` | 5 | reply time, bug reports, privacy requests, security reports, other Ceptile products |
| `/updates/` | 4 | cadence, RSS, new game announcements, per-game notes |

Every question on every page links to the `/faq/` hub (the hub links to the catalog, guides and Planet).

## 5. Writing rules used for every answer

1. **Phrase the question the way people type it** — "Is Planet really free?", "How do I restore my hull when it runs low?", "Can I play on a Chromebook?".
2. **Direct answer in the first sentence**, then the specifics a reader needs next (controls, numbers, device names, where to click).
3. **Concrete and verifiable** — real controls (W, Space, Shift, V, G, M, R, P), real counts (8 biomes, 13 languages, 4 currencies), real addresses (`planet.ceptile.com`, `support@ceptile.com`).
4. **No promotional filler and no exaggerated claims** inside answers. Where a question deserves a nudge to play, it is factual ("you can start in one click").
5. **Unique questions per page** — the verifier rejects duplicates within a page.
6. **Visible = marked up** — the JSON-LD answer is the exact visible text.

## 6. Automated checks (`npm run verify`)

On each of the 11 FAQ pages the suite fails the run if:

- there is not exactly one `FAQPage` node;
- the JSON-LD question count differs from the number of visible `<details>` items;
- any visible question is missing from the JSON-LD, or any JSON-LD question is not visible;
- a marked-up answer differs from the visible answer (whitespace-normalised);
- a question is shorter than 8 characters, an answer shorter than 40 characters, or a question repeats on the page;
- the page does not meet its minimum question count (home 12, hub 50, Planet 15, landing pages 8, catalog 5, about 6, contact 5, updates 4);
- the page has no link to `/faq/`;
- the site-wide total falls below 120 questions.

## 7. Adding or editing a question

1. Edit the right file in `src/data/faq/` (or `faq` in `src/content/games/<slug>.json` for a game).
2. Keep the phrasing natural and the answer direct; keep the JSON-LD in sync automatically.
3. For a new page, pass the list to `<Faq items={…} idPrefix="…" />` and add `faqSchema(… )` to that page's `jsonLd` array.
4. Run `npm run check && npm run build`, then `npm run serve:dist` and `npm run verify`.
5. Update the counts in this file. `llms.txt` and `llms-full.txt` are generated from the data, so their counts and answers update themselves.

## 8. Honest expectations

FAQ content improves **relevance and answer coverage** for question-style searches and gives search and AI systems clean, extractable answers. It cannot guarantee a PAA slot or a #1 ranking on its own — PAA selection depends on ranking for the topic, freshness, page quality and the competition (Poki, CrazyGames and thousands of guide sites). Combined with the on-page work in `docs/SEO.md`, a fast site and clean structured data, this gives every question the best chance to be eligible.
