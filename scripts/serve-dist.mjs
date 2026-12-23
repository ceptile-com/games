/**
 * Local preview that behaves like Cloudflare Pages:
 * directory index resolution, trailing-slash redirects, 404.html and the
 * public/_headers rules (CSP, HSTS, caching) applied to every response.
 *
 *   node scripts/serve-dist.mjs [port]
 */
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(process.cwd(), 'dist');
const port = Number(process.argv[2] ?? 4321);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.avif': 'image/avif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
};

/** Parse _headers into [{ pattern, headers }] (Cloudflare Pages subset). */
async function loadHeaderRules() {
  const rules = [];
  let raw = '';
  try {
    raw = await readFile(path.join(root, '_headers'), 'utf8');
  } catch {
    return rules;
  }
  let current = null;
  for (const line of raw.split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    if (!/^\s/.test(line)) {
      current = { pattern: line.trim(), headers: [] };
      rules.push(current);
    } else if (current) {
      const index = line.indexOf(':');
      if (index > 0) {
        current.headers.push([line.slice(0, index).trim(), line.slice(index + 1).trim()]);
      }
    }
  }
  return rules;
}

/** Cloudflare Pages splat matching: * matches any run of characters. */
function matches(pattern, pathname) {
  if (!pattern.includes('*')) return pattern === pathname;
  const escaped = pattern
    .split('*')
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
    .join('.*');
  return new RegExp(`^${escaped}$`).test(pathname);
}

const headerRules = await loadHeaderRules();

async function resolveFile(pathname) {
  const clean = decodeURIComponent(pathname).replace(/\\/g, '/');
  if (clean.includes('..')) return null;
  const target = path.join(root, clean);
  try {
    const info = await stat(target);
    if (info.isDirectory()) {
      const index = path.join(target, 'index.html');
      await stat(index);
      return index;
    }
    return target;
  } catch {
    return null;
  }
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://localhost:${port}`);
  let pathname = url.pathname;

  // Pages normalises directory URLs to a trailing slash.
  if (!path.extname(pathname) && !pathname.endsWith('/')) {
    const asDir = await resolveFile(`${pathname}/`);
    if (asDir) {
      res.writeHead(308, { Location: `${pathname}/${url.search}` });
      res.end();
      return;
    }
  }

  let file = await resolveFile(pathname);
  let status = 200;

  if (!file && pathname.endsWith('/')) {
    const html = await resolveFile(`${pathname}index.html`);
    file = html ?? null;
  }

  if (!file) {
    file = path.join(root, '404.html');
    status = 404;
  }

  let body;
  try {
    body = await readFile(file);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }

  const headers = {
    'Content-Type': MIME[path.extname(file).toLowerCase()] ?? 'application/octet-stream',
  };
  for (const rule of headerRules) {
    if (matches(rule.pattern, pathname)) {
      for (const [name, value] of rule.headers) headers[name] = value;
    }
  }

  res.writeHead(status, headers);
  res.end(req.method === 'HEAD' ? undefined : body);
});

server.listen(port, () => {
  console.log(`Ceptile Games dist preview on http://localhost:${port}`);
});
