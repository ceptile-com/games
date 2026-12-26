/**
 * End-to-end verification of the built site (dist/) in headless Chrome.
 *
 *   node scripts/serve-dist.mjs 4321   (in another terminal)
 *   node scripts/verify.mjs
 *
 * Checks every page for console errors, CSP violations, failed requests,
 * metadata, structured data, accessibility basics, overflow, link targets,
 * and exercises the catalog, the play tracking and the mobile menu.
 * Screenshots are written to .verify/ for visual review.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
import { INDEXNOW } from '../scripts/indexnow-config.mjs';

const BASE = process.env.VERIFY_BASE ?? 'http://localhost:4321';
const OUT = path.resolve(process.cwd(), '.verify');
const SITE = 'https://games.ceptile.com';

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);

const executablePath = CHROME_CANDIDATES.find((candidate) => existsSync(candidate));
if (!executablePath) {
  console.error('No Chrome/Edge binary found. Set CHROME_PATH.');
  process.exit(2);
}

const PAGES = [
  { path: '/', canonical: `${SITE}/`, shot: 'home' },
  { path: '/games/', canonical: `${SITE}/games/`, shot: 'games' },
  { path: '/faq/', canonical: `${SITE}/faq/`, shot: 'faq' },
  { path: '/press/', canonical: `${SITE}/press/`, shot: 'press' },
  { path: '/free-online-games/', canonical: `${SITE}/free-online-games/`, shot: 'free-online-games' },
  { path: '/best-free-online-games/', canonical: `${SITE}/best-free-online-games/`, shot: 'best-free-online-games' },
  { path: '/browser-games/', canonical: `${SITE}/browser-games/`, shot: 'browser-games' },
  { path: '/no-download-games/', canonical: `${SITE}/no-download-games/`, shot: 'no-download-games' },
  { path: '/online-games-for-pc/', canonical: `${SITE}/online-games-for-pc/`, shot: 'online-games-for-pc' },
  { path: '/games-for-kids/', canonical: `${SITE}/games-for-kids/`, shot: 'games-for-kids' },
  { path: '/games/planet/', canonical: `${SITE}/games/planet/`, shot: 'planet' },
  { path: '/updates/', canonical: `${SITE}/updates/`, shot: 'updates' },
  { path: '/about/', canonical: `${SITE}/about/`, shot: 'about' },
  { path: '/contact/', canonical: `${SITE}/contact/`, shot: 'contact' },
  { path: '/privacy/', canonical: `${SITE}/privacy/`, shot: 'privacy' },
  { path: '/terms/', canonical: `${SITE}/terms/`, shot: 'terms' },
];

const problems = [];
const notes = [];
// AdSense loads cross-origin scripts, iframes and cookies; browser/network noise
// from Google's ad domains is not a fault of this site.
const AD_NOISE = /googlesyndication|doubleclick|adtrafficquality|googleusercontent|gstatic\.com|google\.com|adsbygoogle|pagead2|fundingchoicesmessages/i;
const isAdNoise = (text) => AD_NOISE.test(String(text));
const fail = (message) => problems.push(message);
const ok = (message) => notes.push(message);

await mkdir(OUT, { recursive: true });

const browser = await puppeteer.launch({
  executablePath,
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars'],
});

try {
  /* ------------------------------ pages ------------------------------ */
  for (const target of PAGES) {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    // Deterministic default theme on every OS/CI: dark, as first paint does on
    // devices without a light preference. The light theme is tested separately.
    await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }]);

    const consoleErrors = [];
    const failedRequests = [];
    page.on('console', (message) => {
      if (message.type() === 'error' || message.type() === 'warning') {
        if (!isAdNoise(message.text())) consoleErrors.push(`${message.type()}: ${message.text()}`);
      }
    });
    page.on('pageerror', (error) => { if (!isAdNoise(error.message)) consoleErrors.push(`pageerror: ${error.message}`); });
    page.on('requestfailed', (request) => {
      if (!isAdNoise(request.url())) failedRequests.push(`${request.url()} ${request.failure()?.errorText ?? ''}`);
    });
    page.on('response', (response) => {
      if (response.status() >= 400 && !response.url().includes('favicon') && !isAdNoise(response.url())) {
        failedRequests.push(`${response.status()} ${response.url()}`);
      }
    });

    const response = await page.goto(`${BASE}${target.path}`, { waitUntil: 'networkidle0' });
    if (response?.status() !== 200) fail(`${target.path}: HTTP ${response?.status()}`);

    // Scroll through the page so lazy images load.
    await page.evaluate(async () => {
      const step = window.innerHeight;
      for (let y = 0; y < document.body.scrollHeight; y += step) {
        window.scrollTo(0, y);
        await new Promise((resolve) => setTimeout(resolve, 120));
      }
      window.scrollTo(0, 0);
    });
    await page
      .waitForFunction(
        () =>
          [...document.querySelectorAll('img')]
            .filter((img) => !img.closest('dialog:not([open])'))
            .every((img) => img.complete && img.naturalWidth > 0),
        { timeout: 8000 },
      )
      .catch(() => {});
    await new Promise((resolve) => setTimeout(resolve, 300));

    const report = await page.evaluate(() => {
      const out = {};
      const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? '';
      out.canonical = canonical;
      out.title = document.title;
      out.description = document.querySelector('meta[name="description"]')?.getAttribute('content') ?? '';
      out.lang = document.documentElement.lang;
      out.h1Count = document.querySelectorAll('h1').length;
      out.label = document.querySelector('h1')?.textContent?.trim() ?? '';

      // Heading order: never skip a level going down.
      const levels = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map((h) =>
        Number(h.tagName[1]),
      );
      out.headingJumps = [];
      for (let i = 1; i < levels.length; i += 1) {
        if (levels[i] > levels[i - 1] + 1) out.headingJumps.push(`${levels[i - 1]}->${levels[i]}`);
      }

      // Images
      out.images = [...document.querySelectorAll('img')].map((img) => ({
        src: img.currentSrc || img.src,
        alt: img.getAttribute('alt'),
        width: img.getAttribute('width'),
        height: img.getAttribute('height'),
        loaded: img.complete && img.naturalWidth > 0,
        // Images inside a closed <dialog> are not rendered and stay lazy until it opens.
        requiresLoad: !img.closest('dialog:not([open])'),
      }));

      // External links open safely and stay do-follow
      out.badTargetBlank = [...document.querySelectorAll('a[target="_blank"]')]
        .filter((a) => !(a.getAttribute('rel') ?? '').includes('noopener'))
        .map((a) => a.href);
      out.nofollow = [...document.querySelectorAll('a[rel*="nofollow"]')].map((a) => a.href);
      out.gameLinks = [...document.querySelectorAll('a[href^="https://planet.ceptile.com"]')].map(
        (a) => ({ href: a.href, rel: a.getAttribute('rel') ?? '' }),
      );

      // Links without accessible text
      out.emptyLinks = [...document.querySelectorAll('a')].filter((a) => {
        const text = (a.textContent ?? '').trim();
        const label = a.getAttribute('aria-label') ?? '';
        return text.length === 0 && label.length === 0;
      }).length;

      // Buttons / inputs / selects named
      out.namelessControls = [...document.querySelectorAll('button, input, select, summary')].filter(
        (el) => {
          const labelled =
            (el.labels && el.labels.length > 0) ||
            (el.id && document.querySelector(`label[for="${el.id}"]`)) ||
            el.closest('label');
          if (labelled) return false;
          const text = (el.textContent ?? '').trim();
          return (
            text.length === 0 && !el.getAttribute('aria-label') && !el.getAttribute('title')
          );
        },
      ).length;

      out.overflow = document.documentElement.scrollWidth - window.innerWidth;

      // Structured data
      out.jsonLd = [...document.querySelectorAll('script[type="application/ld+json"]')].map(
        (script) => {
          try {
            const parsed = JSON.parse(script.textContent ?? '');
            return (parsed['@graph'] ?? [parsed]).map((node) => node['@type']).join(',');
          } catch {
            return 'INVALID';
          }
        },
      );

      // Fonts
      out.fonts = {
        inter: document.fonts.check('16px Inter'),
        interTight: document.fonts.check('16px "Inter Tight"'),
      };

      // Text styles applied (catches a blocked stylesheet)
      const body = getComputedStyle(document.body);
      out.bodyBg = body.backgroundColor;
      out.bodyFont = body.fontFamily;

      // CSP keeps style-src 'self': no element may carry a style attribute.
      // AdSense injects its own style attributes (ins.adsbygoogle, aswift, etc.) at runtime;
      // the static output must still have none, so only count non-ad elements.
      out.inlineStyleAttrs = [...document.querySelectorAll('header [style], main [style], footer [style], nav [style]')].filter(
        (el) => !el.closest('ins.adsbygoogle, #google_esf, [id^="aswift"], iframe'),
      ).length;

      out.skipLink = Boolean(document.querySelector('a[href="#main"]'));
      out.main = Boolean(document.querySelector('main#main'));
      return out;
    });

    if (consoleErrors.length) fail(`${target.path}: console -> ${consoleErrors.join(' | ')}`);
    if (failedRequests.length) fail(`${target.path}: requests -> ${failedRequests.join(' | ')}`);
    if (report.canonical !== target.canonical)
      fail(`${target.path}: canonical ${report.canonical} != ${target.canonical}`);
    if (!report.title) fail(`${target.path}: missing title`);
    if (!report.description) fail(`${target.path}: missing description`);
    if (report.lang !== 'en') fail(`${target.path}: lang=${report.lang}`);
    if (report.h1Count !== 1) fail(`${target.path}: h1 count ${report.h1Count}`);
    if (report.headingJumps.length)
      fail(`${target.path}: heading jumps ${report.headingJumps.join(', ')}`);
    if (report.badTargetBlank.length)
      fail(`${target.path}: target=_blank without noopener -> ${report.badTargetBlank.join(', ')}`);
    if (report.nofollow.length) fail(`${target.path}: nofollow links -> ${report.nofollow.join(', ')}`);
    if (report.emptyLinks) fail(`${target.path}: ${report.emptyLinks} links with no accessible name`);
    if (report.namelessControls)
      fail(`${target.path}: ${report.namelessControls} controls without a name`);
    if (report.overflow > 1) fail(`${target.path}: horizontal overflow ${report.overflow}px`);
    if (report.jsonLd.includes('INVALID')) fail(`${target.path}: invalid JSON-LD`);
    if (!report.fonts.inter || !report.fonts.interTight)
      fail(`${target.path}: fonts not loaded ${JSON.stringify(report.fonts)}`);
    if (!['rgb(16, 16, 20)', 'rgb(244, 245, 247)'].includes(report.bodyBg))
      fail(`${target.path}: stylesheet not applied (body bg ${report.bodyBg})`);
    if (!report.skipLink || !report.main) fail(`${target.path}: skip link or main landmark missing`);
    if (report.inlineStyleAttrs > 0) {
      fail(`${target.path}: ${report.inlineStyleAttrs} inline style attribute(s) violate the CSP`);
    }

    for (const image of report.images) {
      if (image.requiresLoad && !image.loaded) {
        fail(`${target.path}: image failed to load ${image.src}`);
      }
      if (image.alt === null) fail(`${target.path}: image without alt ${image.src}`);
      if (!image.width || !image.height)
        fail(`${target.path}: image without dimensions ${image.src}`);
    }

    if (target.path !== '/about/' && target.path !== '/privacy/' && target.path !== '/terms/' && target.path !== '/contact/') {
      if (report.gameLinks.length === 0) fail(`${target.path}: no link to the game`);
      for (const link of report.gameLinks) {
        if (link.rel.includes('nofollow')) fail(`${target.path}: game link is nofollow`);
      }
    }

    ok(`${target.path} — "${report.title}" — ${report.label} — ld: ${report.jsonLd.join(' / ')}`);

    await page.screenshot({ path: path.join(OUT, `${target.shot}-desktop.png`), fullPage: true });

    // Mobile pass: layout + overflow + menu
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await page.reload({ waitUntil: 'networkidle0' });
    const mobile = await page.evaluate(() => {
      const overflow = document.documentElement.scrollWidth - window.innerWidth;
      const menu = document.querySelector('[data-mobile-menu]');
      const summary = menu?.querySelector('summary');
      const nav = document.querySelector('header nav[aria-label="Main"]');
      const summaryBox = summary?.getBoundingClientRect();
      return {
        overflow,
        menuVisible: summary ? getComputedStyle(summary).display !== 'none' : false,
        desktopNavHidden: nav ? getComputedStyle(nav).display === 'none' : false,
        tapSize: summaryBox ? [Math.round(summaryBox.width), Math.round(summaryBox.height)] : null,
      };
    });
    if (mobile.overflow > 1) fail(`${target.path} @390: horizontal overflow ${mobile.overflow}px`);
    if (!mobile.desktopNavHidden) fail(`${target.path} @390: desktop nav still visible`);
    if (!mobile.menuVisible) fail(`${target.path} @390: menu button not visible`);
    if (mobile.tapSize && (mobile.tapSize[0] < 40 || mobile.tapSize[1] < 40))
      fail(`${target.path} @390: menu tap target ${mobile.tapSize.join('x')}`);

    if (target.shot === 'home' || target.shot === 'planet' || target.shot === 'games' || target.shot === 'updates') {
      await page.screenshot({ path: path.join(OUT, `${target.shot}-mobile.png`), fullPage: true });
    }

    await page.close();
  }

  /* ------------------------- mobile menu behaviour ------------------------- */
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle0' });
    const state = await page.evaluate(() => {
      const menu = document.querySelector('[data-mobile-menu]');
      const summary = menu.querySelector('summary');
      const panel = menu.querySelector('a[href="/games/"]');
      summary.click();
      const openVisible = menu.open && panel.getBoundingClientRect().height > 0;
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      const afterEscape = !menu.open;
      summary.click();
      document.body.click();
      const afterOutside = !menu.open;
      return { openVisible, afterEscape, afterOutside };
    });
    if (!state.openVisible) fail('mobile menu does not open');
    if (!state.afterEscape) fail('mobile menu does not close on Escape');
    if (!state.afterOutside) fail('mobile menu does not close on outside click');
    await page.close();
    ok('mobile menu opens, closes on Escape and on outside click');
  }

  /* --------------------------- catalog behaviour --------------------------- */
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 900 });
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error' && !isAdNoise(m.text())) errors.push(m.text()); });
    page.on('pageerror', (e) => { if (!isAdNoise(e.message)) errors.push(e.message); });

    await page.goto(`${BASE}/games/`, { waitUntil: 'networkidle0' });

    const read = () =>
      page.evaluate(() => ({
        visible: [...document.querySelectorAll('[data-game-card]')].filter((c) => !c.hidden).length,
        empty: !document.querySelector('[data-catalog-empty]')?.hidden,
        count: document.querySelector('[data-catalog-count]')?.textContent?.trim(),
        search: document.querySelector('[data-catalog-search]')?.value,
        sort: document.querySelector('[data-catalog-sort]')?.value,
        url: window.location.pathname + window.location.search,
      }));

    let state = await read();
    if (state.visible !== 1 || state.empty) fail(`catalog initial state ${JSON.stringify(state)}`);

    // Search: no match -> empty state
    await page.type('[data-catalog-search]', 'zzzz');
    state = await read();
    if (state.visible !== 0 || !state.empty) fail(`catalog empty state ${JSON.stringify(state)}`);
    if (!state.url.includes('q=zzzz')) fail(`catalog search not in URL: ${state.url}`);

    // Clear filters
    await page.click('[data-catalog-clear]');
    state = await read();
    if (state.visible !== 1 || state.empty || state.url !== '/games/')
      fail(`catalog clear ${JSON.stringify(state)}`);

    // Search: match
    await page.type('[data-catalog-search]', 'off-road');
    state = await read();
    if (state.visible !== 1) fail(`catalog search match ${JSON.stringify(state)}`);

    // Sort reflected in URL
    await page.select('[data-catalog-sort]', 'az');
    state = await read();
    if (!state.url.includes('sort=az')) fail(`catalog sort not in URL: ${state.url}`);

    // Deep link with a filter that matches nothing
    await page.goto(`${BASE}/games/?q=nomatch&sort=newest`, { waitUntil: 'networkidle0' });
    state = await read();
    if (state.visible !== 0 || !state.empty) fail(`catalog deep link ${JSON.stringify(state)}`);
    if (state.search !== 'nomatch' || state.sort !== 'newest')
      fail(`catalog deep link controls not synced ${JSON.stringify(state)}`);

    // Deep link with a matching query
    await page.goto(`${BASE}/games/?q=planet`, { waitUntil: 'networkidle0' });
    state = await read();
    if (state.visible !== 1 || state.empty) fail(`catalog deep link match ${JSON.stringify(state)}`);

    // Genre buttons (only rendered when there is more than one genre)
    const genreButtons = await page.$$('[data-genre]');
    if (genreButtons.length > 0) {
      await genreButtons[1].click();
      state = await read();
      if (!state.url.includes('genre=')) fail(`genre filter not in URL: ${state.url}`);
      if (state.visible !== 1) fail(`genre filter hid the matching game ${JSON.stringify(state)}`);
    }

    // "Played before" marker: click play without leaving the page
    await page.goto(`${BASE}/games/`, { waitUntil: 'networkidle0' });
    await page.evaluate(() => {
      const link = document.querySelector('[data-play-game]');
      link.addEventListener('click', (event) => event.preventDefault(), { capture: true, once: true });
      link.click();
    });
    const stored = await page.evaluate(() => window.localStorage.getItem('ceptile-games:played'));
    if (!stored || !stored.includes('planet')) fail(`play tracking not stored: ${stored}`);
    await page.reload({ waitUntil: 'networkidle0' });
    const badge = await page.evaluate(() => {
      const el = document.querySelector('[data-played-badge="planet"]');
      return el ? !el.classList.contains('hidden') : false;
    });
    if (!badge) fail('played badge not shown after reload');

    if (errors.length) fail(`catalog console errors: ${errors.join(' | ')}`);
    await page.close();
    ok('catalog search, empty state, clear, sort, genre, deep links and play tracking work');
  }

  /* ------------- prefetch: Speculation Rules (or prefetch link) ------------- */
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 900 });
    const errors = [];
    page.on('console', (message) => {
      if (message.type() === 'error' || message.type() === 'warning') {
        if (!isAdNoise(message.text())) errors.push(`${message.type()}: ${message.text()}`);
      }
    });
    page.on('pageerror', (error) => { if (!isAdNoise(error.message)) errors.push(`pageerror: ${error.message}`); });
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle0' });

    const supported = await page.evaluate(() =>
      Boolean(HTMLScriptElement.supports?.('speculationrules')),
    );
    await page.hover('a[href="/games/"]');
    await new Promise((resolve) => setTimeout(resolve, 700));

    const state = await page.evaluate(() => ({
      rules: document.querySelector('script[type="speculationrules"]')?.textContent ?? '',
      prefetchLinks: [...document.querySelectorAll('link[rel="prefetch"]')].map((l) => l.href),
    }));

    if (errors.length) fail(`prefetch console errors: ${errors.join(' | ')}`);
    if (supported && !state.rules.includes('/games/')) {
      fail(`speculation rules not injected on hover: ${JSON.stringify(state)}`);
    }
    if (!supported && state.prefetchLinks.length === 0) {
      fail('fallback prefetch link was not added');
    }
    ok(
      `hover prefetch works (Speculation Rules supported: ${supported}, injected: ${state.rules.includes('/games/')}, prefetch links: ${state.prefetchLinks.length})`,
    );
    await page.close();
  }

  /* ------------------- dark / light theme + appearance ------------------- */
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 900 });
    const errors = [];
    page.on('console', (message) => {
      if (message.type() === 'error' || message.type() === 'warning') {
        if (!isAdNoise(message.text())) errors.push(`${message.type()}: ${message.text()}`);
      }
    });
    page.on('pageerror', (error) => { if (!isAdNoise(error.message)) errors.push(`pageerror: ${error.message}`); });
    await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      try {
        window.localStorage.removeItem('ceptile-games:settings');
      } catch {}
    });
    await page.reload({ waitUntil: 'networkidle0' });

    const read = () =>
      page.evaluate(() => ({
        theme: document.documentElement.dataset.theme,
        size: document.documentElement.dataset.size,
        motion: document.documentElement.dataset.motion ?? null,
        bg: getComputedStyle(document.body).backgroundColor,
        color: getComputedStyle(document.body).color,
        rootFont: getComputedStyle(document.documentElement).fontSize,
        meta: document.querySelector('meta[name="theme-color"]')?.getAttribute('content'),
        stored: (() => {
          try {
            return window.localStorage.getItem('ceptile-games:settings');
          } catch {
            return null;
          }
        })(),
      }));

    // 1. Default follows the system preference and has a matching background.
    const initial = await read();
    const expectedBg =
      initial.theme === 'light' ? 'rgb(244, 245, 247)' : 'rgb(16, 16, 20)';
    if (initial.bg !== expectedBg) fail(`theme default bg ${initial.bg} != ${expectedBg}`);
    if (!initial.stored && initial.theme !== 'dark' && initial.theme !== 'light') {
      fail(`theme default not resolved: ${JSON.stringify(initial)}`);
    }

    // 2. Open the appearance menu and switch to dark.
    await page.click('[data-appearance-menu] summary');
    const menuOpen = await page.evaluate(() => {
      const details = document.querySelector('[data-appearance-menu]');
      return Boolean(details?.open);
    });
    if (!menuOpen) fail('appearance menu did not open');

    await page.click('[data-appearance-menu] input[name="theme"][value="dark"]');
    await new Promise((r) => setTimeout(r, 80));
    const dark = await read();
    if (dark.theme !== 'dark' || dark.bg !== 'rgb(16, 16, 20)')
      fail(`dark theme not applied: ${JSON.stringify(dark)}`);
    if (dark.meta !== '#101014') fail(`theme-color not updated for dark: ${dark.meta}`);
    if (!(dark.stored ?? '').includes('"dark"')) fail(`dark theme not stored: ${dark.stored}`);

    // 3. Switch to light.
    await page.click('[data-appearance-menu] input[name="theme"][value="light"]');
    await new Promise((r) => setTimeout(r, 80));
    const light = await read();
    if (light.theme !== 'light' || light.bg !== 'rgb(244, 245, 247)')
      fail(`light theme not applied: ${JSON.stringify(light)}`);
    if (light.color !== 'rgb(11, 13, 16)')
      fail(`light ink colour not applied: ${light.color}`);
    if (light.meta !== '#f4f5f7') fail(`theme-color not updated for light: ${light.meta}`);

    // 4. Text size slider.
    await page.evaluate(() => {
      const slider = document.querySelector('[data-setting="size"]');
      slider.value = '4';
      slider.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await new Promise((r) => setTimeout(r, 50));
    const big = await read();
    if (big.size !== '4') fail(`text size not applied: ${big.size}`);
    if (big.rootFont !== '22px') fail(`root font size ${big.rootFont} != 22px`);

    // 5. Reduce motion switch.
    await page.click('[data-appearance-menu] label.switch');
    await new Promise((r) => setTimeout(r, 50));
    const reduced = await read();
    if (reduced.motion !== 'reduced') fail(`reduced motion not applied: ${reduced.motion}`);

    // 6. Everything survives a reload (no flash: applied by /theme.js before paint).
    await page.reload({ waitUntil: 'networkidle0' });
    const reloaded = await read();
    if (
      reloaded.theme !== 'light' ||
      reloaded.size !== '4' ||
      reloaded.motion !== 'reduced' ||
      reloaded.bg !== 'rgb(244, 245, 247)'
    ) {
      fail(`settings did not persist: ${JSON.stringify(reloaded)}`);
    }

    // 7. Reset restores the defaults.
    await page.click('[data-appearance-menu] summary');
    await page.click('[data-appearance-menu] [data-settings-reset]');
    await new Promise((r) => setTimeout(r, 80));
    const reset = await read();
    if (reset.size !== '1' || reset.motion !== null)
      fail(`reset did not clear settings: ${JSON.stringify(reset)}`);
    if (!(reset.stored ?? '').includes('"system"')) fail(`reset did not store system: ${reset.stored}`);

    if (errors.length) fail(`appearance console errors: ${errors.join(' | ')}`);
    await page.close();
    ok('theme switching, text size, reduced motion, persistence and reset all work');
  }

  /* -------------------- contrast of every text pair ---------------------- */
  {
    const page = await browser.newPage();
    await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });

    const toRgb = (value) => {
      const v = String(value).trim();
      if (v.startsWith('#')) {
        let hex = v.slice(1);
        if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
        return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
      }
      const match = v.match(/rgba?\(([^)]+)\)/);
      if (!match) return null;
      return match[1]
        .split(/[\s,/]+/)
        .filter(Boolean)
        .slice(0, 3)
        .map(Number);
    };
    const luminance = (rgb) => {
      const [r, g, b] = rgb.map((c) => {
        const s = c / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (a, b) => {
      const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
      return (l1 + 0.05) / (l2 + 0.05);
    };

    const pairs = [
      ['--color-ink', '--color-surface', 7],
      ['--color-ink', '--color-canvas', 7],
      ['--color-ink', '--color-raised', 7],
      ['--color-ink-muted', '--color-surface', 4.5],
      ['--color-ink-muted', '--color-raised', 4.5],
      ['--color-ink-muted', '--color-canvas', 4.5],
      ['--color-ink-soft', '--color-surface', 4.5],
      ['--color-ink-soft', '--color-canvas', 4.5],
      ['--color-action', '--color-surface', 4.5],
      ['--color-action', '--color-canvas', 4.5],
      ['--color-action-ink', '--color-action', 4.5],
    ];

    for (const theme of ['dark', 'light']) {
      const tokens = await page.evaluate((value) => {
        document.documentElement.setAttribute('data-theme', value);
        const styles = getComputedStyle(document.documentElement);
        const names = [
          '--color-ink',
          '--color-ink-muted',
          '--color-ink-soft',
          '--color-action',
          '--color-action-ink',
          '--color-canvas',
          '--color-surface',
          '--color-raised',
        ];
        return Object.fromEntries(names.map((name) => [name, styles.getPropertyValue(name)]));
      }, theme);

      const summary = [];
      for (const [fg, bg, minimum] of pairs) {
        const fgRgb = toRgb(tokens[fg]);
        const bgRgb = toRgb(tokens[bg]);
        if (!fgRgb || !bgRgb) {
          fail(`contrast: could not parse ${fg} or ${bg} in ${theme}`);
          continue;
        }
        const ratio = contrast(fgRgb, bgRgb);
        if (ratio < minimum) {
          fail(
            `contrast ${theme}: ${fg} on ${bg} = ${ratio.toFixed(2)}:1 (needs ${minimum}:1)`,
          );
        }
        summary.push(`${fg.replace('--color-', '')}/${bg.replace('--color-', '')} ${ratio.toFixed(1)}`);
      }
      ok(`contrast ${theme}: ${summary.join(', ')}`);
    }
    await page.close();
  }

  /* --------------- light theme layouts: no overflow, screenshots -------- */
  {
    for (const target of [
      { path: '/', shot: 'home' },
      { path: '/games/', shot: 'games' },
      { path: '/games/planet/', shot: 'planet' },
      { path: '/styleguide/', shot: 'styleguide' },
    ]) {
      const page = await browser.newPage();
      await page.setViewport({ width: 1440, height: 900 });
      const errors = [];
      page.on('console', (message) => {
        if (message.type() === 'error' || message.type() === 'warning') {
          if (!isAdNoise(message.text())) errors.push(`${message.type()}: ${message.text()}`);
        }
      });
      page.on('pageerror', (error) => { if (!isAdNoise(error.message)) errors.push(`pageerror: ${error.message}`); });
      const response = await page.goto(`${BASE}${target.path}`, { waitUntil: 'domcontentloaded' });
      if (response?.status() !== 200) fail(`light ${target.path}: HTTP ${response?.status()}`);
      await page.evaluate(() => {
        try {
          window.localStorage.setItem(
            'ceptile-games:settings',
            JSON.stringify({ theme: 'light', size: 1, motion: 'system' }),
          );
        } catch {}
      });
      await page.reload({ waitUntil: 'networkidle0' });
      const state = await page.evaluate(() => ({
        theme: document.documentElement.dataset.theme,
        bg: getComputedStyle(document.body).backgroundColor,
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        heroBreadcrumb: (() => {
          const current = document.querySelector('main [aria-current="page"]');
          return current ? getComputedStyle(current).color : null;
        })(),
      }));
      if (target.path === '/games/planet/' && state.heroBreadcrumb !== 'rgb(255, 255, 255)') {
        fail(`light /games/planet/: hero breadcrumb colour ${state.heroBreadcrumb} (should stay white on artwork)`);
      }
      if (state.theme !== 'light') fail(`light ${target.path}: theme=${state.theme}`);
      if (state.bg !== 'rgb(244, 245, 247)') fail(`light ${target.path}: bg=${state.bg}`);
      if (state.overflow > 1) fail(`light ${target.path}: overflow ${state.overflow}px`);
      if (errors.length) fail(`light ${target.path}: ${errors.join(' | ')}`);
      await page.screenshot({
        path: path.join(OUT, `${target.shot}-light.png`),
        fullPage: true,
      });

      // Largest text size at mobile width must not overflow either.
      await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
      await page.evaluate(() => {
        try {
          window.localStorage.setItem(
            'ceptile-games:settings',
            JSON.stringify({ theme: 'light', size: 4, motion: 'system' }),
          );
        } catch {}
      });
      await page.reload({ waitUntil: 'networkidle0' });
      const bigState = await page.evaluate(() => ({
        size: document.documentElement.dataset.size,
        overflow: document.documentElement.scrollWidth - window.innerWidth,
      }));
      if (bigState.size !== '4') fail(`light ${target.path} @390: size=${bigState.size}`);
      if (bigState.overflow > 1) {
        fail(`light ${target.path} @390 at largest text size: overflow ${bigState.overflow}px`);
      }
      await page.close();
    }
    ok('light theme renders without overflow on every layout, including 137.5% text at 390px');
  }

  /* ---------------------------- style guide page -------------------------- */
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    const errors = [];
    page.on('console', (message) => {
      if (message.type() === 'error' || message.type() === 'warning') {
        if (!isAdNoise(message.text())) errors.push(`${message.type()}: ${message.text()}`);
      }
    });
    page.on('pageerror', (error) => { if (!isAdNoise(error.message)) errors.push(`pageerror: ${error.message}`); });
    const response = await page.goto(`${BASE}/styleguide/`, { waitUntil: 'networkidle0' });
    if (response?.status() !== 200) fail(`/styleguide/: HTTP ${response?.status()}`);
    const info = await page.evaluate(() => ({
      robots: document.querySelector('meta[name="robots"]')?.getAttribute('content') ?? '',
      h1: document.querySelectorAll('h1').length,
      controls: [...document.querySelectorAll('input, select, button, summary')].filter((el) => {
        const labelled =
          (el.labels && el.labels.length > 0) ||
          (el.id && document.querySelector(`label[for="${el.id}"]`)) ||
          el.closest('label');
        return !labelled && !(el.textContent ?? '').trim() && !el.getAttribute('aria-label');
      }).length,
      overflow: document.documentElement.scrollWidth - window.innerWidth,
    }));
    if (!info.robots.includes('noindex')) fail(`/styleguide/ robots: ${info.robots}`);
    if (info.h1 !== 1) fail(`/styleguide/ h1 count ${info.h1}`);
    if (info.controls) fail(`/styleguide/: ${info.controls} controls without a name`);
    if (info.overflow > 1) fail(`/styleguide/: overflow ${info.overflow}px`);
    if (errors.length) fail(`/styleguide/: ${errors.join(' | ')}`);
    await page.close();
    ok('style guide renders every component with no console errors');
  }

  /* ------------------------------ share tool ------------------------------ */
  {
    const origin = new URL(BASE).origin;
    try {
      await browser
        .defaultBrowserContext()
        .setPermission(
          origin,
          { permission: { name: 'clipboard-read' }, state: 'granted' },
          { permission: { name: 'clipboard-write' }, state: 'granted' },
        );
    } catch {}
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 900 });
    await page.goto(`${BASE}/games/planet/`, { waitUntil: 'networkidle0' });
    await page.bringToFront();
    await page.click('[data-share]');
    await new Promise((r) => setTimeout(r, 150));
    const state = await page.evaluate(async () => {
      let clip = '';
      try {
        clip = await navigator.clipboard.readText();
      } catch {}
      return {
        label: document.querySelector('[data-share-text]')?.textContent?.trim(),
        status: document.querySelector('[data-share-status]')?.textContent?.trim(),
        clip,
        url: window.location.href,
      };
    });
    if (state.label !== 'Link copied') fail(`share label: ${JSON.stringify(state)}`);
    if (!state.status) fail('share status not announced');
    if (state.clip && state.clip !== state.url) fail(`share copied wrong URL: ${state.clip}`);
    await page.close();
    ok('copy-link tool writes the page URL and announces the result');
  }

  /* ------------------ error pages, status codes and faults ------------------ */
  {
    const ERROR_CODES = [
      '400', '401', '403', '405', '408', '410', '413', '414', '429', '451',
      '500', '501', '502', '503', '504', '505',
      '520', '521', '522', '523', '524', '525', '526', '530',
      '4xx', '5xx',
    ];

    /* Every error page: 200, noindex, one h1, one primary action, no inline styles. */
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 900 });
    const pageErrors = [];
    page.on('console', (message) => {
      if (message.type() === 'error' || message.type() === 'warning') {
        pageErrors.push(`${message.type()}: ${message.text()}`);
      }
    });
    page.on('pageerror', (error) => { if (!isAdNoise(error.message)) pageErrors.push(`pageerror: ${error.message}`); });
    const internalLinks = new Set();

    for (const code of ERROR_CODES) {
      const response = await page.goto(`${BASE}/${code}/`, { waitUntil: 'networkidle0' });
      if (response?.status() !== 200) fail(`/${code}/ returned ${response?.status()}`);
      const info = await page.evaluate(() => {
        const main = document.querySelector('main');
        const primary = main?.querySelector('.btn-primary');
        return {
          robots: document.querySelector('meta[name="robots"]')?.getAttribute('content') ?? '',
          h1Count: document.querySelectorAll('h1').length,
          h1: document.querySelector('h1')?.textContent?.trim() ?? '',
          eyebrow: document.querySelector('[data-error-badge]')?.textContent?.trim() ?? '',
          status: document.querySelector('[data-error-status]')?.textContent?.trim() ?? '',
          primaryHref: primary?.getAttribute('href') ?? null,
          primaryLabel: primary?.textContent?.trim() ?? '',
          actionCount: main?.querySelectorAll('.btn').length ?? 0,
          shaped: Boolean(main?.querySelector('[data-error-page]')),
          inlineStyles: [...document.querySelectorAll('header [style], main [style], footer [style], nav [style]')].filter(
            (el) => !el.closest('ins.adsbygoogle, #google_esf, [id^="aswift"], iframe'),
          ).length,
          links: [...(main?.querySelectorAll('a[href^="/"]') ?? [])].map((a) =>
            a.getAttribute('href'),
          ),
          headingFocused: document.activeElement === document.querySelector('[data-error-heading]'),
        };
      });
      if (!info.robots.includes('noindex')) fail(`/${code}/ robots: ${info.robots}`);
      if (info.h1Count !== 1 || info.h1.length < 12) fail(`/${code}/ h1: ${info.h1Count} "${info.h1}"`);
      if (!info.shaped) fail(`/${code}/ is not using the ErrorPage template`);
      if (!info.eyebrow.includes(code)) fail(`/${code}/ badge: ${info.eyebrow}`);
      if (!info.status.includes(code)) fail(`/${code}/ diagnostics status: ${info.status}`);
      if (info.primaryHref === null) fail(`/${code}/ has no primary action`);
      if (info.actionCount < 2) fail(`/${code}/ has ${info.actionCount} action buttons`);
      if (info.inlineStyles > 0) fail(`/${code}/ has ${info.inlineStyles} inline style attributes`);
      if (!info.headingFocused) fail(`/${code}/ heading is not focused on load`);
      if ((code === '404' || code === '4xx') && !info.primaryHref?.startsWith('/')) {
        fail(`/${code}/ primary escapes the site: ${info.primaryHref}`);
      }
      if (code === '500' || code === '502' || code === '503' || code === '504' || code === '5xx') {
        if (info.primaryHref !== '') fail(`/${code}/ retry action href: "${info.primaryHref}"`);
        if (!/try again/i.test(info.primaryLabel)) fail(`/${code}/ retry label: ${info.primaryLabel}`);
      }
      info.links.forEach((href) => {
        if (href) internalLinks.add(href);
      });
    }
    if (pageErrors.length) fail(`error pages console: ${pageErrors.slice(0, 4).join(' | ')}`);
    for (const href of internalLinks) {
      const response = await fetch(`${BASE}${href}`);
      if (!response.ok) fail(`error page link ${href} -> ${response.status}`);
    }
    ok(`${ERROR_CODES.length} error pages render (noindex, one h1, focused, no inline styles, ${internalLinks.size} links resolve)`);

    /* Headers: error pages are never cached and are marked noindex at HTTP level. */
    for (const pathname of ['/500/', '/4xx/', '/404.html']) {
      const response = await fetch(`${BASE}${pathname}`);
      const cache = response.headers.get('cache-control') ?? '';
      const robots = response.headers.get('x-robots-tag') ?? '';
      if (!cache.includes('no-store')) fail(`${pathname} cache-control: ${cache}`);
      if (!robots.includes('noindex')) fail(`${pathname} x-robots-tag: ${robots}`);
    }
    ok('error page headers: no-store and X-Robots-Tag noindex');

    /* The unknown-address 404 that Cloudflare Pages serves from dist/404.html. */
    const missing = '/this-address-does-not-exist-7f3a/';
    const notFound = await page.goto(`${BASE}${missing}`, { waitUntil: 'networkidle0' });
    if (notFound?.status() !== 404) fail(`missing address returned ${notFound?.status()}`);
    const nf = await page.evaluate(() => ({
      h1: document.querySelector('h1')?.textContent?.trim() ?? '',
      robots: document.querySelector('meta[name="robots"]')?.getAttribute('content') ?? '',
      path: document.querySelector('[data-error-path]')?.textContent?.trim() ?? '',
      time: document.querySelector('[data-error-time]')?.textContent?.trim() ?? '',
      timeAttr: document.querySelector('[data-error-time]')?.getAttribute('datetime') ?? '',
      formAction: document.querySelector('main form[role="search"]')?.getAttribute('action') ?? '',
      formMethod: (document.querySelector('main form[role="search"]')?.getAttribute('method') ?? '').toLowerCase(),
      formField: document.querySelector('main form[role="search"] input[name="q"]')?.getAttribute('name') ?? '',
      copyHidden: document.querySelector('[data-error-copy]')?.hasAttribute('hidden') ?? true,
      report: document.querySelector('[data-error-report]')?.getAttribute('href') ?? '',
    }));
    if (!/this page is not here/i.test(nf.h1)) fail(`404 h1: ${nf.h1}`);
    if (!nf.robots.includes('noindex')) fail(`404 robots: ${nf.robots}`);
    if (nf.path !== missing) fail(`404 diagnostics address: ${nf.path} (wanted ${missing})`);
    if (!/\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2} UTC/.test(nf.time)) fail(`404 diagnostics time: ${nf.time}`);
    if (!nf.timeAttr.startsWith('20')) fail(`404 diagnostics datetime: ${nf.timeAttr}`);
    if (nf.formAction !== '/games/' || nf.formMethod !== 'get' || nf.formField !== 'q') {
      fail(`404 search form: action=${nf.formAction} method=${nf.formMethod} field=${nf.formField}`);
    }
    if (nf.copyHidden) fail('404 copy-details button is hidden with JavaScript on');
    if (!nf.report.includes('mailto:support@ceptile.com') || !nf.report.includes('404')) {
      fail(`404 report link: ${nf.report}`);
    }
    await page.screenshot({ path: path.join(OUT, '404-desktop.png') });
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
    await page.goto(`${BASE}${missing}`, { waitUntil: 'networkidle0' });
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    if (mobileOverflow > 1) fail(`404 overflows a 390px viewport by ${mobileOverflow}px`);
    await page.screenshot({ path: path.join(OUT, '404-mobile.png') });
    await page.setViewport({ width: 1280, height: 900 });

    /* A missing address without a trailing slash gets the same branded 404. */
    const noSlash = await fetch(`${BASE}${missing.replace(/\/$/, '')}`);
    const noSlashBody = await noSlash.text();
    if (noSlash.status !== 404) fail(`slash-less missing address returned ${noSlash.status}`);
    if (!noSlashBody.includes('This page is not here')) {
      fail('slash-less missing address did not return the branded 404 page');
    }

    /* The 404 search box actually finds the game. */
    await page.goto(`${BASE}/games/?q=planet`, { waitUntil: 'networkidle0' });
    const searchHit = await page.evaluate(() => ({
      visible: [...document.querySelectorAll('[data-game-card]')].filter((card) => !card.hidden).length,
      count: document.querySelector('[data-catalog-count]')?.textContent ?? '',
    }));
    if (searchHit.visible !== 1) fail(`404 search -> /games/?q=planet showed ${searchHit.visible} cards`);
    ok('404: real 404 status, diagnostics filled from the address, search, copy and report ready');

    /* Generic templates name the exact status from ?code=. */
    await page.goto(`${BASE}/4xx/?code=415`, { waitUntil: 'networkidle0' });
    const generic4 = await page.evaluate(
      () => document.querySelector('[data-error-status]')?.textContent?.trim() ?? '',
    );
    if (generic4 !== 'HTTP 415 · Unsupported Media Type') fail(`/4xx/?code=415 -> ${generic4}`);
    await page.goto(`${BASE}/5xx/?code=507`, { waitUntil: 'networkidle0' });
    const generic5 = await page.evaluate(
      () => document.querySelector('[data-error-status]')?.textContent?.trim() ?? '',
    );
    if (generic5 !== 'HTTP 507 · Insufficient Storage') fail(`/5xx/?code=507 -> ${generic5}`);
    await page.goto(`${BASE}/4xx/?code=abc`, { waitUntil: 'networkidle0' });
    const genericBad = await page.evaluate(
      () => document.querySelector('[data-error-status]')?.textContent?.trim() ?? '',
    );
    if (!genericBad.startsWith('HTTP 4xx')) fail(`/4xx/?code=abc -> ${genericBad}`);
    ok('generic 4xx/5xx templates resolve ?code= to the standard status name');

    /* Copy details + retry reload on a 500. */
    try {
      await page.browserContext().setPermission(
        BASE,
        { permission: 'clipboard-read', state: 'granted' },
        { permission: 'clipboard-write', state: 'granted' },
      );
    } catch {
      /* Permission override is best-effort; the label check below still runs. */
    }
    await page.goto(`${BASE}/500/`, { waitUntil: 'networkidle0' });
    await page.click('[data-error-copy]');
    await page.waitForFunction(() => {
      const label = document.querySelector('[data-error-copy-text]')?.textContent ?? '';
      return label === 'Copied' || label === 'Copy failed';
    });
    const copied = await page.evaluate(async () => {
      const label = document.querySelector('[data-error-copy-text]')?.textContent ?? '';
      let text = '';
      try {
        text = await navigator.clipboard.readText();
      } catch {
        text = '';
      }
      return { label, text };
    });
    if (copied.label !== 'Copied') fail(`copy details label: ${copied.label}`);
    if (!copied.text.includes('Status: HTTP 500') || !copied.text.includes('/500/')) {
      fail(`copy details text: ${copied.text.replace(/\n/g, ' | ').slice(0, 160)}`);
    }

    await page.evaluate(() => {
      window.__beforeReload = true;
    });
    await Promise.all([
      page.waitForNavigation({ waitUntil: 'domcontentloaded' }),
      page.click('[data-error-retry]'),
    ]);
    const reloaded = await page.evaluate(() => typeof window.__beforeReload === 'undefined');
    if (!reloaded) fail('"Try again" did not reload the page');
    await page.close();
    ok('error page tools: copy details reaches the clipboard, "Try again" reloads');

    /* Cloudflare edge assets: self-contained, tokens, headers, size. */
    const EDGE = [
      ['5xx.html', '::CLOUDFLARE_ERROR_500S_BOX::'],
      ['1000s.html', '::CLOUDFLARE_ERROR_1000S_BOX::'],
      ['blocked.html', '::RAY_ID::'],
      ['challenge.html', '::CF_WIDGET_BOX::'],
      ['rule-error.html', '::RAY_ID::'],
    ];
    for (const [file, token] of EDGE) {
      const response = await fetch(`${BASE}/cloudflare/${file}`);
      const html = await response.text();
      if (response.status !== 200) fail(`/cloudflare/${file} -> ${response.status}`);
      if (!html.includes('<head>') || !html.includes('</head>')) fail(`/cloudflare/${file} lacks <head>`);
      if (!html.includes(token)) fail(`/cloudflare/${file} missing token ${token}`);
      if (!html.includes('noindex')) fail(`/cloudflare/${file} missing noindex`);
      if (/<script|<link|<img|@import|url\(/i.test(html)) fail(`/cloudflare/${file} references external resources`);
      if (/<meta[^>]+name=["']referrer/i.test(html)) fail(`/cloudflare/${file} has a referrer meta tag`);
      if (Buffer.byteLength(html) > 1_500_000) fail(`/cloudflare/${file} exceeds 1.5 MB`);
      const robots = response.headers.get('x-robots-tag') ?? '';
      const csp = response.headers.get('content-security-policy') ?? '';
      if (!robots.includes('noindex')) fail(`/cloudflare/${file} x-robots-tag: ${robots}`);
      if (!csp.includes("style-src 'unsafe-inline'")) fail(`/cloudflare/${file} CSP: ${csp}`);
    }
    const robotsTxt = await (await fetch(`${BASE}/robots.txt`)).text();
    if (!robotsTxt.includes('Disallow: /cloudflare/')) fail('robots.txt does not disallow /cloudflare/');
    ok(`${EDGE.length} Cloudflare edge error assets: self-contained, token-bearing, noindex, < 1.5 MB`);

    /* Client fault surface: uncaught errors, rejections and offline state. */
    const live = await browser.newPage();
    await live.goto(`${BASE}/`, { waitUntil: 'networkidle0' });
    await live.evaluate(() => {
      window.dispatchEvent(new ErrorEvent('error', { message: 'Simulated script failure' }));
    });
    await live.waitForSelector('[data-toast-region] .toast[role="alert"]');
    const fault = await live.evaluate(() => {
      const toasts = document.querySelectorAll('[data-toast-region] .toast');
      const first = toasts[0];
      return {
        count: toasts.length,
        text: first?.querySelector('.toast-text')?.textContent ?? '',
        reload: Boolean(first?.querySelector('a[href=""]')),
      };
    });
    if (fault.count !== 1) fail(`fault toast count ${fault.count}`);
    if (!/Reloading usually fixes it/.test(fault.text)) fail(`fault toast text: ${fault.text}`);
    if (!fault.reload) fail('fault toast has no Reload link');
    await live.evaluate(() => {
      window.dispatchEvent(new ErrorEvent('error', { message: 'Second failure' }));
      window.dispatchEvent(new ErrorEvent('error', { message: 'Third failure' }));
    });
    const stillOne = await live.evaluate(
      () => document.querySelectorAll('[data-toast-region] .toast').length,
    );
    if (stillOne !== 1) fail(`fault toast repeated: ${stillOne} toasts`);
    await live.click('.toast .btn[title="Dismiss this message"]');
    const dismissed = await live.evaluate(
      () => document.querySelectorAll('[data-toast-region] .toast').length,
    );
    if (dismissed !== 0) fail('fault toast did not dismiss');
    await live.screenshot({ path: path.join(OUT, 'fault-toast.png') });
    await live.close();

    const rejection = await browser.newPage();
    await rejection.goto(`${BASE}/about/`, { waitUntil: 'networkidle0' });
    await rejection.evaluate(() => {
      // Headless Chrome with CDP attached reports rejections as page errors
      // without raising the DOM event, so raise the same event the browser fires.
      window.dispatchEvent(
        new PromiseRejectionEvent('unhandledrejection', {
          promise: Promise.resolve(),
          reason: new Error('Simulated rejection'),
          cancelable: true,
        }),
      );
    });
    await rejection.waitForSelector('[data-toast-region] .toast[role="alert"]');
    await rejection.close();

    const offline = await browser.newPage();
    await offline.goto(`${BASE}/games/`, { waitUntil: 'networkidle0' });
    await offline.setOfflineMode(true);
    await offline.waitForSelector('[data-offline-notice]');
    const offlineText = await offline.evaluate(
      () => document.querySelector('[data-offline-notice]')?.textContent ?? '',
    );
    if (!/offline/i.test(offlineText)) fail(`offline notice text: ${offlineText}`);
    await offline.setOfflineMode(false);
    await offline.waitForFunction(() => !document.querySelector('[data-offline-notice]'));
    await offline.close();
    ok('client fault surface: uncaught errors, rejected promises, dismiss and the offline notice');
  }

  /* --------------------- every internal link resolves --------------------- */
  {
    const page = await browser.newPage();
    const links = new Set();
    const anchors = [];
    for (const target of PAGES) {
      await page.goto(`${BASE}${target.path}`, { waitUntil: 'domcontentloaded' });
      const found = await page.evaluate(() => ({
        links: [...document.querySelectorAll('a[href]')]
          .map((a) => a.getAttribute('href'))
          .filter((href) => href && (href.startsWith('/') || href.startsWith('#'))),
        ids: [...document.querySelectorAll('[id]')].map((el) => el.id),
      }));
      found.links.forEach((href) => links.add(href));
      found.links
        .filter((href) => href.startsWith('#'))
        .forEach((href) => anchors.push({ page: target.path, id: href.slice(1), ids: found.ids }));
    }
    const broken = [];
    for (const href of links) {
      if (href.startsWith('#')) continue;
      const response = await fetch(`${BASE}${href}`);
      if (!response.ok) broken.push(`${href} -> ${response.status}`);
    }
    for (const anchor of anchors) {
      if (!anchor.ids.includes(anchor.id) && anchor.id !== 'top') {
        broken.push(`${anchor.page}#${anchor.id} (anchor missing)`);
      }
    }
    if (broken.length) fail(`broken links: ${broken.join(', ')}`);
    await page.close();
    ok(`${links.size} internal links and ${anchors.length} anchors resolve`);
  }

  /* ---------------- Ceptile parent + sister-product backlinks ------------ */
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 900 });
    const SUITE = [
      'https://ceptile.com/',
      'https://chat.ceptile.com/',
      'https://aidetector.ceptile.com/',
      'https://webpage.ceptile.com/',
      'https://decodeword.ceptile.com/',
    ];
    const suitePages = [
      '/',
      '/about/',
      '/contact/',
      '/updates/',
      '/games/planet/',
      '/free-online-games/',
      '/best-free-online-games/',
      '/browser-games/',
      '/no-download-games/',
      '/online-games-for-pc/',
      '/games-for-kids/',
    ];
    const allPages = [...PAGES.map((item) => item.path), '/404/'];

    for (const path of allPages) {
      await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle0' });
      const info = await page.evaluate(() => {
        const linksOf = (root) =>
          [...root.querySelectorAll('a[href]')].map((a) => ({
            href: a.getAttribute('href') ?? '',
            rel: a.getAttribute('rel') ?? '',
            target: a.getAttribute('target') ?? '',
          }));
        const header = document.querySelector('header');
        const footer = document.querySelector('footer');
        const main = document.querySelector('main');
        const externalCeptile = (root) =>
          [...root.querySelectorAll('a[href^="https://"]')]
            .map((a) => a.getAttribute('href'))
            .filter((href) => href && href.includes('ceptile.com'));
        const all = linksOf(document);
        const mainLinks = linksOf(main);
        return {
          headerCeptile: externalCeptile(header),
          footerCeptile: externalCeptile(footer),
          mainCeptile: externalCeptile(main),
          mainSuite: [...new Set(mainLinks.map((l) => l.href))].filter(
            (href) => href.startsWith('https://') && href.includes('ceptile.com'),
          ),
          nofollowExternal: all.filter(
            (l) =>
              l.href.startsWith('http') &&
              !l.href.includes('games.ceptile.com') &&
              (l.rel.includes('nofollow') || l.rel.includes('sponsored')),
          ),
          badBlank: all.filter((l) => l.target === '_blank' && !l.rel.includes('noopener')),
          ceptileButtonsWithoutLogo: [...document.querySelectorAll('a[data-ceptile-link]')].filter(
            (link) => !link.querySelector('img.ceptile-ai-logo'),
          ).length,
          gamesLogoInBrand:
            Boolean(
              document.querySelector('header a[aria-label="Ceptile Games home"] use[href="#ceptile-games-logo"]'),
            ) &&
            Boolean(
              document.querySelector('footer a[aria-label="Ceptile Games home"] use[href="#ceptile-games-logo"]'),
            ),
          logoSprite: Boolean(document.querySelector('symbol#ceptile-games-logo')),
        };
      });

      if (info.ceptileButtonsWithoutLogo > 0) {
        fail(
          `Ceptile: ${path} has ${info.ceptileButtonsWithoutLogo} Go to Ceptile button(s) without the Ceptile AI logo`,
        );
      }
      if (!info.logoSprite) {
        fail(`Ceptile: ${path} is missing the Ceptile Games logo sprite (symbol#ceptile-games-logo)`);
      }
      if (!info.gamesLogoInBrand) {
        fail(`Ceptile: ${path} header/footer brand does not use the Ceptile Games gamepad logo`);
      }

      if (!info.headerCeptile.includes('https://ceptile.com/')) {
        fail(`Ceptile: header has no Go to Ceptile link on ${path}`);
      }
      if (!info.footerCeptile.includes('https://ceptile.com/')) {
        fail(`Ceptile: footer has no Go to Ceptile link on ${path}`);
      }
      if (!info.mainCeptile.includes('https://ceptile.com/')) {
        fail(`Ceptile: main content has no do-follow link to ceptile.com on ${path}`);
      }
      if (info.nofollowExternal.length) {
        fail(
          `Ceptile: nofollow/sponsored external link on ${path}: ${JSON.stringify(info.nofollowExternal.slice(0, 2))}`,
        );
      }
      if (info.badBlank.length) fail(`Ceptile: target=_blank without noopener on ${path}`);
      if (suitePages.includes(path)) {
        for (const url of SUITE) {
          if (!info.mainSuite.includes(url)) {
            fail(`Ceptile: main content of ${path} is missing a link to ${url}`);
          }
        }
      }
      ok(`Ceptile links ${path}: header ✓, footer ✓, main ${info.mainSuite.length} links`);
    }
    await page.close();
  }

  /* --------------------------- header layout sizes ------------------------ */
  {
    // Isolated context so earlier tests' localStorage (theme, text size) cannot leak in.
    const context = await browser.createBrowserContext();
    const page = await context.newPage();
    const measure = () =>
      page.evaluate(() => {
        const header = document.querySelector('header');
        const inner = header.querySelector('.wrap');
        const nav = header.querySelector('nav[aria-label="Main"]');
        const logo = header.querySelector('a[aria-label="Ceptile Games home"]');
        const controls = inner.lastElementChild;
        const r = (el) => (el ? el.getBoundingClientRect() : null);
        const navRect = r(nav);
        const controlsRect = r(controls);
        const logoRect = r(logo);
        const navVisible = Boolean(nav && getComputedStyle(nav).display !== 'none');
        const ceptile = header.querySelector('a[data-ceptile-link]');
        const intersects = (a, b) =>
          Boolean(
            a &&
              b &&
              a.left < b.right - 1 &&
              b.left < a.right - 1 &&
              a.top < b.bottom - 1 &&
              b.top < a.bottom - 1,
          );
        return {
          docOverflow: document.documentElement.scrollWidth - window.innerWidth,
          headerOverflow: inner.scrollWidth - inner.clientWidth,
          overlapNavControls: navVisible && intersects(navRect, controlsRect),
          overlapLogoNav: navVisible && intersects(logoRect, navRect),
          height: Math.round(header.getBoundingClientRect().height),
          ceptileVisible: Boolean(
            ceptile &&
              ceptile.getBoundingClientRect().width > 0 &&
              ceptile.getBoundingClientRect().height > 0,
          ),
        };
      });

    for (const width of [768, 900, 1024, 1280, 1440]) {
      await page.setViewport({ width, height: 800 });
      await page.goto(`${BASE}/`, { waitUntil: 'networkidle0' });
      const info = await measure();
      if (info.docOverflow > 1) fail(`header @${width}: page overflow ${info.docOverflow}px`);
      if (info.headerOverflow > 1) fail(`header @${width}: header overflow ${info.headerOverflow}px`);
      if (info.overlapNavControls) fail(`header @${width}: nav overlaps the right-hand controls`);
      if (info.overlapLogoNav) fail(`header @${width}: logo overlaps the nav`);
      if (info.height > 72) fail(`header @${width}: height ${info.height}px (wrapping?)`);
      if (width >= 1024 && !info.ceptileVisible) {
        fail(`header @${width}: Go to Ceptile button not visible`);
      }
    }

    // Largest text size (137.5%): the header may wrap taller, but nothing may overflow.
    await page.setViewport({ width: 1024, height: 800 });
    await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      window.localStorage.setItem(
        'ceptile-games:settings',
        JSON.stringify({ theme: 'dark', size: 4, motion: 'system' }),
      );
    });
    await page.reload({ waitUntil: 'networkidle0' });
    const big = await measure();
    if (big.docOverflow > 1) fail(`header @1024 size 4: page overflow ${big.docOverflow}px`);
    if (big.headerOverflow > 1) fail(`header @1024 size 4: header overflow ${big.headerOverflow}px`);
    if (big.overlapNavControls) fail('header @1024 size 4: nav overlaps controls');

    await context.close();
    ok('header fits at 768, 900, 1024, 1280 and 1440px, is visible with Go to Ceptile at lg+, and wraps safely at 137.5% text');
  }

  /* -------------------- competitor-parity site features ------------------- */
  {
    const context = await browser.createBrowserContext();
    const page = await context.newPage();
    await page.setViewport({ width: 1280, height: 900 });
    const errors = [];
    page.on('console', (message) => {
      if (message.type() === 'error' || message.type() === 'warning') {
        if (!isAdNoise(message.text())) errors.push(`${message.type()}: ${message.text()}`);
      }
    });
    page.on('pageerror', (error) => { if (!isAdNoise(error.message)) errors.push(`pageerror: ${error.message}`); });

    /* -------- screenshot gallery (native dialog lightbox) -------- */
    await page.goto(`${BASE}/games/planet/`, { waitUntil: 'networkidle0' });
    const galleryInfo = await page.evaluate(() => {
      const dialog = document.querySelector('[data-gallery-dialog]');
      return {
        thumbs: document.querySelectorAll('[data-gallery-open]').length,
        slides: document.querySelectorAll('[data-gallery-slide]').length,
        isDialog: dialog instanceof HTMLDialogElement,
        broken: [...document.querySelectorAll('#screenshots .gallery-thumb img')].filter(
          (image) => !(image.complete && image.naturalWidth > 0),
        ).length,
      };
    });
    if (galleryInfo.thumbs < 2 || galleryInfo.slides !== galleryInfo.thumbs) {
      fail(`gallery: ${JSON.stringify(galleryInfo)}`);
    }
    if (!galleryInfo.isDialog) fail('gallery: viewer is not a native <dialog>');
    if (galleryInfo.broken > 0) fail(`gallery: ${galleryInfo.broken} screenshot images not loaded`);

    await page.click('[data-gallery-open="1"]');
    await page
      .waitForFunction(
        () => {
          const slide = [...document.querySelectorAll('[data-gallery-slide]')].find(
            (item) => !item.hidden,
          );
          const image = slide?.querySelector('img');
          return Boolean(image && image.complete && image.naturalWidth > 0);
        },
        { timeout: 6000 },
      )
      .catch(() => {});
    const slideLoaded = await page.evaluate(() => {
      const slide = [...document.querySelectorAll('[data-gallery-slide]')].find(
        (item) => !item.hidden,
      );
      const image = slide?.querySelector('img');
      return Boolean(image && image.complete && image.naturalWidth > 0);
    });
    if (!slideLoaded) fail('gallery: opened screenshot did not load');
    await new Promise((r) => setTimeout(r, 120));
    const openState = () =>
      page.evaluate(() => ({
        open: document.querySelector('[data-gallery-dialog]')?.hasAttribute('open'),
        count: document.querySelector('[data-gallery-count]')?.textContent?.trim(),
        visible: [...document.querySelectorAll('[data-gallery-slide]')]
          .filter((slide) => !slide.hidden)
          .map((slide) => slide.dataset.gallerySlide)
          .join(','),
      }));
    let g = await openState();
    if (!g.open || g.count !== '2 / 2' || g.visible !== '1') {
      fail(`gallery open: ${JSON.stringify(g)}`);
    }
    await page.click('[data-gallery-next]');
    g = await openState();
    if (g.count !== '1 / 2' || g.visible !== '0') fail(`gallery next wrap: ${JSON.stringify(g)}`);
    await page.keyboard.press('ArrowRight');
    g = await openState();
    if (g.count !== '2 / 2') fail(`gallery arrow key: ${g.count}`);
    await page.keyboard.press('Escape');
    await new Promise((r) => setTimeout(r, 120));
    g = await openState();
    if (g.open) fail('gallery did not close on Escape');
    ok(`gallery: ${galleryInfo.thumbs} screenshots in a native dialog — opens, wraps, arrow keys, Escape`);

    /* -------- real gameplay screenshots used as the game imagery -------- */
    const shotCheck = await page.evaluate(() => {
      const srcs = [...document.querySelectorAll('main img')].map(
        (image) => image.getAttribute('src') ?? '',
      );
      const hero = document.querySelector('main section img');
      return {
        hero: hero?.getAttribute('src') ?? '',
        shots: srcs.filter((src) => src.includes('planet-shot')).length,
        keyart: srcs.filter((src) => src.includes('planet-cover')).length,
        og: document.querySelector('meta[property="og:image"]')?.content ?? '',
        gamesLogoUses: document.querySelectorAll('svg use[href="#ceptile-games-logo"]').length,
        aiLogos: document.querySelectorAll('img.ceptile-ai-logo').length,
      };
    });
    if (shotCheck.shots < 2 || shotCheck.keyart > 0) {
      fail(`real screenshots: ${JSON.stringify(shotCheck)}`);
    }
    if (!shotCheck.hero.includes('planet-shot')) {
      fail(`game cover/hero is not a real screenshot: ${shotCheck.hero}`);
    }
    if (!shotCheck.og.endsWith('/og/planet.jpg')) fail('og:image is not the gameplay social card');
    if (shotCheck.gamesLogoUses < 2) {
      fail(`Ceptile Games logo <use> count too low: ${shotCheck.gamesLogoUses}`);
    }
    if (shotCheck.aiLogos < 6) fail(`Ceptile AI logo images too few: ${shotCheck.aiLogos}`);
    ok(
      `real gameplay screenshots used for cover, gallery and social card; Ceptile Games logo ${shotCheck.gamesLogoUses}× via <use>, Ceptile AI logo ${shotCheck.aiLogos} <img>`,
    );

    /* -------- save to My games, Saved filter, sort, "/" and random -------- */
    await page.goto(`${BASE}/games/`, { waitUntil: 'networkidle0' });
    await page.click('[data-save-game]');
    let saved = await page.evaluate(() => ({
      stored: window.localStorage.getItem('ceptile-games:saved') ?? '',
      pressed: document.querySelector('[data-save-game]')?.getAttribute('aria-pressed'),
      count: document.querySelector('[data-saved-count]')?.textContent?.trim(),
    }));
    if (!saved.stored.includes('planet') || saved.pressed !== 'true' || saved.count !== '(1)') {
      fail(`save game: ${JSON.stringify(saved)}`);
    }

    await page.click('[data-filter-saved]');
    let filtered = await page.evaluate(() => ({
      pressed: document.querySelector('[data-filter-saved]')?.getAttribute('aria-pressed'),
      visible: [...document.querySelectorAll('[data-game-card]')].filter((c) => !c.hidden).length,
    }));
    if (filtered.pressed !== 'true' || filtered.visible !== 1) {
      fail(`saved filter: ${JSON.stringify(filtered)}`);
    }

    await page.reload({ waitUntil: 'networkidle0' });
    const persisted = await page.evaluate(() =>
      document.querySelector('[data-save-game]')?.getAttribute('aria-pressed'),
    );
    if (persisted !== 'true') fail('saved state did not survive a reload');

    await page.click('[data-filter-saved]');
    await page.click('[data-save-game]');
    await new Promise((r) => setTimeout(r, 120));
    const emptied = await page.evaluate(() => ({
      stored: window.localStorage.getItem('ceptile-games:saved') ?? '',
      emptyVisible: !document.querySelector('[data-catalog-empty]')?.hidden,
      count: document.querySelector('[data-saved-count]')?.textContent?.trim(),
    }));
    if (emptied.stored.includes('planet') || !emptied.emptyVisible || emptied.count !== '(0)') {
      fail(`unsave + empty state: ${JSON.stringify(emptied)}`);
    }

    await page.select('[data-catalog-sort]', 'updated');
    const sortUrl = await page.evaluate(() => window.location.search);
    if (!sortUrl.includes('sort=updated')) fail(`"Recently updated" sort not in URL: ${sortUrl}`);

    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    });
    await page.keyboard.press('/');
    const focusedId = await page.evaluate(() => document.activeElement?.id ?? '');
    if (focusedId !== 'catalog-search') fail(`"/" shortcut focused "${focusedId}" instead of the search box`);

    await Promise.all([
      page.waitForNavigation({ waitUntil: 'networkidle0' }),
      page.click('[data-random-game]'),
    ]);
    if (!page.url().endsWith('/games/planet/')) fail(`Surprise me went to ${page.url()}`);
    ok('save/unsave + Saved filter + persistence + empty state, "Recently updated" sort, "/" shortcut, Surprise me');

    /* -------- continue playing strip on the home page -------- */
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle0' });
    const hiddenAtStart = await page.evaluate(() =>
      document.querySelector('[data-recent-section]')?.classList.contains('hidden'),
    );
    if (!hiddenAtStart) fail('continue playing strip is visible before any game was opened');

    await page.evaluate(() => {
      const link = document.querySelector('main [data-play-game]');
      link.addEventListener('click', (event) => event.preventDefault(), {
        capture: true,
        once: true,
      });
      link.click();
    });
    await new Promise((r) => setTimeout(r, 150));
    const recent = await page.evaluate(() => ({
      visible: !document.querySelector('[data-recent-section]')?.classList.contains('hidden'),
      text: document.querySelector('[data-recent-list]')?.textContent ?? '',
      href: document.querySelector('[data-recent-list] a')?.getAttribute('href'),
    }));
    if (!recent.visible || !recent.text.includes('Planet') || recent.href !== '/games/planet/') {
      fail(`continue playing strip: ${JSON.stringify(recent)}`);
    }

    await page.reload({ waitUntil: 'networkidle0' });
    const recentPersisted = await page.evaluate(() => ({
      visible: !document.querySelector('[data-recent-section]')?.classList.contains('hidden'),
      badge: !document.querySelector('[data-played-badge]')?.classList.contains('hidden'),
    }));
    if (!recentPersisted.visible || !recentPersisted.badge) {
      fail(`continue playing / played badge did not persist: ${JSON.stringify(recentPersisted)}`);
    }
    ok('continue playing strip and "Played before" badge appear and persist');

    if (errors.length) fail(`feature tests console errors: ${errors.join(' | ')}`);
    await context.close();
  }

  /* ------------------------------ FAQ system ------------------------------ */
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    const faqPages = [
      { path: '/', min: 12 },
      { path: '/faq/', min: 60 },
      { path: '/games/planet/', min: 15 },
      { path: '/free-online-games/', min: 8 },
      { path: '/best-free-online-games/', min: 8 },
      { path: '/browser-games/', min: 8 },
      { path: '/no-download-games/', min: 8 },
      { path: '/online-games-for-pc/', min: 8 },
      { path: '/games-for-kids/', min: 8 },
      { path: '/games/', min: 8 },
      { path: '/about/', min: 6 },
      { path: '/contact/', min: 5 },
      { path: '/updates/', min: 4 },
    ];
    let total = 0;

    for (const target of faqPages) {
      await page.goto(`${BASE}${target.path}`, { waitUntil: 'networkidle0' });
      const info = await page.evaluate(() => {
        const norm = (text) => String(text).replace(/\s+/g, ' ').trim();
        // textContent, not innerText: closed <details> answers are not rendered.
        const visible = [...document.querySelectorAll('main details')]
          .filter((d) => d.querySelector('summary') && d.querySelector('p'))
          .map((d) => ({
            q: norm(d.querySelector('summary').textContent),
            a: norm(
              [...d.querySelectorAll('p')]
                .map((p) => p.textContent)
                .join(' '),
            ),
          }));

        const faqNodes = [];
        for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
          try {
            const data = JSON.parse(script.textContent || '{}');
            for (const node of data['@graph'] ?? []) {
              if (node['@type'] === 'FAQPage') faqNodes.push(node);
            }
          } catch {}
        }
        const schema = faqNodes.flatMap((node) =>
          (node.mainEntity ?? []).map((entry) => ({
            q: norm(entry.name ?? ''),
            a: norm(entry.acceptedAnswer?.text ?? ''),
          })),
        );

        return {
          visible,
          schema,
          faqNodeCount: faqNodes.length,
          linksToHub: [...document.querySelectorAll('main a[href="/faq/"]')].length,
        };
      });

      if (info.faqNodeCount !== 1) {
        fail(`FAQ ${target.path}: expected exactly 1 FAQPage node, found ${info.faqNodeCount}`);
      }
      if (info.visible.length < target.min) {
        fail(`FAQ ${target.path}: ${info.visible.length} visible questions (need ${target.min})`);
      }
      if (info.schema.length !== info.visible.length) {
        fail(
          `FAQ ${target.path}: JSON-LD has ${info.schema.length} questions but the page shows ${info.visible.length}`,
        );
      }
      if (target.path !== '/faq/' && info.linksToHub === 0) {
        fail(`FAQ ${target.path}: no link to the /faq/ hub`);
      }

      const seen = new Set();
      for (const item of info.visible) {
        if (item.q.length < 8) fail(`FAQ ${target.path}: question too short: "${item.q}"`);
        if (item.a.length < 40) {
          fail(`FAQ ${target.path}: answer too short for "${item.q}" (${item.a.length} chars)`);
        }
        if (seen.has(item.q)) fail(`FAQ ${target.path}: duplicate question "${item.q}"`);
        seen.add(item.q);
        const match = info.schema.find((entry) => entry.q === item.q);
        if (!match) {
          fail(`FAQ ${target.path}: FAQPage schema is missing "${item.q.slice(0, 60)}"`);
        } else if (match.a !== item.a) {
          fail(`FAQ ${target.path}: schema answer differs from the visible answer for "${item.q.slice(0, 50)}"`);
        }
      }
      for (const entry of info.schema) {
        if (!seen.has(entry.q)) {
          fail(`FAQ ${target.path}: schema question not visible on the page "${entry.q.slice(0, 60)}"`);
        }
      }

      total += info.visible.length;
      ok(`FAQ ${target.path}: ${info.visible.length} visible Q&A, FAQPage JSON-LD matches exactly`);
    }

    if (total < 120) fail(`FAQ system: only ${total} questions across the site (want 120+)`);
    ok(`FAQ system total: ${total} questions across ${faqPages.length} pages`);
    await page.close();
  }

  /* ------------------------ legal & company pages ------------------------- */
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 900 });
    const checks = [
      {
        path: '/privacy/',
        must: [
          'Google AdSense',
          'ceptile-games:settings',
          'ceptile-games:played',
          'ceptile-games:saved',
          'Cloudflare',
          'Effective date',
          'Version 1.2',
          'Your privacy rights',
          'Children’s privacy',
          'Changes to this policy',
          'We do not sell personal information',
          'Contact us',
        ],
      },
      {
        path: '/terms/',
        must: [
          'Acceptance of these terms',
          'Intellectual property and trademarks',
          'No warranty and availability',
          'Limitation of liability',
          'Governing law and disputes',
          'Changes to these Terms',
          'Contact',
        ],
      },
      {
        path: '/about/',
        must: ['What Ceptile Games is', 'How we build', 'How we are funded', 'Shaurya Agarwal', 'Part of Ceptile'],
      },
      {
        path: '/contact/',
        must: ['support@ceptile.com', 'security.txt', 'Privacy Policy', 'There is no contact form'],
      },
    ];

    for (const item of checks) {
      await page.goto(`${BASE}${item.path}`, { waitUntil: 'networkidle0' });
      const flat = await page.evaluate(() => (document.body.textContent ?? '').toLowerCase());
      for (const needle of item.must) {
        if (!flat.includes(needle.toLowerCase())) {
          fail(`legal/company page ${item.path}: missing "${needle}"`);
        }
      }
      ok(`legal/company page ${item.path}: ${item.must.length} required sections/phrases present`);
    }
    await page.close();
  }

  /* --------------------- target keyword coverage --------------------- */
  {
    /*
     * The 25 requested keywords plus long tails found in Google autocomplete
     * research (docs/SEO.md). Each must appear, naturally phrased, on at least
     * one of its mapped pages (title/description/H1 or <main> text). The
     * regexes accept the grammatical forms the copy actually uses
     * ("online games free of charge", "free online games, no downloads needed").
     */
    const COVERAGE = [
      { kw: 'online games', pages: ['/'], re: /\bonline games\b/i },
      { kw: 'free games', pages: ['/'], re: /\bfree games\b/i },
      { kw: 'free games to play', pages: ['/', '/free-online-games/', '/best-free-online-games/'], re: /free games to play/i },
      { kw: 'free games for kids', pages: ['/', '/games-for-kids/', '/best-free-online-games/'], re: /free games for kids/i },
      { kw: 'free online games', pages: ['/', '/free-online-games/'], re: /free online games/i },
      { kw: 'online games free', pages: ['/', '/free-online-games/'], re: /online games free\b/i },
      { kw: 'best free online games', pages: ['/', '/free-online-games/', '/best-free-online-games/'], re: /best free online games/i },
      { kw: 'play free online games', pages: ['/', '/free-online-games/'], re: /play free online games/i },
      { kw: 'fun online games', pages: ['/', '/free-online-games/', '/faq/'], re: /fun online games/i },
      { kw: 'online games to play', pages: ['/', '/free-online-games/', '/best-free-online-games/'], re: /online games to play/i },
      { kw: 'online games for kids', pages: ['/games-for-kids/'], re: /online games for kids/i },
      { kw: 'best online games', pages: ['/', '/best-free-online-games/'], re: /best online games/i },
      { kw: 'free online games no downloads', pages: ['/', '/no-download-games/'], re: /free online games,? no downloads?\b/i },
      { kw: 'online games for pc', pages: ['/', '/online-games-for-pc/'], re: /online games (?:for pc|with no download)/i },
      { kw: 'free online games for kids no download', pages: ['/games-for-kids/'], re: /free online games for kids,? no download/i },
      { kw: 'browser games', pages: ['/', '/browser-games/'], re: /browser games/i },
      { kw: 'best browser games', pages: ['/', '/browser-games/', '/best-free-online-games/'], re: /best browser games/i },
      { kw: 'web browser games', pages: ['/', '/browser-games/'], re: /web browser games/i },
      { kw: 'fun browser games', pages: ['/', '/browser-games/'], re: /fun browser games/i },
      { kw: 'free browser games', pages: ['/browser-games/'], re: /free browser games/i },
      { kw: 'online browser games', pages: ['/browser-games/'], re: /online browser games/i },
      { kw: 'good browser games', pages: ['/', '/browser-games/', '/best-free-online-games/'], re: /good browser games/i },
      { kw: 'no download games', pages: ['/', '/no-download-games/'], re: /no[- ]download games/i },
      { kw: 'online games no download', pages: ['/no-download-games/'], re: /online games (?:with )?no download/i },
      { kw: 'online games no login', pages: ['/', '/online-games-for-pc/'], re: /online games (?:with )?no log ?in/i },
      { kw: 'free games for pc', pages: ['/online-games-for-pc/', '/free-online-games/'], re: /free games for pc/i },
      { kw: 'free games online', pages: ['/free-online-games/'], re: /free games online/i },
      { kw: 'free games for laptop', pages: ['/online-games-for-pc/'], re: /free games for laptop/i },
      { kw: 'free online games for pc', pages: ['/online-games-for-pc/'], re: /free online games for pc/i },
      { kw: 'free pc games no download', pages: ['/faq/'], re: /free pc games no download/i },
      { kw: 'instant play games', pages: ['/no-download-games/'], re: /instant play games/i },
      { kw: 'online games for kids free', pages: ['/games-for-kids/'], re: /online games for kids free/i },
      { kw: 'games for Chromebook', pages: ['/browser-games/', '/games-for-kids/', '/online-games-for-pc/'], re: /chromebook/i },
    ];

    const page = await browser.newPage();
    const text = new Map();
    const read = async (pathname) => {
      if (text.has(pathname)) return text.get(pathname);
      await page.goto(`${BASE}${pathname}`, { waitUntil: 'networkidle0' });
      const value = await page.evaluate(() => {
        const main = document.querySelector('main');
        return {
          head: `${document.title} ${document.querySelector('meta[name="description"]')?.getAttribute('content') ?? ''} ${document.querySelector('h1')?.textContent ?? ''}`.toLowerCase(),
          body: (main?.textContent ?? '').replace(/\s+/g, ' ').toLowerCase(),
        };
      });
      text.set(pathname, value);
      return value;
    };
    let missing = 0;
    for (const item of COVERAGE) {
      let found = false;
      for (const pathname of item.pages) {
        const value = await read(pathname);
        if (item.re.test(value.head) || item.re.test(value.body)) {
          found = true;
          break;
        }
      }
      if (!found) {
        missing += 1;
        fail(`keyword "${item.kw}" missing from ${item.pages.join(', ')}`);
      }
    }
    await page.close();
    if (missing === 0) {
      ok(
        `${COVERAGE.length} target keywords covered naturally across the home page, catalog, game page and guide pages`,
      );
    }
  }

  /* ------------------------------ on-page SEO ----------------------------- */
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });

    const targets = [
      { path: '/', keywords: ['online games', 'free games', 'free online games'], minWords: 1200, guide: [800, 1200] },
      { path: '/faq/', keywords: ['frequently asked questions', 'free online games'], minWords: 1200 },
      { path: '/press/', keywords: ['press kit'], minWords: 200 },
      { path: '/free-online-games/', keywords: ['free online games'], minWords: 450 },
      { path: '/best-free-online-games/', keywords: ['best free online games', 'best online games'], minWords: 600 },
      { path: '/browser-games/', keywords: ['browser games'], minWords: 450 },
      { path: '/no-download-games/', keywords: ['free online games with no downloads'], minWords: 450 },
      { path: '/online-games-for-pc/', keywords: ['online games for pc', 'free games for pc'], minWords: 600 },
      { path: '/games-for-kids/', keywords: ['free games for kids', 'online games for kids'], minWords: 450 },
      { path: '/games/', keywords: ['online games', 'free'], minWords: 600 },
      { path: '/games/planet/', keywords: ['planet', 'free online'], minWords: 250 },
    ];

    for (const target of targets) {
      await page.goto(`${BASE}${target.path}`, { waitUntil: 'networkidle0' });
      const info = await page.evaluate(() => {
        const wordsOf = (text) => text.trim().split(/\s+/).filter(Boolean).length;
        const main = document.querySelector('main');
        const guide = document.querySelector('[data-seo-guide]');
        const ld = [...document.querySelectorAll('script[type="application/ld+json"]')]
          .map((script) => script.textContent ?? '')
          .join(' ');
        return {
          title: document.title,
          description: document.querySelector('meta[name="description"]')?.content ?? '',
          h1: document.querySelector('h1')?.textContent?.trim() ?? '',
          intro: document.querySelector('main p')?.textContent?.trim() ?? '',
          // textContent counts accordion answers too (closed <details> are not rendered).
          words: wordsOf(main?.textContent ?? ''),
          guideWords: guide ? wordsOf(guide.textContent) : 0,
          canonical: document.querySelector('link[rel="canonical"]')?.href ?? '',
          ogTitle: document.querySelector('meta[property="og:title"]')?.content ?? '',
          ogDescription: document.querySelector('meta[property="og:description"]')?.content ?? '',
          ogImage: document.querySelector('meta[property="og:image"]')?.content ?? '',
          ogImageWidth: document.querySelector('meta[property="og:image:width"]')?.content ?? '',
          ogImageHeight: document.querySelector('meta[property="og:image:height"]')?.content ?? '',
          ogImageAlt: document.querySelector('meta[property="og:image:alt"]')?.content ?? '',
          ogUrl: document.querySelector('meta[property="og:url"]')?.content ?? '',
          ogType: document.querySelector('meta[property="og:type"]')?.content ?? '',
          twitterCard: document.querySelector('meta[name="twitter:card"]')?.content ?? '',
          twitterImage: document.querySelector('meta[name="twitter:image"]')?.content ?? '',
          hreflang: document.querySelectorAll('link[rel="alternate"][hreflang]').length,
          ld,
          mainLinks: [...(main?.querySelectorAll('a[href]') ?? [])].map((a) => a.getAttribute('href')),
        };
      });

      const haystack = `${info.title} ${info.description} ${info.h1} ${info.intro}`.toLowerCase();
      for (const keyword of target.keywords) {
        if (!haystack.includes(keyword.toLowerCase())) {
          fail(`SEO ${target.path}: "${keyword}" missing from title/description/h1/intro`);
        }
      }
      if (info.title.length > 65) fail(`SEO ${target.path}: title ${info.title.length} chars (>65)`);
      if (info.title.length < 25) fail(`SEO ${target.path}: title too short (${info.title.length})`);
      if (info.description.length < 110 || info.description.length > 160) {
        fail(`SEO ${target.path}: description ${info.description.length} chars (want 110-160)`);
      }
      if (info.words < target.minWords) {
        fail(`SEO ${target.path}: ${info.words} words in <main> (need ${target.minWords})`);
      }
      if (target.guide) {
        const [min, max] = target.guide;
        if (info.guideWords < min || info.guideWords > max) {
          fail(`SEO ${target.path}: guide section ${info.guideWords} words (want ${min}-${max})`);
        }
      }
      if (!info.ogTitle || !info.ogDescription || !info.ogImage || !info.ogImageAlt) {
        fail(`SEO ${target.path}: Open Graph tags incomplete`);
      }
      if (info.ogUrl !== info.canonical) fail(`SEO ${target.path}: og:url != canonical`);
      if (!info.ogImageWidth || !info.ogImageHeight) fail(`SEO ${target.path}: og:image size missing`);
      if (info.ogType !== 'website') fail(`SEO ${target.path}: og:type=${info.ogType}`);
      if (info.twitterCard !== 'summary_large_image' || !info.twitterImage) {
        fail(`SEO ${target.path}: twitter card tags incomplete`);
      }
      if (info.hreflang < 2) fail(`SEO ${target.path}: hreflang links missing`);
      if (target.path === '/') {
        const heroLinks = await page.evaluate(() =>
          [...document.querySelectorAll('main section:first-of-type a[href]')].map((a) => a.getAttribute('href')),
        );
        for (const href of ['/about/', '/privacy/', '/terms/', '/contact/']) {
          if (!heroLinks.includes(href)) fail(`SEO /: home hero has no link to ${href}`);
        }
        if (info.guideWords === 0) fail('SEO /: guide section missing');
        if (!info.ld.includes('SearchAction')) fail('SEO /: WebSite SearchAction missing');
        for (const href of [
          '/free-online-games/',
          '/best-free-online-games/',
          '/browser-games/',
          '/no-download-games/',
          '/online-games-for-pc/',
          '/games-for-kids/',
        ]) {
          if (!info.mainLinks.includes(href)) fail(`SEO /: no internal link to ${href} in <main>`);
        }
      }
      if (target.path === '/games/planet/' && !info.ld.includes('VideoGame')) {
        fail('SEO /games/planet/: VideoGame schema missing');
      }
      if (target.path !== '/' && !info.ld.includes('BreadcrumbList')) {
        fail(`SEO ${target.path}: BreadcrumbList schema missing`);
      }
      if (
        [
          '/free-online-games/',
          '/best-free-online-games/',
          '/browser-games/',
          '/no-download-games/',
          '/online-games-for-pc/',
          '/games-for-kids/',
        ].includes(target.path)
      ) {
        if (!info.ld.includes('FAQPage')) fail(`SEO ${target.path}: FAQPage schema missing`);
        if (!info.ld.includes('CollectionPage')) fail(`SEO ${target.path}: CollectionPage schema missing`);
        if (!info.ld.includes('ItemList')) fail(`SEO ${target.path}: ItemList schema missing`);
      }

      ok(
        `SEO ${target.path}: title ${info.title.length}ch, desc ${info.description.length}ch, ${info.words} words${target.guide ? ` (guide ${info.guideWords})` : ''}, hreflang ${info.hreflang}`,
      );
    }
    await page.close();
  }

  /* ---------------------------- Google AdSense ---------------------------- */
  {
    const homeHtml = await (await fetch(`${BASE}/`)).text();
    if (!homeHtml.includes('ca-pub-1307106797085034')) fail('AdSense client ID missing from home');
    if (!homeHtml.includes('pagead2.googlesyndication.com/pagead/js/adsbygoogle.js')) {
      fail('AdSense script missing from home');
    }
    if (!homeHtml.includes('name="google-adsense-account"')) fail('google-adsense-account meta missing');
    for (const pathname of [
      '/',
      '/games/',
      '/games/planet/',
      '/privacy/',
      '/terms/',
      '/contact/',
      '/404.html',
      '/400/',
      '/offline/',
      '/styleguide/',
      '/hi/',
      '/ar/games/planet/',
    ]) {
      const html = await (await fetch(`${BASE}${pathname}`)).text();
      const gtm = (html.match(/gtm\.js\?id=GTM-5FJQNH8J/g) ?? []).length;
      if (gtm !== 1) fail(`Google Tag Manager tag count on ${pathname}: ${gtm}`);
      if (!html.includes('/gtm-init.js')) fail(`gtm-init.js missing on ${pathname}`);
    }
    const gtmInit = await (await fetch(`${BASE}/gtm-init.js`)).text();
    if (!gtmInit.includes('dataLayer') || !gtmInit.includes('gtag')) {
      fail('gtm-init.js does not initialise dataLayer/gtag');
    }
    const privacyHtml = await (await fetch(`${BASE}/privacy/`)).text();
    for (const token of ['Google Tag Manager', 'Google Analytics', 'Version 1.2', 'GTM-5FJQNH8J']) {
      if (!privacyHtml.includes(token)) fail(`privacy policy missing ${token}`);
    }
    for (const pathname of ['/hi/', '/games/', '/games/planet/', '/free-online-games/', '/faq/']) {
      const html = await (await fetch(`${BASE}${pathname}`)).text();
      if (!html.includes('adsbygoogle.js')) fail(`AdSense script missing on ${pathname}`);
    }
    for (const pathname of [
      '/404.html',
      '/400/',
      '/500/',
      '/offline/',
      '/styleguide/',
      '/privacy/',
      '/terms/',
      '/contact/',
    ]) {
      const html = await (await fetch(`${BASE}${pathname}`)).text();
      if (html.includes('adsbygoogle.js')) fail(`AdSense should not load on ${pathname}`);
    }
    const calc = await (await fetch(`${BASE}/`)).text();
    if (!calc.includes('https://calculators.ceptile.com/')) {
      fail('Ceptile Calculators backlink missing from main content');
    }
    for (const [pathname, needle] of [
      ['/adsense-recovery.js', 'googlefcPresent'],
      ['/adsense-error-protection.js', '__h82AlnkH6D91__'],
    ]) {
      const res = await fetch(`${BASE}${pathname}`);
      const js = await res.text();
      if (res.status !== 200 || !(res.headers.get('content-type') ?? '').includes('javascript')) {
        fail(`${pathname} -> ${res.status}`);
      }
      if (!js.includes(needle)) fail(`${pathname} missing expected Google payload`);
    }
    if (!homeHtml.includes('fundingchoicesmessages.google.com/i/pub-1307106797085034?ers=1')) {
      fail('ad blocking recovery (fundingchoicesmessages) script missing from head');
    }
    if (!homeHtml.includes('/adsense-error-protection.js')) fail('error protection script missing from head');
    ok('AdSense ad blocking recovery tag + error protection script are served same-origin and in <head>');
    const headersTxt = readFileSync(path.join(process.cwd(), 'dist', '_headers'), 'utf8');
    for (const token of [
      'https://pagead2.googlesyndication.com',
      'https://*.adtrafficquality.google',
      'https://fundingchoicesmessages.google.com',
      'https://*.googletagmanager.com',
      'https://*.google-analytics.com',
      'https://*.analytics.google.com',
      "style-src 'self' 'unsafe-inline'",
    ]) {
      if (!headersTxt.includes(token)) fail(`_headers CSP missing ${token}`);
    }
    ok('Google AdSense auto ads: script + account meta on content pages, off error/offline/utility/legal pages, CSP allowlist in _headers');
  }

  /* ------------------------ crawl and indexing system ------------------------ */
  {
    /* ------------------------------ robots.txt ------------------------------ */
    const robotsResponse = await fetch(`${BASE}/robots.txt`);
    const robotsTxt = await robotsResponse.text();
    if (robotsResponse.status !== 200) fail(`/robots.txt -> ${robotsResponse.status}`);
    if (!(robotsResponse.headers.get('content-type') ?? '').startsWith('text/plain')) {
      fail(`/robots.txt content-type: ${robotsResponse.headers.get('content-type')}`);
    }
    if (robotsTxt.charCodeAt(0) === 0xfeff) fail('/robots.txt starts with a BOM');
    if (new TextEncoder().encode(robotsTxt).length > 500 * 1024) fail('/robots.txt exceeds 500 KiB');
    if (/crawl-delay/i.test(robotsTxt)) fail('/robots.txt contains Crawl-delay');

    const robotLines = robotsTxt.split(/\r?\n/).map((line) => line.replace(/#.*$/, '').trim()).filter(Boolean);
    const userAgents = robotLines.filter((line) => /^user-agent:/i.test(line));
    if (userAgents.length !== 1 || !/^user-agent:\s*\*$/i.test(userAgents[0] ?? '')) {
      fail(`/robots.txt must have exactly one "User-agent: *" group, found: ${userAgents.join(' | ')}`);
    }
    const allows = robotLines.filter((line) => /^allow:/i.test(line)).map((line) => line.split(':').slice(1).join(':').trim());
    const disallows = robotLines.filter((line) => /^disallow:/i.test(line)).map((line) => line.split(':').slice(1).join(':').trim());
    const sitemapLines = robotLines.filter((line) => /^sitemap:/i.test(line)).map((line) => line.split(':').slice(1).join(':').trim());
    if (!allows.includes('/')) fail(`/robots.txt has no "Allow: /" (found: ${allows.join(', ')})`);
    if (disallows.includes('/') || disallows.includes('/*')) fail('/robots.txt blocks the whole site');
    for (const must of ['/404.html', '/cloudflare/', '/cdn-cgi/', '/deploy.json']) {
      if (!disallows.includes(must)) fail(`/robots.txt should disallow ${must}`);
    }
    const riskyDisallows = disallows.filter(
      (rule) => rule.startsWith('/_astro') || rule.startsWith('/fonts') || rule === '/theme.js' || rule.startsWith('/games'),
    );
    if (riskyDisallows.length) fail(`/robots.txt blocks assets or pages: ${riskyDisallows.join(', ')}`);
    if (sitemapLines.length !== 1 || sitemapLines[0] !== `${SITE}/sitemap.xml`) {
      fail(`/robots.txt Sitemap lines: ${sitemapLines.join(' | ')}`);
    }

    /* RFC 9309 longest-match evaluation over the single wildcard group. */
    const rules = [
      ...allows.map((prefix) => ({ prefix, allow: true })),
      ...disallows.map((prefix) => ({ prefix, allow: false })),
    ];
    const robotsAllows = (pathname) => {
      let best = null;
      for (const rule of rules) {
        if (!pathname.startsWith(rule.prefix)) continue;
        if (!best || rule.prefix.length > best.prefix.length) best = rule;
        else if (rule.prefix.length === best.prefix.length && rule.allow) best = rule;
      }
      return best ? best.allow : true;
    };
    const mustAllow = ['/', '/games/', '/games/planet/', '/faq/', '/sitemap.xml', '/llms.txt', '/llms-full.txt', '/rss.xml', '/atom.xml', '/robots.txt', '/theme.js', '/_astro/app.css', '/fonts/inter-latin-var.woff2', `/${INDEXNOW.key}.txt`];
    for (const pathname of mustAllow) {
      if (!robotsAllows(pathname)) fail(`robots.txt blocks ${pathname}`);
    }
    for (const pathname of ['/404.html', '/cloudflare/5xx.html', '/cdn-cgi/challenge-platform/x.js', '/deploy.json']) {
      if (robotsAllows(pathname)) fail(`robots.txt allows ${pathname}`);
    }
    ok('robots.txt: single RFC 9309 wildcard group, content allowed, error/edge paths blocked, sitemap listed');

    /* ------------------------------ sitemap.xml ----------------------------- */
    const sitemapResponse = await fetch(`${BASE}/sitemap.xml`);
    const sitemapXml = await sitemapResponse.text();
    if (sitemapResponse.status !== 200) fail(`/sitemap.xml -> ${sitemapResponse.status}`);
    if (!(sitemapResponse.headers.get('content-type') ?? '').includes('application/xml')) {
      fail(`/sitemap.xml content-type: ${sitemapResponse.headers.get('content-type')}`);
    }
    if (!sitemapXml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')) fail('/sitemap.xml preamble');
    if (!sitemapXml.includes('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"')) fail('/sitemap.xml namespace');
    if (!sitemapXml.includes('xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"')) {
      fail('/sitemap.xml image namespace missing');
    }
    for (const deprecated of ['<priority>', '<changefreq>', '<image:title>', '<image:caption>']) {
      if (sitemapXml.includes(deprecated)) fail(`/sitemap.xml contains ${deprecated}`);
    }
    if (sitemapXml.includes('&') && /&(?!amp;|lt;|gt;|quot;|apos;)/.test(sitemapXml)) {
      fail('/sitemap.xml has an unescaped ampersand');
    }

    const urlBlocks = [...sitemapXml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => m[1]);
    const sitemapLocs = [];
    const sitemapImages = [];
    const today = new Date().toISOString().slice(0, 10);
    for (const block of urlBlocks) {
      const loc = block.match(/<loc>([^<]+)<\/loc>/)?.[1] ?? '';
      const lastmod = block.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1] ?? '';
      if (!loc.startsWith(`${SITE}/`)) fail(`sitemap loc not on ${SITE}: ${loc}`);
      if (loc !== `${SITE}/` && !loc.endsWith('/')) fail(`sitemap loc should end with a slash: ${loc}`);
      if (sitemapLocs.includes(loc)) fail(`sitemap duplicate: ${loc}`);
      sitemapLocs.push(loc);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(lastmod)) fail(`sitemap lastmod invalid for ${loc}: ${lastmod}`);
      else if (lastmod > today) fail(`sitemap lastmod in the future for ${loc}: ${lastmod}`);
      else if (lastmod < '2026-12-01') fail(`sitemap lastmod suspiciously old for ${loc}: ${lastmod}`);
      for (const imageMatch of block.matchAll(/<image:loc>([^<]+)<\/image:loc>/g)) {
        sitemapImages.push({ page: loc, image: imageMatch[1] });
      }
      if (/<\/?image:image>/.test(block) && !block.includes('<image:loc>')) {
        fail(`sitemap <image:image> without <image:loc> on ${loc}`);
      }
    }
    const LOCALES = [
      ['en', 'en', 'ltr', '/'],
      ['hi', 'hi', 'ltr', '/hi/'],
      ['es', 'es', 'ltr', '/es/'],
      ['ja', 'ja', 'ltr', '/ja/'],
      ['fr', 'fr', 'ltr', '/fr/'],
      ['de', 'de', 'ltr', '/de/'],
      ['pt-br', 'pt-BR', 'ltr', '/pt-br/'],
      ['ko', 'ko', 'ltr', '/ko/'],
      ['it', 'it', 'ltr', '/it/'],
      ['zh-cn', 'zh-CN', 'ltr', '/zh-cn/'],
      ['zh-tw', 'zh-TW', 'ltr', '/zh-tw/'],
      ['ar', 'ar', 'rtl', '/ar/'],
      ['ru', 'ru', 'ltr', '/ru/'],
    ];
    const localeSuffixes = ['', 'games/', 'games/planet/'];
    const expectedLocs = [
      ...PAGES.map((target) => `${SITE}${target.path}`),
      ...LOCALES.filter(([code]) => code !== 'en').flatMap(([code]) =>
        localeSuffixes.map((suffix) => `${SITE}/${code}/${suffix}`),
      ),
    ];
    for (const loc of expectedLocs) if (!sitemapLocs.includes(loc)) fail(`sitemap missing ${loc}`);
    for (const loc of sitemapLocs) if (!expectedLocs.includes(loc)) fail(`sitemap has unexpected URL ${loc}`);
    for (const pattern of [/\/4\d\d\//, /\/5\d\d\//, /\/(4xx|5xx)\//, /\/404\.html$/, /\/styleguide\//, /\/cloudflare\//]) {
      if (sitemapLocs.some((loc) => pattern.test(loc))) fail(`sitemap contains non-indexable URL matching ${pattern}`);
    }
    if (sitemapImages.length < 2) fail('sitemap should list the game images');
    const seenImages = new Set();
    for (const entry of sitemapImages) {
      if (seenImages.has(entry.image)) continue;
      seenImages.add(entry.image);
      if (!entry.image.startsWith(`${SITE}/`)) fail(`sitemap image not on host: ${entry.image}`);
      const pathname = new URL(entry.image).pathname;
      const response = await fetch(`${BASE}${pathname}`);
      const type = response.headers.get('content-type') ?? '';
      if (response.status !== 200 || !type.startsWith('image/')) {
        fail(`sitemap image ${pathname} -> ${response.status} ${type}`);
      }
    }
    for (const loc of sitemapLocs) {
      const pathname = new URL(loc).pathname;
      const response = await fetch(`${BASE}${pathname}`);
      const html = await response.text();
      if (response.status !== 200) fail(`sitemap URL ${pathname} -> ${response.status}`);
      if (/<meta name="robots" content="[^"]*noindex/i.test(html)) fail(`sitemap URL ${pathname} is noindex`);
    }

    if (!sitemapXml.includes('xmlns:xhtml="http://www.w3.org/1999/xhtml"')) {
      fail('/sitemap.xml is missing the xhtml namespace for hreflang alternates');
    }
    for (const clusterPath of ['/', '/games/', '/games/planet/', '/hi/games/', '/ar/games/planet/']) {
      const clusterBlock = urlBlocks.find((block) => block.includes(`<loc>${SITE}${clusterPath}</loc>`)) ?? '';
      const altCount = [...clusterBlock.matchAll(/<xhtml:link rel="alternate"/g)].length;
      if (altCount !== 14) fail(`/sitemap.xml ${clusterPath} entry has ${altCount} xhtml alternates (want 14)`);
    }

    const indexXml = await (await fetch(`${BASE}/sitemap-index.xml`)).text();
    if (!indexXml.includes('<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')) {
      fail('/sitemap-index.xml is not a sitemap index');
    }
    const indexLocs = [...indexXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    if (indexLocs.length !== 1 || indexLocs[0] !== `${SITE}/sitemap.xml`) {
      fail(`/sitemap-index.xml should reference only ${SITE}/sitemap.xml, got ${indexLocs.join(', ')}`);
    }
    if ((await fetch(`${BASE}/sitemap-0.xml`)).status !== 404) fail('/sitemap-0.xml still exists');
    ok(
      `sitemap.xml: ${sitemapLocs.length} indexable URLs, real lastmod dates, ${seenImages.size} images, no priority/changefreq, index valid`,
    );

    /* ------------------------ feeds: rss.xml and atom.xml -------------------- */
    for (const file of ['rss.xml', 'atom.xml', 'sitemap.xml', 'sitemap-index.xml', 'robots.txt', 'llms.txt', 'llms-full.txt', 'site.webmanifest']) {
      const response = await fetch(`${BASE}/${file}`);
      const text = await response.text();
      if (!response.ok || text.trim().length < 40) fail(`/${file} invalid (${response.status})`);
    }
    const rssXml = await (await fetch(`${BASE}/rss.xml`)).text();
    const atomResponse = await fetch(`${BASE}/atom.xml`);
    const atomXml = await atomResponse.text();
    if (!(atomResponse.headers.get('content-type') ?? '').includes('atom+xml')) {
      fail(`/atom.xml content-type: ${atomResponse.headers.get('content-type')}`);
    }
    if (!atomXml.includes('<feed xmlns="http://www.w3.org/2005/Atom"')) fail('/atom.xml is not Atom 1.0');
    if (!atomXml.includes('rel="self"')) fail('/atom.xml has no self link');
    const atomEntries = [...atomXml.matchAll(/<entry>[\s\S]*?<\/entry>/g)].length;
    const rssItems = [...rssXml.matchAll(/<item>/g)].length;
    if (atomEntries < 1 || atomEntries !== rssItems) {
      fail(`feed item mismatch: rss ${rssItems}, atom ${atomEntries}`);
    }
    for (const match of atomXml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
      for (const tag of ['<title>', '<id>', '<link ', '<published>', '<updated>', '<summary>']) {
        if (!match[1].includes(tag)) fail(`/atom.xml entry missing ${tag}`);
      }
    }
    ok(`feeds: rss.xml and atom.xml both carry the same ${rssItems} release note(s)`);

    /* ------------------------------ llms.txt -------------------------------- */
    const llmsResponse = await fetch(`${BASE}/llms.txt`);
    const llms = await llmsResponse.text();
    if (!(llmsResponse.headers.get('content-type') ?? '').startsWith('text/plain')) {
      fail(`/llms.txt content-type: ${llmsResponse.headers.get('content-type')}`);
    }
    if (!llms.startsWith('# Ceptile Games\n')) fail('/llms.txt must start with the H1 site name');
    if (!/\n> \S/.test(llms)) fail('/llms.txt has no blockquote summary');
    if (!llms.includes('Base URL: https://games.ceptile.com/')) fail('/llms.txt has no Base URL line');
    for (const heading of ['## Games', '## Site pages', '## Feeds and machine-readable files', '## Ceptile ecosystem', '## Optional']) {
      if (!llms.includes(heading)) fail(`/llms.txt missing section ${heading}`);
    }
    const llmsHeadings = [...llms.matchAll(/^## (.+)$/gm)].map((m) => m[1]);
    if (llmsHeadings.at(-1) !== 'Optional') fail(`/llms.txt: "Optional" must be the last section (last is ${llmsHeadings.at(-1)})`);
    if (new TextEncoder().encode(llms).length > 10000) fail('/llms.txt should stay under 10,000 bytes');
    for (const needle of ['sitemap.xml', 'llms-full.txt', 'rss.xml', 'atom.xml', 'robots.txt', 'security.txt', 'games/planet/']) {
      if (!llms.includes(needle)) fail(`/llms.txt does not mention ${needle}`);
    }
    const llmsLinks = [...llms.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)].map((m) => m[1]).filter((href) => href.startsWith(`${SITE}/`));
    const llmsInternal = [...new Set(llmsLinks)].map((href) => new URL(href).pathname);
    if (llmsInternal.length < 12) fail(`/llms.txt only links ${llmsInternal.length} internal pages`);
    for (const pathname of llmsInternal) {
      const response = await fetch(`${BASE}${pathname}`);
      if (response.status !== 200) fail(`/llms.txt link ${pathname} -> ${response.status}`);
    }
    ok(`llms.txt: spec-conformant, ${new TextEncoder().encode(llms).length} bytes, ${llmsInternal.length} internal links resolve`);

    /* ---------------------------- llms-full.txt ----------------------------- */
    const fullResponse = await fetch(`${BASE}/llms-full.txt`);
    const full = await fullResponse.text();
    if (!(fullResponse.headers.get('content-type') ?? '').startsWith('text/plain')) {
      fail(`/llms-full.txt content-type: ${fullResponse.headers.get('content-type')}`);
    }
    if (!full.includes('llms-full grammar:')) fail('/llms-full.txt should declare its grammar');
    if (full.length < 30000) fail(`/llms-full.txt looks too small (${full.length} bytes)`);
    for (const heading of ['# Planet', '## About Planet', '## Questions about Planet', '# Frequently asked questions', '# Updates', '# Privacy Policy (summary)', '# Terms & Conditions (summary)', '# Site facts', '# Ceptile ecosystem']) {
      if (!full.includes(heading)) fail(`/llms-full.txt missing ${heading}`);
    }
    const fullQuestions = [...full.matchAll(/^### .+\?$/gm)].length;
    if (fullQuestions < 144) fail(`/llms-full.txt carries ${fullQuestions} questions, expected 144+`);
    const fullLinks = [...new Set(
      [...full.matchAll(/https:\/\/games\.ceptile\.com\/[^\s)>"']+/g)]
        .map((m) => m[0].replace(/[.,;:]+$/, ''))
        .map((href) => new URL(href).pathname),
    )];
    const skipPaths = new Set(['/llms-full.txt', '/llms.txt', '/sitemap.xml', '/rss.xml', '/atom.xml', '/robots.txt', '/.well-known/security.txt', '/updates/']);
    for (const pathname of fullLinks) {
      if (skipPaths.has(pathname)) continue;
      const response = await fetch(`${BASE}${pathname}`);
      if (response.status !== 200) fail(`/llms-full.txt link ${pathname} -> ${response.status}`);
    }
    ok(`llms-full.txt: ${fullQuestions} questions, ${(full.length / 1024).toFixed(0)} KB, all internal URLs resolve`);

    /* --------------------- deploy.json and the IndexNow key ------------------ */
    const deployResponse = await fetch(`${BASE}/deploy.json`);
    const deploy = await deployResponse.json().catch(() => null);
    if (deployResponse.status !== 200 || !deploy) fail(`/deploy.json -> ${deployResponse.status}`);
    else {
      if (deploy.site !== SITE) fail(`/deploy.json site: ${deploy.site}`);
      if (!deploy.commit) fail('/deploy.json has no commit');
      if (!/^\d{4}-\d{2}-\d{2}T/.test(String(deploy.builtAt ?? ''))) fail('/deploy.json builtAt invalid');
    }
    if (!(deployResponse.headers.get('cache-control') ?? '').includes('no-store')) {
      fail(`/deploy.json cache-control: ${deployResponse.headers.get('cache-control')}`);
    }
    if (!(deployResponse.headers.get('x-robots-tag') ?? '').includes('noindex')) {
      fail('/deploy.json is missing X-Robots-Tag: noindex');
    }

    if (!/^[a-zA-Z0-9-]{8,128}$/.test(INDEXNOW.key)) fail(`IndexNow key format invalid: ${INDEXNOW.key}`);
    if (INDEXNOW.keyLocation !== `${SITE}/${INDEXNOW.key}.txt`) fail('IndexNow keyLocation mismatch');
    if (INDEXNOW.origin !== SITE) fail('IndexNow origin mismatch');
    const keyResponse = await fetch(`${BASE}/${INDEXNOW.key}.txt`);
    const keyBody = await keyResponse.text();
    if (keyResponse.status !== 200) fail(`/${INDEXNOW.key}.txt -> ${keyResponse.status}`);
    if (keyBody !== INDEXNOW.key) fail(`IndexNow key file content mismatch: "${keyBody.slice(0, 40)}"`);
    ok(`IndexNow: key file /${INDEXNOW.key.slice(0, 6)}….txt served exactly, deploy.json reports ${deploy?.commit ?? '—'}`);

    /* --------------------- discovery links in <head> and headers ------------ */
    const homeResponse = await fetch(`${BASE}/`);
    const homeHtml = await homeResponse.text();
    for (const needle of [
      'rel="sitemap"',
      'href="/sitemap.xml"',
      'type="application/atom+xml"',
      'href="/atom.xml"',
      'rel="describedby"',
      'href="/llms.txt"',
      'href="/llms-full.txt"',
    ]) {
      if (!homeHtml.includes(needle)) fail(`home <head> missing ${needle}`);
    }
    const linkHeader = homeResponse.headers.get('link') ?? '';
    if (!linkHeader.includes('rel="describedby"') || !linkHeader.includes('/llms.txt')) {
      fail(`home Link header missing llms.txt describedby: ${linkHeader}`);
    }
    ok('discovery: sitemap, Atom, llms.txt and llms-full.txt linked from <head>, Link header and robots.txt');
  }
  /* ------------------ responsive matrix: every page, every device ------------------ */
  {
    const SIZES = [
      [320, 568],
      [360, 740],
      [390, 844],
      [414, 896],
      [480, 800],
      [600, 960],
      [768, 1024],
      [820, 1180],
      [1024, 768],
      [1280, 800],
      [1440, 900],
      [1920, 1080],
      [2560, 1440],
      [844, 390],
      [667, 375],
    ];
    const ROUTES = [...PAGES.map((target) => target.path), '/offline/'];
    // Isolated storage so earlier tests (theme, text size, played games) cannot skew layout.
    const matrixContext = await browser.createBrowserContext();
    const page = await matrixContext.newPage();
    const issues = [];

    for (const [width, height] of SIZES) {
      await page.setViewport({
        width,
        height,
        isMobile: width < 768,
        hasTouch: width < 768,
        deviceScaleFactor: 1,
      });
      for (const pathname of ROUTES) {
        await page.goto(`${BASE}${pathname}`, { waitUntil: 'domcontentloaded' });
        const state = await page.evaluate(() => {
          const tab = document.querySelector('[data-tabbar]');
          const items = [...document.querySelectorAll('.tabbar-item')].map((element) => {
            const rect = element.getBoundingClientRect();
            return { w: Math.round(rect.width), h: Math.round(rect.height) };
          });
          return {
            overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            tabVisible: tab ? getComputedStyle(tab).display !== 'none' : false,
            items,
          };
        });
        if (state.overflow > 1) issues.push(`${width}x${height} ${pathname}: overflow ${state.overflow}px`);
        if (state.tabVisible !== width < 768) {
          issues.push(`${width}x${height} ${pathname}: tab bar visible=${state.tabVisible}`);
        }
        if (state.tabVisible) {
          for (const item of state.items) {
            if (item.h < 40 || item.w < 40) issues.push(`${width}x${height} ${pathname}: tab target ${item.w}x${item.h}`);
          }
        }
      }
    }

    // The Menu tab in the bottom bar opens the header's mobile menu.
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle0' });
    await page.evaluate(() => document.querySelector('[data-mobile-menu-toggle]')?.click());
    const opened = await page.evaluate(() => document.querySelector('[data-mobile-menu]')?.open === true);
    if (!opened) issues.push('bottom tab bar Menu button did not open the header menu');
    await page.close();
    await matrixContext.close();

    if (issues.length) fail(`responsive matrix: ${issues.slice(0, 6).join(' | ')}`);
    ok(
      `responsive matrix: ${ROUTES.length} pages × ${SIZES.length} viewports (320-2560px, phones, tablets, landscape, 4K) - no overflow, app tab bar only under 768px, tap targets >= 40px`,
    );
  }

  /* --------------------------------- PWA -------------------------------- */
  {
    const pngSize = (buffer) => {
      if (buffer.length < 24) return null;
      const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
      const signature = view.getUint32(0);
      if (signature !== 0x89504e47) return null;
      return { width: view.getUint32(16), height: view.getUint32(20) };
    };
    const fetchBuffer = async (pathname) => {
      const response = await fetch(`${BASE}${pathname}`);
      return { response, buffer: Buffer.from(await response.arrayBuffer()) };
    };

    /* Manifest: installable fields, icons, shortcuts and screenshots. */
    const manifestResponse = await fetch(`${BASE}/site.webmanifest`);
    const manifest = await manifestResponse.json();
    if (!(manifestResponse.headers.get('content-type') ?? '').includes('application/manifest+json')) {
      fail(`manifest content-type: ${manifestResponse.headers.get('content-type')}`);
    }
    for (const field of ['name', 'short_name', 'description', 'id', 'start_url', 'scope', 'theme_color', 'background_color', 'display', 'lang']) {
      if (!manifest[field]) fail(`manifest missing ${field}`);
    }
    if (manifest.display !== 'standalone') fail(`manifest display: ${manifest.display}`);
    if (manifest.theme_color !== '#101014' || manifest.background_color !== '#101014') {
      fail(`manifest colours: ${manifest.theme_color}/${manifest.background_color}`);
    }
    const iconChecks = { any: false, maskable: false };
    for (const [size, purpose] of [
      [192, 'any'],
      [512, 'any'],
      [192, 'maskable'],
      [512, 'maskable'],
    ]) {
      const icon = (manifest.icons ?? []).find(
        (entry) => entry.sizes === `${size}x${size}` && String(entry.purpose ?? '').split(' ').includes(purpose),
      );
      if (!icon) {
        fail(`manifest missing ${purpose} ${size} icon`);
        continue;
      }
      iconChecks[purpose] = true;
      const { response, buffer } = await fetchBuffer(icon.src);
      const dimensions = pngSize(buffer);
      if (response.status !== 200 || !dimensions || dimensions.width !== size || dimensions.height !== size) {
        fail(`manifest icon ${icon.src}: ${response.status} ${JSON.stringify(dimensions)}`);
      }
    }
    if (!manifest.icons?.some((entry) => entry.type === 'image/svg+xml')) fail('manifest has no svg icon');
    for (const shortcut of manifest.shortcuts ?? []) {
      const pathname = new URL(shortcut.url.replace('?source=pwa', ''), SITE).pathname;
      const check = await fetch(`${BASE}${pathname}`);
      if (check.status !== 200) fail(`manifest shortcut ${shortcut.url} -> ${check.status}`);
    }
    if ((manifest.shortcuts ?? []).length < 3) fail('manifest has fewer than 3 shortcuts');
    const screenshotFacts = [];
    for (const shot of manifest.screenshots ?? []) {
      const { response, buffer } = await fetchBuffer(shot.src);
      const dimensions = pngSize(buffer);
      const expected = (shot.sizes ?? '').split('x').map(Number);
      if (
        response.status !== 200 ||
        !dimensions ||
        dimensions.width !== expected[0] ||
        dimensions.height !== expected[1]
      ) {
        fail(`manifest screenshot ${shot.src}: ${response.status} ${JSON.stringify(dimensions)}`);
      }
      screenshotFacts.push(shot.form_factor ?? 'n/a');
    }
    if (!screenshotFacts.includes('narrow') || !screenshotFacts.includes('wide')) {
      fail(`manifest screenshots need narrow and wide form factors, got ${screenshotFacts.join(', ')}`);
    }

    /* Head tags and the offline page. */
    const homeRes = await fetch(`${BASE}/`);
    const homeHtml = await homeRes.text();
    for (const needle of [
      'rel="manifest" href="/site.webmanifest"',
      'name="theme-color"',
      'name="apple-mobile-web-app-capable" content="yes"',
      'name="mobile-web-app-capable" content="yes"',
      'name="apple-mobile-web-app-title"',
      'name="application-name"',
      'name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"',
    ]) {
      if (!homeHtml.includes(needle)) fail(`PWA head missing: ${needle}`);
    }

    const offlineResponse = await fetch(`${BASE}/offline/`);
    const offlineHtml = await offlineResponse.text();
    if (offlineResponse.status !== 200) fail(`/offline/ -> ${offlineResponse.status}`);
    if (!/name="robots" content="[^"]*noindex/i.test(offlineHtml)) fail('/offline/ is not noindex');
    if (!offlineHtml.includes('You are offline.')) fail('/offline/ heading missing');
    if (!(offlineResponse.headers.get('cache-control') ?? '').includes('no-store')) {
      fail(`/offline/ cache-control: ${offlineResponse.headers.get('cache-control')}`);
    }
    if (!(offlineResponse.headers.get('x-robots-tag') ?? '').includes('noindex')) {
      fail('/offline/ is missing X-Robots-Tag: noindex');
    }

    /* Service worker file and its headers. */
    const swResponse = await fetch(`${BASE}/sw.js`);
    const swText = await swResponse.text();
    if (swResponse.status !== 200 || !(swResponse.headers.get('content-type') ?? '').includes('javascript')) {
      fail(`/sw.js -> ${swResponse.status} ${swResponse.headers.get('content-type')}`);
    }
    if (!(swResponse.headers.get('cache-control') ?? '').includes('no-cache')) {
      fail(`/sw.js cache-control: ${swResponse.headers.get('cache-control')}`);
    }
    if (!swText.includes("const VERSION = 'cg-") || !swText.includes("OFFLINE_URL = '/offline/'")) {
      fail('/sw.js is missing its version or offline URL');
    }
    for (const method of ["addEventListener('install'", "addEventListener('activate'", "addEventListener('fetch'"]) {
      if (!swText.includes(method)) fail(`/sw.js missing ${method}`);
    }

    /* Real offline behaviour: register on a throwaway server, stop the server, navigate. */
    const OFFLINE_PORT = 4391;
    const OFFLINE_BASE = `http://127.0.0.1:${OFFLINE_PORT}`;
    const child = spawn(process.execPath, ['scripts/serve-dist.mjs', String(OFFLINE_PORT)], {
      cwd: process.cwd(),
      stdio: 'ignore',
    });
    let context;
    try {
      let up = false;
      for (let attempt = 0; attempt < 40 && !up; attempt += 1) {
        try {
          const probe = await fetch(`${OFFLINE_BASE}/`);
          up = probe.ok;
        } catch {
          /* not listening yet */
        }
        if (!up) await new Promise((resolve) => setTimeout(resolve, 250));
      }
      if (!up) throw new Error('offline test server did not start');

      context = await browser.createBrowserContext();
      const page = await context.newPage();
      await page.goto(`${OFFLINE_BASE}/`, { waitUntil: 'networkidle0' });
      const registration = await page.evaluate(async () => {
        if (!('serviceWorker' in navigator)) return { supported: false };
        const reg = await navigator.serviceWorker.ready;
        return { supported: true, scope: reg.scope, state: reg.active?.state ?? '' };
      });
      if (!registration.supported || registration.state !== 'activated') {
        fail(`service worker did not activate: ${JSON.stringify(registration)}`);
      }
      await page.reload({ waitUntil: 'networkidle0' });
      const controlled = await page.evaluate(() => Boolean(navigator.serviceWorker.controller));
      if (!controlled) fail('service worker is not controlling the page after reload');

      child.kill();
      await new Promise((resolve) => setTimeout(resolve, 600));
      await page.setOfflineMode(true);

      const fallback = await page
        .goto(`${OFFLINE_BASE}/press/`, { waitUntil: 'domcontentloaded', timeout: 15000 })
        .catch(() => null);
      const fallbackTitle = await page.title().catch(() => '');
      if (!fallback || !/offline/i.test(fallbackTitle)) {
        fail(`offline navigation did not reach /offline/: ${fallback?.status?.() ?? 'no response'} "${fallbackTitle}"`);
      }
      const cachedPage = await page
        .goto(`${OFFLINE_BASE}/`, { waitUntil: 'domcontentloaded', timeout: 15000 })
        .catch(() => null);
      const cachedTitle = await page.title().catch(() => '');
      if (!cachedPage || !/Ceptile Games/.test(cachedTitle)) {
        fail(`offline revisit of a cached page failed: "${cachedTitle}"`);
      }
      ok(
        `PWA: installable manifest (${manifest.icons.length} icons, ${manifest.shortcuts.length} shortcuts, ${manifest.screenshots.length} screenshots), service worker activates, offline navigation falls back to /offline/ and cached pages reopen offline`,
      );
    } finally {
      try {
        child.kill();
      } catch {
        /* already stopped */
      }
      if (context) await context.close().catch(() => undefined);
    }
  }
  /* ------------------- crawler blocking of Pages domains ------------------- */
  {
    const headersFile = readFileSync(path.join(process.cwd(), 'dist', '_headers'), 'utf8');
    if (!headersFile.includes('https://ceptile-games.pages.dev/*')) {
      fail('_headers is missing the X-Robots-Tag rule for https://ceptile-games.pages.dev/*');
    }
    if (!headersFile.includes('https://*.ceptile-games.pages.dev/*')) {
      fail('_headers is missing the X-Robots-Tag rule for deployment subdomains');
    }
    const pagesRule = headersFile.slice(headersFile.indexOf('https://ceptile-games.pages.dev/*'));
    if (!pagesRule.includes('X-Robots-Tag: noindex')) {
      fail('_headers pages.dev rule does not set X-Robots-Tag: noindex');
    }
    const robotsHeaderMaps = await (await fetch(`${BASE}/robots.txt`)).text();
    if (!robotsHeaderMaps.includes('Sitemap: https://games.ceptile.com/sitemap.xml')) {
      fail('robots.txt lost its canonical sitemap line');
    }
    ok('pages.dev mirror is blocked from crawlers by X-Robots-Tag: noindex in _headers');
  }

  /* ------------------------------ i18n pages ------------------------------- */
  {
    const LOCALES = [
      ['hi', 'hi', 'ltr'],
      ['es', 'es', 'ltr'],
      ['ja', 'ja', 'ltr'],
      ['fr', 'fr', 'ltr'],
      ['de', 'de', 'ltr'],
      ['pt-br', 'pt-BR', 'ltr'],
      ['ko', 'ko', 'ltr'],
      ['it', 'it', 'ltr'],
      ['zh-cn', 'zh-CN', 'ltr'],
      ['zh-tw', 'zh-TW', 'ltr'],
      ['ar', 'ar', 'rtl'],
      ['ru', 'ru', 'ltr'],
    ];
    const page = await browser.newPage();
    const problems = [];

    // English home: canonical + full hreflang cluster.
    await page.setViewport({ width: 1280, height: 900 });
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle0' });
    const enAlts = await page.evaluate(() =>
      [...document.querySelectorAll('link[rel="alternate"][hreflang]')].map((link) => ({
        hreflang: link.getAttribute('hreflang'),
        href: link.getAttribute('href'),
      })),
    );
    if (enAlts.length !== 14) problems.push(`English home has ${enAlts.length} hreflang links (want 14)`);
    const enHeaderLangs = await page.evaluate(() =>
      [...document.querySelectorAll('header details[data-lang-menu] a[hreflang]')].map((link) => ({
        href: link.getAttribute('href'),
        current: link.getAttribute('aria-current'),
      })),
    );
    if (enHeaderLangs.length !== 13) {
      problems.push(`English header language selector has ${enHeaderLangs.length} languages (want 13)`);
    }
    for (const [code] of LOCALES) {
      const expected = code === 'en' ? '/' : `/${code}/`;
      if (!enHeaderLangs.some((link) => link.href === expected)) {
        problems.push(`English header language selector missing ${expected}`);
      }
    }
    if (!enHeaderLangs.some((link) => link.href === '/' && link.current === 'page')) {
      problems.push('English header language selector does not mark English as current');
    }
    if (!enAlts.some((alt) => alt.hreflang === 'x-default' && alt.href === `${SITE}/`)) {
      problems.push('English home x-default hreflang wrong');
    }

    for (const [code, htmlLang, dir] of LOCALES) {
      const pathname = `/${code}/`;
      const iso = await fetch(`${BASE}${pathname}`).then((response) => response.json().catch(() => null)).catch(() => null);
      void iso;
      await page.setViewport({ width: 1280, height: 900 });
      const response = await page.goto(`${BASE}${pathname}`, { waitUntil: 'networkidle0' });
      if (response?.status() !== 200) problems.push(`${pathname} -> ${response?.status()}`);
      const info = await page.evaluate(() => {
        const html = document.documentElement;
        const ld = [...document.querySelectorAll('script[type="application/ld+json"]')]
          .map((script) => script.textContent ?? '')
          .join(' ');
        let faq = null;
        try {
          const data = JSON.parse(ld);
          faq = (data['@graph'] ?? []).find((node) => node['@type'] === 'FAQPage');
        } catch {
          faq = null;
        }
        return {
          lang: html.getAttribute('lang'),
          dir: html.getAttribute('dir'),
          title: document.title,
          description: document.querySelector('meta[name="description"]')?.getAttribute('content') ?? '',
          robots: document.querySelector('meta[name="robots"]')?.getAttribute('content') ?? '',
          canonical: document.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? '',
          alts: [...document.querySelectorAll('link[rel="alternate"][hreflang]')].map((link) => link.getAttribute('hreflang')),
          h1Count: document.querySelectorAll('h1').length,
          h1: document.querySelector('h1')?.textContent?.trim() ?? '',
          faqVisible: document.querySelectorAll('main details').length,
          faqSchema: faq?.mainEntity?.length ?? 0,
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          tabs: document.querySelectorAll('.tabbar-item').length,
        };
      });
      if (info.lang !== htmlLang) problems.push(`${pathname} lang=${info.lang} (want ${htmlLang})`);
      if (info.dir !== dir) problems.push(`${pathname} dir=${info.dir} (want ${dir})`);
      if (!info.title || info.title.length > 90) problems.push(`${pathname} title "${info.title}"`);
      if (info.description.length < 40 || info.description.length > 220) problems.push(`${pathname} description length ${info.description.length}`);
      if (!info.robots.includes('index')) problems.push(`${pathname} robots: ${info.robots}`);
      if (info.canonical !== `${SITE}${pathname}`) problems.push(`${pathname} canonical ${info.canonical}`);
      if (info.alts.length !== 14) problems.push(`${pathname} has ${info.alts.length} hreflang links (want 14)`);
      if (info.h1Count !== 1 || info.h1.length < 8) problems.push(`${pathname} h1: ${info.h1Count} "${info.h1}"`);
      if (info.faqVisible !== 5 || info.faqSchema !== 5) problems.push(`${pathname} FAQ visible=${info.faqVisible} schema=${info.faqSchema}`);
      if (info.overflow > 1) problems.push(`${pathname} @1280 overflow ${info.overflow}px`);

      // Phone width and RTL safety.
      await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
      await page.goto(`${BASE}${pathname}`, { waitUntil: 'domcontentloaded' });
      const mobileOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      if (mobileOverflow > 1) problems.push(`${pathname} @390 overflow ${mobileOverflow}px`);
    }

    // Localized catalog and Planet pages for every language.
    for (const [code, htmlLang, dir] of LOCALES) {
      for (const [suffix, faqCount] of [['games/', 4], ['games/planet/', 5]]) {
        const pathname = `/${code}/${suffix}`;
        await page.setViewport({ width: 1280, height: 900 });
        const response = await page.goto(`${BASE}${pathname}`, { waitUntil: 'networkidle0' });
        if (response?.status() !== 200) problems.push(`${pathname} -> ${response?.status()}`);
        const info = await page.evaluate(() => {
          const html = document.documentElement;
          const ld = [...document.querySelectorAll('script[type="application/ld+json"]')]
            .map((script) => script.textContent ?? '')
            .join(' ');
          let faq = null;
          try {
            const data = JSON.parse(ld);
            faq = (data['@graph'] ?? []).find((node) => node['@type'] === 'FAQPage');
          } catch {
            faq = null;
          }
          return {
            lang: html.getAttribute('lang'),
            dir: html.getAttribute('dir'),
            description: document.querySelector('meta[name="description"]')?.getAttribute('content') ?? '',
            robots: document.querySelector('meta[name="robots"]')?.getAttribute('content') ?? '',
            canonical: document.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? '',
            alts: [...document.querySelectorAll('link[rel="alternate"][hreflang]')].length,
            h1Count: document.querySelectorAll('h1').length,
            faqVisible: document.querySelectorAll('main details').length,
            faqSchema: faq?.mainEntity?.length ?? 0,
            overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          };
        });
        if (info.lang !== htmlLang) problems.push(`${pathname} lang=${info.lang}`);
        if (info.dir !== dir) problems.push(`${pathname} dir=${info.dir}`);
        if (!info.robots.includes('index')) problems.push(`${pathname} robots: ${info.robots}`);
        if (info.canonical !== `${SITE}${pathname}`) problems.push(`${pathname} canonical ${info.canonical}`);
        if (info.alts !== 14) problems.push(`${pathname} has ${info.alts} hreflang links (want 14)`);
        if (info.h1Count !== 1) problems.push(`${pathname} h1 count ${info.h1Count}`);
        if (info.faqVisible !== faqCount || info.faqSchema !== faqCount) {
          problems.push(`${pathname} FAQ visible=${info.faqVisible} schema=${info.faqSchema} (want ${faqCount})`);
        }
        if (info.overflow > 1) problems.push(`${pathname} @1280 overflow ${info.overflow}px`);
        await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
        await page.goto(`${BASE}${pathname}`, { waitUntil: 'domcontentloaded' });
        const mobileOverflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        if (mobileOverflow > 1) problems.push(`${pathname} @390 overflow ${mobileOverflow}px`);
      }
    }

    await page.close();
    if (problems.length) fail(`i18n: ${problems.slice(0, 6).join(' | ')}`);
    ok(
      `i18n: 12 languages × 3 fully translated pages (home, games catalog, Planet page) with correct lang/dir (Arabic RTL), 14 hreflang links each, matching FAQPage schema, no overflow at 1280px and 390px`,
    );
  }

} finally {
  await browser.close();
}

await writeFile(path.join(OUT, 'report.txt'), `${notes.join('\n')}\n\nPROBLEMS:\n${problems.join('\n')}\n`, 'utf8');

console.log(notes.join('\n'));
console.log('\n==============================');
if (problems.length) {
  console.log(`${problems.length} PROBLEM(S):\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log('All checks passed.');
