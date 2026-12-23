/**
 * IndexNow submitter for games.ceptile.com.
 *
 * Protocol: https://www.indexnow.org/documentation
 *   - POST JSON { host, key, keyLocation, urlList } to https://api.indexnow.org/indexnow
 *     (the shared endpoint forwards to every participating engine: Bing, Yandex,
 *     Seznam, Naver, Yep, Amazon). Google does not participate in IndexNow.
 *   - Ownership is proven by the key file at keyLocation, written into public/
 *     on every build by scripts/build-indexnow.mjs.
 *   - Response codes: 200/202 = accepted, 400 = malformed, 403 = key invalid,
 *     422 = URL/keyLocation not on host, 429 = rate limited, 5xx = retry later.
 *   - Up to 10,000 URLs per request. A 200 only means "received", not "indexed".
 *
 * Usage (see docs/INDEXING.md):
 *   node scripts/indexnow.mjs --all
 *   node scripts/indexnow.mjs --changed=<from>..<to> [--commit=<sha> --wait=<seconds>]
 *   node scripts/indexnow.mjs --urls=/games/,/faq/
 * Options: --origin=<url> --endpoint=<url> --retry-ms=<n> --dry-run --summary=<file>
 *
 * The GitHub Actions workflow (.github/workflows/indexnow.yml) runs this after
 * every push to main: it waits until production reports the pushed commit in
 * /deploy.json, works out which pages the push changed, and submits only those.
 */
import { execFileSync } from 'node:child_process';
import { appendFile } from 'node:fs/promises';
import path from 'node:path';
import { INDEXNOW } from './indexnow-config.mjs';

const startedAt = Date.now();
const args = new Map();
const argv = process.argv.slice(2);
for (let index = 0; index < argv.length; index += 1) {
  const raw = argv[index] ?? '';
  if (!raw.startsWith('--')) continue;
  const eq = raw.indexOf('=');
  if (eq > -1) {
    args.set(raw.slice(2, eq), raw.slice(eq + 1));
    continue;
  }
  const name = raw.slice(2);
  const next = argv[index + 1];
  if (next !== undefined && !next.startsWith('--')) {
    args.set(name, next);
    index += 1;
  } else {
    args.set(name, 'true');
  }
}

const value = (name, fallback = '') => args.get(name) ?? fallback;
const flag = (name) => args.has(name);

const origin = (value('origin') || process.env.INDEXNOW_ORIGIN || INDEXNOW.origin).replace(/\/+$/, '');
// Where /deploy.json is confirmed from. Defaults to the canonical origin; the
// workflow points it at the always-live pages.dev deployment so a deploy can be
// confirmed even before the custom domain DNS is attached.
const deployOrigin = (
  value('deploy-origin') ||
  process.env.INDEXNOW_DEPLOY_ORIGIN ||
  origin
).replace(/\/+$/, '');
const endpoint = value('endpoint') || process.env.INDEXNOW_ENDPOINT || INDEXNOW.endpoint;
const retryMs = Number(value('retry-ms') || process.env.INDEXNOW_RETRY_MS || 5000);
const waitSeconds = Number(value('wait', '0'));
const expectedCommit = value('commit');
const dryRun = flag('dry-run');
const summaryFile = value('summary');

const host = new URL(origin).host;
const key = INDEXNOW.key;
const keyLocation = `${origin}/${key}.txt`;
const MAX_URLS_PER_REQUEST = 10000;
const MAX_ATTEMPTS = 4;

const summary = [];
const log = (message) => {
  console.log(`indexnow: ${message}`);
  summary.push(`- ${message}`);
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** fetch with a hard timeout so no request can hang a CI runner. */
const fetchWithTimeout = (url, options = {}, timeoutMs = 20000) =>
  fetch(url, { ...options, signal: AbortSignal.timeout(timeoutMs) });

/* -------------------------------------------------------------------------- */
/*  What changed                                                              */
/* -------------------------------------------------------------------------- */

/** Shared files whose change alters every page's markup, styles or behaviour. */
const GLOBAL_PATTERNS = [
  /^src\/components\//,
  /^src\/layouts\//,
  /^src\/styles\//,
  /^src\/scripts\//,
  /^src\/lib\//,
  /^src\/data\//,
  /^astro\.config\.mjs$/,
  /^package\.json$/,
  /^package-lock\.json$/,
  /^public\/theme\.js$/,
  /^public\/_headers$/,
  /^public\/_redirects$/,
  /^public\/site\.webmanifest$/,
  /^public\/fonts\//,
  /^public\/brand\//,
  /^public\/og\//,
  /^public\/favicon/,
];

/** Files that never change a page's content, even though they live in src/data. */
const IGNORED_FILES = new Set(['src/data/errors.ts']);

/** Static pages and the URLs that render them. */
const PAGE_FILES = {
  'src/pages/index.astro': ['/'],
  'src/pages/games/index.astro': ['/', '/games/'],
  'src/pages/faq.astro': ['/faq/'],
  'src/pages/free-online-games.astro': ['/free-online-games/'],
  'src/pages/browser-games.astro': ['/browser-games/'],
  'src/pages/no-download-games.astro': ['/no-download-games/'],
  'src/pages/games-for-kids.astro': ['/games-for-kids/'],
  'src/pages/press.astro': ['/press/'],
  'src/pages/about.astro': ['/about/'],
  'src/pages/contact.astro': ['/contact/'],
  'src/pages/privacy.astro': ['/privacy/'],
  'src/pages/terms.astro': ['/terms/'],
  'src/pages/updates/index.astro': ['/updates/'],
};

/** Paths that are never submitted: noindex templates, assets and files. */
function isIndexablePath(pathname) {
  if (!pathname.startsWith('/')) return false;
  if (pathname.startsWith('/styleguide')) return false;
  if (pathname === '/404' || pathname === '/404.html' || pathname === '/404/') return false;
  if (/^\/(4\d\d|5\d\d|4xx|5xx)(\/|$)/.test(pathname)) return false;
  if (pathname.startsWith('/cloudflare/')) return false;
  if (/\.(xml|txt|json|js|css|png|jpg|jpeg|webp|avif|svg|ico|woff2|webmanifest)$/.test(pathname)) {
    return false;
  }
  return true;
}

function normalisePath(url) {
  const parsed = new URL(url, `${origin}/`);
  if (parsed.host !== host) return null;
  let pathname = parsed.pathname;
  if (!pathname.endsWith('/') && !path.extname(pathname)) pathname += '/';
  return isIndexablePath(pathname) ? pathname : null;
}

function git(args) {
  return execFileSync('git', args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

/** Returns the changed files, or null when history is unavailable (→ submit all). */
function changedFiles(range) {
  const parts = range.includes('...') ? range.split('...') : range.split('..');
  const from = parts[0] ?? '';
  const to = parts[1] || 'HEAD';
  if (!from || /^0+$/.test(from)) return null;
  try {
    git(['cat-file', '-e', `${from}^{commit}`]);
    git(['cat-file', '-e', `${to}^{commit}`]);
    const out = git(['diff', '--name-only', '--diff-filter=ACMRDT', from, to]);
    return out ? out.split(/\r?\n/).filter(Boolean) : [];
  } catch (error) {
    log(`git diff ${from}..${to} failed (${error.message.split('\n')[0]}); treating as a full-site change`);
    return null;
  }
}

/** Maps changed files to site paths, or 'ALL' when the whole site changed. */
function mapChangedFiles(files) {
  const urls = new Set();
  for (const file of files) {
    if (IGNORED_FILES.has(file)) continue;
    if (GLOBAL_PATTERNS.some((pattern) => pattern.test(file))) return 'ALL';

    if (file.startsWith('src/content/games/') && file.endsWith('.json')) {
      const slug = path.basename(file, '.json');
      urls.add(`/games/${slug}/`);
      urls.add('/games/');
      urls.add('/');
      continue;
    }
    if (file.startsWith('src/content/updates/') && /\.(md|mdx)$/.test(file)) {
      urls.add('/updates/');
      continue;
    }
    if (file.startsWith('src/pages/')) {
      if (PAGE_FILES[file]) {
        PAGE_FILES[file].forEach((url) => urls.add(url));
        continue;
      }
      if (file === 'src/pages/games/[slug].astro') return 'ALL';
      // Any other page file: /path/file.astro → /path/file/ (also covers deleted pages,
      // which must be submitted so engines recrawl and drop them).
      const rel = file.slice('src/pages/'.length).replace(/\.astro$/, '');
      if (file.endsWith('.astro') && !rel.includes('[') && rel !== '404') {
        let pathname = rel === 'index' ? '/' : `/${rel}/`;
        if (pathname.endsWith('/index/')) pathname = pathname.slice(0, -'index/'.length);
        if (isIndexablePath(pathname)) urls.add(pathname);
      }
    }
  }
  return urls;
}

/* -------------------------------------------------------------------------- */
/*  Production probes                                                         */
/* -------------------------------------------------------------------------- */

async function waitForDeploy(commit, seconds) {
  if (!commit || seconds <= 0 || commit === 'local') {
    return { confirmed: false, reason: 'not requested' };
  }
  const deadline = Date.now() + seconds * 1000;
  let attempt = 0;
  while (Date.now() < deadline) {
    attempt += 1;
    try {
      const response = await fetchWithTimeout(`${deployOrigin}/deploy.json?t=${Date.now()}`, {
        headers: { 'cache-control': 'no-cache' },
      });
      if (response.ok) {
        const data = await response.json();
        const deployed = String(data.commit ?? '');
        if (
          deployed === commit ||
          deployed.startsWith(commit.slice(0, 7)) ||
          commit.startsWith(deployed.slice(0, 7))
        ) {
          log(`Cloudflare Pages is serving commit ${commit.slice(0, 7)} (built ${data.builtAt})`);
          return { confirmed: true };
        }
        log(`attempt ${attempt}: production reports ${deployed.slice(0, 7)}, waiting for ${commit.slice(0, 7)}…`);
      } else {
        log(`attempt ${attempt}: /deploy.json returned HTTP ${response.status}; waiting…`);
      }
    } catch (error) {
      log(`attempt ${attempt}: ${error.message}; waiting…`);
    }
    if (Date.now() + 15000 > deadline) break;
    await sleep(15000);
  }
  return { confirmed: false, reason: 'timeout' };
}

async function keyFileStatus() {
  try {
    const response = await fetchWithTimeout(`${keyLocation}?t=${Date.now()}`, { redirect: 'follow' }, 15000);
    if (!response.ok) return { ok: false, reason: `HTTP ${response.status}` };
    const body = await response.text();
    if (body.trim() !== key) return { ok: false, reason: 'file contents do not match the key' };
    return { ok: true };
  } catch (error) {
    return { ok: false, reason: error.message };
  }
}

async function sitemapUrls() {
  const response = await fetchWithTimeout(`${origin}/sitemap.xml?t=${Date.now()}`, {
    headers: { accept: 'application/xml' },
  });
  if (!response.ok) throw new Error(`Could not read ${origin}/sitemap.xml (HTTP ${response.status})`);
  const xml = await response.text();
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map((match) => {
      try {
        const parsed = new URL(match[1].trim());
        if (parsed.host !== host && parsed.host !== INDEXNOW.host) return null;
        if (parsed.pathname.startsWith('/sitemap')) return null;
        if (!isIndexablePath(parsed.pathname)) return null;
        return `${origin}${parsed.pathname}`;
      } catch {
        return null;
      }
    })
    .filter(Boolean);
  if (urls.length === 0) throw new Error(`${origin}/sitemap.xml contains no URLs`);
  return urls;
}

/* -------------------------------------------------------------------------- */
/*  Submit                                                                    */
/* -------------------------------------------------------------------------- */

async function submit(urlList) {
  const payload = {
    host,
    key,
    keyLocation,
    urlList: urlList.slice(0, MAX_URLS_PER_REQUEST),
  };
  const body = JSON.stringify(payload, null, 2);

  if (dryRun) {
    console.log(body);
    log(`dry run: would submit ${payload.urlList.length} URL(s) to ${endpoint}`);
    return { status: 0, text: 'dry-run' };
  }

  let lastStatus = 0;
  let lastText = '';
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    let response;
    try {
      response = await fetchWithTimeout(
        endpoint,
        {
          method: 'POST',
          headers: {
            'content-type': 'application/json; charset=utf-8',
            'user-agent': `CeptileGames-IndexNow/1.0 (+${INDEXNOW.origin}/)`,
          },
          body,
        },
        25000,
      );
    } catch (error) {
      lastStatus = 0;
      lastText = error.message;
      log(`attempt ${attempt}: network error (${error.message})`);
      if (attempt < MAX_ATTEMPTS) await sleep(retryMs * attempt);
      continue;
    }

    lastStatus = response.status;
    lastText = (await response.text().catch(() => '')).slice(0, 300);

    if (response.status === 200 || response.status === 202 || response.status === 204) {
      return { status: response.status, text: lastText };
    }
    if (response.status === 400 || response.status === 403 || response.status === 422) {
      return { status: response.status, text: lastText };
    }
    // 429 rate limit or 5xx: back off and retry.
    log(`attempt ${attempt}: HTTP ${response.status}${lastText ? ` — ${lastText}` : ''}`);
    if (attempt < MAX_ATTEMPTS) await sleep(retryMs * attempt);
  }
  return { status: lastStatus, text: lastText };
}

/* -------------------------------------------------------------------------- */
/*  Main                                                                      */
/* -------------------------------------------------------------------------- */

async function finish(code) {
  const seconds = ((Date.now() - startedAt) / 1000).toFixed(1);
  console.log(`indexnow: finished in ${seconds}s with exit code ${code}`);
  if (summaryFile) {
    await appendFile(summaryFile, `\n### IndexNow\n\n${summary.join('\n')}\n`, 'utf8').catch(() => {});
  }
  process.exit(code);
}

async function main() {
  const all = flag('all');
  const urlsArg = value('urls');
  const changedArg = value('changed');

  if (dryRun) log('dry run — nothing will be sent');
  log(`origin ${origin}, endpoint ${endpoint}`);

  // 1. Wait until production is serving the commit we are about to announce.
  if (expectedCommit && waitSeconds > 0 && expectedCommit !== 'local') {
    const result = await waitForDeploy(expectedCommit, waitSeconds);
    if (!result.confirmed) {
      log(`production did not report commit ${expectedCommit.slice(0, 7)} in time; skipping this run (no URLs submitted)`);
      return finish(0);
    }
  }

  // 2. The key file must be live at keyLocation with exactly the key in it.
  if (!dryRun) {
    const keyStatus = await keyFileStatus();
    if (!keyStatus.ok) {
      // While the custom domain DNS is still pending the canonical host does
      // not resolve. Skip cleanly so the workflow stays green; the next push,
      // manual run or scheduled run submits once DNS is live.
      const pending = /fetch failed|ENOTFOUND|EAI_AGAIN|ETIMEDOUT|HTTP 404|HTTP 5\d\d/i.test(keyStatus.reason);
      if (pending) {
        log(`key file not reachable yet at ${keyLocation} (${keyStatus.reason}); skipping until the custom domain is live`);
        return finish(0);
      }
      log(`key file check failed at ${keyLocation}: ${keyStatus.reason}`);
      return finish(1);
    }
    log(`key file verified at ${keyLocation}`);
  }

  // 3. Work out the URL list.
  let paths = [];
  let reason = '';

  if (all) {
    const urls = await sitemapUrls();
    paths = urls.map((url) => new URL(url).pathname);
    reason = 'full sitemap requested (--all)';
  } else if (urlsArg) {
    paths = urlsArg
      .split(',')
      .map((item) => normalisePath(item.trim()))
      .filter(Boolean);
    reason = 'explicit --urls list';
  } else if (changedArg !== undefined) {
    const files = changedFiles(changedArg);
    if (files === null) {
      const urls = await sitemapUrls();
      paths = urls.map((url) => new URL(url).pathname);
      reason = `full sitemap: no usable git history for ${changedArg}`;
    } else {
      const mapped = mapChangedFiles(files);
      if (mapped === 'ALL') {
        const urls = await sitemapUrls();
        paths = urls.map((url) => new URL(url).pathname);
        reason = `full sitemap: ${files.length} file(s) changed, including shared templates or data`;
      } else {
        paths = [...mapped];
        reason = `${files.length} file(s) changed in ${changedArg}`;
      }
    }
  } else {
    console.error('Usage: node scripts/indexnow.mjs --all | --changed=<from>..<to> | --urls=/a/,/b/');
    return finish(1);
  }

  paths = [...new Set(paths)].filter(Boolean);
  const urlList = paths.map((pathname) => `${origin}${pathname}`);

  log(reason);
  if (urlList.length === 0) {
    log('nothing to submit: no indexable page changed');
    return finish(0);
  }

  log(`submitting ${urlList.length} URL(s): ${paths.join(' ')}`);
  const result = await submit(urlList);

  if (result.status === 200 || result.status === 202 || result.status === 204 || result.status === 0) {
    const label =
      result.status === 0
        ? 'payload built (dry run)'
        : result.status === 204
          ? 'accepted (204, nothing new to process)'
          : result.status === 202
            ? 'accepted (202, key validation pending)'
            : 'accepted (200)';
    log(`IndexNow: ${label}`);
    return finish(0);
  }

  const explanations = {
    400: 'the request was malformed',
    403: 'the key is not valid for this host — check keyLocation',
    422: 'a URL or keyLocation is not on the host',
    429: 'rate limited — try again later',
  };
  log(
    `IndexNow rejected the submission: HTTP ${result.status}${explanations[result.status] ? ` (${explanations[result.status]})` : ''}${result.text ? ` — ${result.text}` : ''}`,
  );
  return finish(1);
}

try {
  await main();
} catch (error) {
  console.error(`indexnow: fatal: ${error.message}`);
  summary.push(`- fatal: ${error.message}`);
  await finish(1);
}
