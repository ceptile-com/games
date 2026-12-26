# Error handling — Ceptile Games

How every failure is shown to a visitor, which layer serves it, and what to configure in Cloudflare so the branded pages actually appear in production.

**Quick map**

| What fails | Who answers | What the visitor sees |
| --- | --- | --- |
| A script or promise throws in the browser | `src/scripts/site.ts` | The page keeps working; one notice with **Reload** and **Dismiss** |
| The device goes offline | `src/scripts/site.ts` | One notice that clears itself when the connection returns |
| An address does not exist | Cloudflare Pages, `dist/404.html` | `404.html` with a real **404** status, search, diagnostics and recovery links |
| The site is up but a request is refused (400, 401, 403, 405, 408, 410, 413, 414, 429, 451) | Any proxy the operator configures | Branded page at `/<code>/` (for example `/429/`) |
| A server behind the site fails (500, 501, 502, 503, 504, 505) | Cloudflare Custom Error Rule or another proxy | Branded page at `/<code>/`, or `/cloudflare/rule-error` as an edge asset |
| Cloudflare's own edge fails (520–526, 530, 1000-class, WAF block, rate limit, challenge) | Cloudflare Custom Errors | Self-contained assets in `public/cloudflare/`, or the matching `/<code>/` page |

Everything is static. There is no server, no database, no error-reporting service and no telemetry: a failure never sends data anywhere, and the site still holds the privacy promise in `/privacy/`.

---

## 1. What ships

| Piece | Where | Notes |
| --- | --- | --- |
| Error copy and rules | `src/data/errors.ts` | One entry per code: heading, lead, note, actions, tone. Single source of truth |
| Error page template | `src/components/ErrorPage.astro` | Used by every error page, including 404 |
| 404 | `src/pages/404.astro` → `dist/404.html` | Pages serves this file with HTTP 404 for any missing address |
| Every other code | `src/pages/[code].astro` → `dist/400/`, `dist/408/`, … | 26 routes: the 4xx and 5xx codes below, Cloudflare's 520–530, plus `/4xx/` and `/5xx/`. With `404.html` the site ships 27 error pages |
| Edge assets | `public/cloudflare/*.html` (built by `scripts/build-edge-errors.mjs`) | Self-contained HTML with inline CSS and inline SVG, for Cloudflare Custom Errors |
| Client fault surface | `src/scripts/site.ts` (`initErrorSurface`, `initErrorPage`) | Uncaught faults, offline state, error-page tools |
| Styles | `src/styles/components.css` (`.error-*`, `.code-chip`, `.toast*`) | Theme-token based, works in dark and light |
| Headers | `public/_headers` | `Cache-Control: no-store` and `X-Robots-Tag: noindex, follow` on `/4*`, `/5*`, `/404.html`; relaxed CSP for `/cloudflare/*` (inline `<style>` only) |
| Robots | `public/robots.txt` | `Disallow: /404.html`, `/cloudflare/`, `/cdn-cgi/` and `/deploy.json` in one wildcard group (see `docs/INDEXING.md`) |
| Sitemap | `src/lib/sitemap.ts` | Only indexable pages are listed in `/sitemap.xml`; error pages, `404.html` and `/styleguide/` are never included |
| Tests | `scripts/verify.mjs` → "error pages, status codes and faults" block | Checks every page, header, status code, tool, asset and client notice |

Run `npm run edge-errors` after editing the gamepad logo or the edge templates; it rewrites `public/cloudflare/*.html`.

---

## 2. Page catalogue

Every page below is `noindex, follow`, has one `<h1>`, one primary action and one secondary action, and is complete without JavaScript.

### Client errors (4xx)

| Code | Route | When it is shown | Primary action |
| --- | --- | --- | --- |
| 400 Bad Request | `/400/` | The request was malformed | Home |
| 401 Unauthorized | `/401/` | A sign-in was demanded; this site has no accounts | Home |
| 403 Forbidden | `/403/` | A firewall, network filter or IP/country rule blocked the connection | Home |
| 404 Not Found | `/404.html` (and `/404/` as a URL that returns 404) | No such address on `games.ceptile.com` | Browse all games, with a catalog search box |
| 405 Method Not Allowed | `/405/` | A script or tool sent an unsupported HTTP method | Home |
| 408 Request Timeout | `/408/` | The request or reply timed out on the network | Try again |
| 410 Gone | `/410/` | A page removed on purpose | Browse all games |
| 413 Content Too Large | `/413/` | A request larger than this site accepts (the site takes no uploads) | Home |
| 414 URI Too Long | `/414/` | The address was too long to process | Home |
| 429 Too Many Requests | `/429/` | Rate limit; clears on its own | Try again |
| 451 Unavailable For Legal Reasons | `/451/` | A regional legal restriction | Home |

### Server errors (5xx)

| Code | Route | When it is shown | Primary action |
| --- | --- | --- | --- |
| 500 Internal Server Error | `/500/` | The origin failed while preparing the page | Try again |
| 501 Not Implemented | `/501/` | The origin does not implement the method used | Home |
| 502 Bad Gateway | `/502/` | Cloudflare got no valid reply from the origin | Try again |
| 503 Service Unavailable | `/503/` | Maintenance, a deploy or a traffic limit | Try again |
| 504 Gateway Timeout | `/504/` | The origin did not answer in time | Try again |
| 505 HTTP Version Not Supported | `/505/` | An unsupported HTTP version (old or automated client) | Home |

### Cloudflare edge codes

| Code | Route | Meaning | Primary action |
| --- | --- | --- | --- |
| 520 | `/520/` | Origin returned an empty or unknown response | Try again |
| 521 | `/521/` | Origin is not accepting connections | Try again |
| 522 | `/522/` | Connection to origin timed out | Try again |
| 523 | `/523/` | Origin is unreachable (DNS or routing) | Try again |
| 524 | `/524/` | Connection worked, the reply took too long | Try again |
| 525 | `/525/` | TLS handshake between Cloudflare and origin failed | Try again |
| 526 | `/526/` | Origin certificate invalid or expired | Try again |
| 530 | `/530/` | Origin DNS error | Try again |

### Class templates

| Route | When it is shown | Primary action |
| --- | --- | --- |
| `/4xx/` | Any client error that has no page of its own | Home |
| `/5xx/` | Any server error that has no page of its own | Try again |

Both templates read a `?code=` query parameter in the browser and name the exact status from `HTTP_STATUS_NAMES` (all standard 4xx/5xx codes plus Cloudflare's). For example `/4xx/?code=415` shows **HTTP 415 · Unsupported Media Type**. The heading stays the class sentence; an unknown or malformed value is ignored. Without JavaScript the page shows the class default.

The pages live at 200 so a proxy can point at them; the *response* status is set by whatever serves them. The one exception is `dist/404.html` (which is also available directly at `/404.html`), served with a real 404 status by Cloudflare Pages.

---

## 3. Page anatomy and copy rules

Layout, top to bottom:

1. **Code line** — small uppercase label with a dot: `HTTP 500 · Internal Server Error`.
2. **`<h1>`** — one plain sentence saying what happened, no jargon. It receives focus on load (`tabindex="-1"`, `focus({ preventScroll: true })`) so a screen reader starts there.
3. **Lead** — two sentences: what happened, then what happens next. Server errors say plainly that the fault is ours.
4. **Note** — a bordered panel with the failure-specific fact: what is safe, what was not changed, or how long to wait.
5. **Actions** — exactly one primary button and one secondary link. Transient errors (408, 429, 5xx, all 52x) get **Try again**, an `<a href="">` that reloads the address; `site.ts` adds `location.reload()` so it also works when Cloudflare serves the page at the original URL. The 404 adds a GET search form that submits to `/games/?q=`, so it works with or without JavaScript.
6. **Where to go next** — the same recovery list on every page (Home, All games, live games, FAQ, Release notes, Contact) plus the "Go to Ceptile" button.
7. **Diagnostics** — status, live address, UTC time, **Copy details** (revealed by JavaScript) and **Report this page** (a mailto link whose subject names the code; `site.ts` fills in the address, time and browser in the body).
8. A closing note that nothing on the page is sent anywhere.

Rules the copy follows, taken from the public design-system guidance this was researched against (ONS, National Archives, Elastic UI, Never Before Seen, Protocore):

- Say what happened, what is safe, and the way out.
- The code is small and quiet; the sentence is the headline. No big numeral hero.
- No "Oops", no joke on a server error, no blame on the user, no "clear your cache" folklore.
- No jargon in the heading; the reason phrase is available in the code line.
- Server errors state that the fault is ours; the 5xx pages say nothing was changed on the device.
- Never show a stack trace, an internal path or a raw exception message.
- Red error styling is avoided; colour comes from the theme tokens only.

---

## 4. Client-side fault surface

All in `src/scripts/site.ts`, progressive enhancement only:

- **Uncaught script errors and unhandled rejections** — one `role="alert"` notice per page view: "Something on this page failed to run. Reloading usually fixes it." with **Reload** and **Dismiss**. Resource-load events (which carry no message), `ResizeObserver loop` noise and `AbortError` rejections are ignored. Repeat faults do not stack notices.
- **Offline** — the `offline` event (or `navigator.onLine === false` on load) shows one persistent `role="status"` notice explaining that pages already visited may still work; the `online` event removes it and announces "Back online" through the layout's live region.
- **Error-page tools** — fills the real address, time and status into the diagnostics row, names the status for `/4xx/?code=` and `/5xx/?code=`, reveals **Copy details**, builds the report email body, and wires **Try again**.
- **Storage** — every `localStorage` read and write is wrapped in `try/catch` (already true for settings, played and saved lists); a blocked or full store degrades to per-page-view behaviour, never a broken page. `/theme.js` has the same guards for first paint.
- **No telemetry** — nothing is logged to a server, no error-reporting script, no cookie. `connect-src 'self'` in the CSP makes outbound calls impossible even by accident.

---

## 5. Cloudflare setup (production)

Nothing here is needed for the site to build or deploy, and nothing here costs money except where noted. All assets are already in the repo.

### 5.1 404 — automatic

1. Deploy the site. `dist/404.html` exists because of `src/pages/404.astro`.
2. Cloudflare Pages serves it for every unmatched path with status 404. Nothing to configure.
3. Check after deploy:

   ```bash
   curl -sI https://games.ceptile.com/does-not-exist/ | head -n 1     # HTTP/2 404
   curl -sI https://games.ceptile.com/does-not-exist/ | grep -i x-robots-tag
   ```

### 5.2 Cloudflare Custom Errors — edge 5xx, DNS errors, WAF blocks, rate limits, challenges

In the Cloudflare dashboard for the `ceptile.com` zone (or account-level on paid plans):
**Rules → Settings → Error Pages** (older UI: **Websites → Error Pages**). For each type choose **Custom page** and paste the URL. Cloudflare fetches the page, inlines its resources and serves it in place of its default page.

| Error Page type | URL |
| --- | --- |
| 5XX Errors (502, 504, 520–530 …) | `https://games.ceptile.com/cloudflare/5xx` |
| 1XXX Errors (DNS / edge) | `https://games.ceptile.com/cloudflare/1000s` |
| WAF block, IP/Country block, Rate limiting block | `https://games.ceptile.com/cloudflare/blocked` |
| Managed Challenge, Interactive Challenge, Country Challenge, Under Attack | `https://games.ceptile.com/cloudflare/challenge` (or keep Cloudflare's default if you prefer its widget layout) |

Token facts, from Cloudflare's docs:

- The 5xx asset contains `::CLOUDFLARE_ERROR_500S_BOX::` — required in a **5XX Errors** Error Page. Cloudflare replaces it with its own error box naming the exact 5xx code.
- Cloudflare Pages answers `.html` paths with a redirect to the extensionless URL, so configure the extensionless URLs above (`/cloudflare/5xx`, not `/cloudflare/5xx.html`); they return **200** directly.
- The 1000s asset contains `::CLOUDFLARE_ERROR_1000S_BOX::` — required in a **1XXX Errors** Error Page.
- The challenge asset contains `::CF_WIDGET_BOX::` — replaced by the challenge widget for every challenge type.
- `::RAY_ID::` (all assets) becomes the request's Ray ID; `::CLIENT_IP::` and `::GEO::` are also available if you ever want them. The challenge template deliberately shows only the Ray ID.
- Each asset is a single self-contained file (no external CSS, script, image or font), includes `<head>`, has no `referrer` meta tag, and is about 7–8 KB (the limit is 1.5 MB).
- Error Pages need the request to carry an `Accept-Encoding` header; requests without one get Cloudflare's default page instead. Custom Error Rules do not have that limitation.

### 5.3 500, 501, 503, 505 and any other status — Custom Error Rules

Cloudflare's **Error Pages** deliberately do not apply to 500, 501, 503 and 505. Use **Rules → Overview → Create rule → Custom Error Rule** instead:

1. Condition: `http.response.status_code ge 400 and http.response.status_code ne 404 and http.response.status_code lt 600` (the `ne 404` keeps our own branded 404 from being replaced).
2. Deliver a custom error response → **Custom error asset** → URL `https://games.ceptile.com/cloudflare/rule-error`.
3. Leave the status code unchanged (it keeps the original 4xx/5xx) unless you specifically need to override it.
4. Save and deploy. Custom Error Rules take priority over Error Pages.

`rule-error.html` is the token-light asset: it contains only `::RAY_ID::`, which Custom Error Assets do replace.

### 5.4 Planned maintenance (503 with Retry-After)

A Custom Error Rule reacts to a response; it cannot cause one on its own. To take the site into maintenance, put a tiny Worker in front of the route that returns the `/503/` page with `status: 503` and a `Retry-After` header for the maintenance window, and let the Custom Error Rule (or the Worker's own body) style it. Remember to remove the rule after the window — otherwise a real 503 gets hidden.

### 5.5 What not to configure

- Do not add a Custom Error Rule with **All incoming requests** and no status condition: it would replace the site's own 404 page and every other error page.
- Do not point an Error Page at `/404.html`: Pages already returns it with the right status.
- Challenge pages must keep Cloudflare's challenge injection (`::CF_WIDGET_BOX::`); do not swap in `blocked.html` for a challenge type.

---

## 6. Testing

Local:

> **Dev vs production.** `astro dev` renders `src/pages/404.astro` for every missing path, with or without a trailing slash: `missingRoutes` in `astro.config.mjs` adds the trailing slash internally for page-like requests so Astro's own "404: Not Found" template never shows (tested with `curl -sI http://localhost:4321/nope`). `npm run preview` runs `scripts/serve-dist.mjs`, which mirrors Cloudflare Pages (`_headers`, `_redirects`, 308 for `/games` → `/games/`, `404.html` with status 404 for anything missing). `astro preview` itself is deliberately not used: it strips user Vite plugins and would show Astro's template for slash-less paths.

```bash
npm run check
npm run build
npm run serve:dist        # port 4321, applies public/_headers
npm run verify            # in another shell; or VERIFY_BASE=http://127.0.0.1:4322 … when the dev server holds 4321
```

What the "error pages, status codes and faults" block in `scripts/verify.mjs` proves:

- All 26 `/<code>/` routes return 200 (plus `404.html`, 27 error pages in all), are `noindex`, have one `<h1>` (focused on load), one primary action and at least two actions, no inline `style` attributes, and every internal link on them resolves.
- Retry pages (408, 429, 500, 502, 503, 504, 5xx, 520–530) put **Try again** first with an empty `href`; reloading actually reloads.
- `Cache-Control: no-store` and `X-Robots-Tag: noindex` headers are present on `/500/`, `/4xx/` and `/404.html`.
- An unknown address returns HTTP **404** — with a trailing slash (`/this-address-does-not-exist-7f3a/`) and without one (`/this-address-does-not-exist-7f3a`) — the heading "This page is not here.", the live address and UTC time in the diagnostics, a working GET search form (verified by landing on `/games/?q=planet` with one card), a visible **Copy details** button, a report `mailto:` with the code, no horizontal overflow at 390 px, and screenshots (`404-desktop.png`, `404-mobile.png`).
- `/4xx/?code=415` and `/5xx/?code=507` show the exact reason phrases; `?code=abc` falls back to the class default.
- **Copy details** reaches the clipboard with `Status: HTTP 500` and the address; **Try again** reloads a `/500/` view.
- All five `public/cloudflare/*.html` assets return 200, include their required token, have `<head>`, no `referrer` meta, no external resources at all (`<script`, `<link`, `<img`, `@import`, `url(`), are under 1.5 MB, carry `X-Robots-Tag: noindex, nofollow` and the inline-style CSP.
- Client surface: an uncaught error shows exactly one `role="alert"` notice with Reload, repeats do not stack, Dismiss removes it; an unhandled rejection shows the notice; going offline shows the offline notice and coming back online removes it.
- `robots.txt` disallows `/cloudflare/`, and the sitemap contains no error URLs.

Manual checks after a deploy:

```bash
curl -sI https://games.ceptile.com/does-not-exist/ | head -n 1        # HTTP/2 404
curl -sI https://games.ceptile.com/500/ | grep -iE 'cache-control|x-robots-tag'
curl -s  https://games.ceptile.com/cloudflare/5xx | grep -c '::CLOUDFLARE_ERROR_500S_BOX::'
```

Then in the Cloudflare dashboard use the preview links on the Error Pages screen to confirm each custom page renders, and temporarily create then delete a Custom Error Rule to see `rule-error.html` served with the original status code.

---

## 7. Who fixes what

| Status | Fault | What to do |
| --- | --- | --- |
| 4xx (not 404) | Usually the client, a network filter, or a bad link | Nothing on the site; the page explains the cause and links home |
| 404 | A dead or mistyped link | Check `src/pages`/`src/content` for the moved page; add a `_redirects` rule if an old URL should keep working |
| 5xx from our origin | Our deploy or a misconfiguration | Check the latest Cloudflare Pages deployment; if it is a bad build, roll back in the dashboard |
| 52x / 1000-class | Origin, DNS or TLS on Cloudflare | Check the deployment, the DNS record for `games.ceptile.com` and the certificate mode (Full / Full strict) |
| WAF block / challenge / 429 | Cloudflare security rules | Review Security → Events for the Ray ID; adjust the rule if it is a false positive |
| Script fault in the browser | A bug in `src/scripts/site.ts` | It is reported in the console of the page; the visitor sees the Reload notice; fix and redeploy |

---

## 8. Deliberately not done

- **No error tracking.** Failures are never reported anywhere; the only third-party requests on the catalog are Google AdSense and Google Tag Manager/Google Analytics, documented in `/privacy/` (v1.2).
- **No server-side rendering or Pages Functions.** A static site has no request path of its own, so there is nothing that could return a 500 by itself; edge failures are Cloudflare's, and they are handled by the Custom Errors above.
- **No 200 responses pretending to be errors.** Error pages used as templates live at 200 so a proxy can fetch them; the status the browser receives always comes from the layer that failed, and `dist/404.html` is served with a real 404.
- **No self-hosted webfont in the edge assets.** When Cloudflare serves them the origin may be unreachable, so they use the system font stack and the inline SVG mark only.
