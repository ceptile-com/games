// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

/**
 * Local development only.
 *
 * Astro's dev server answers a page-like path with no trailing slash (for
 * example `/nope` or `/games`) with its own "404: Not Found" template because
 * trailingSlash is "always". Cloudflare Pages never shows that: it redirects
 * directory URLs to `/games/` and serves dist/404.html for every missing
 * address, slash or not. Adding the trailing slash internally lets
 * src/pages/404.astro answer with the branded page and a real 404 status in
 * development too. The production build is not touched.
 *
 * (`astro preview` strips user Vite plugins and cannot be patched this way, so
 * `npm run preview` runs scripts/serve-dist.mjs, which behaves like Pages.)
 */
/** @param {string} pathname */
const isInternalPath = (pathname) =>
  pathname.startsWith('/@') ||
  pathname.startsWith('/_') ||
  pathname.startsWith('/node_modules/') ||
  pathname.includes('/__') ||
  /\.[a-zA-Z0-9]+$/.test(pathname);

/** @param {any} middlewares Connect server from Vite (dev only) */
function installMissingRouteNormalizer(middlewares) {
  /**
   * @param {import('node:http').IncomingMessage} req
   * @param {import('node:http').ServerResponse} _res
   * @param {() => void} next
   */
  const middleware = (req, _res, next) => {
    const raw = req.url ?? '';
    const queryAt = raw.indexOf('?');
    const pathname = queryAt === -1 ? raw : raw.slice(0, queryAt);
    const search = queryAt === -1 ? '' : raw.slice(queryAt);
    const eligible =
      (req.method === 'GET' || req.method === 'HEAD') &&
      pathname !== '' &&
      pathname !== '/' &&
      !pathname.endsWith('/') &&
      !isInternalPath(pathname);
    if (eligible) req.url = `${pathname}/${search}`;
    next();
  };

  middlewares.use(middleware);
  // Astro and Vite install their routing middleware at the front of the
  // stack, so move ours ahead of them after those have been registered.
  /** @type {Array<{ handle: unknown }>} */
  const stack = middlewares.stack;
  const layer = stack.pop();
  if (layer) stack.unshift(layer);
}

const missingRoutes = {
  name: 'ceptile-missing-routes',
  /** @param {any} server Vite dev server */
  configureServer(server) {
    return () => installMissingRouteNormalizer(server.middlewares);
  },
};

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  site: 'https://games.ceptile.com',
  output: 'static',
  trailingSlash: 'always',
  // Locales follow the Astro i18n guide: English at "/", every other language
  // at "/<code>/". Translation content lives in src/i18n/.
  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'hi', 'es', 'ja', 'fr', 'de', 'pt-br', 'ko', 'it', 'zh-cn', 'zh-tw', 'ar', 'ru'],
    routing: { prefixDefaultLocale: false },
  },
  compressHTML: true,
  build: {
    format: 'directory',
    // Keep every byte of CSS in a cacheable file so the CSP can stay strict (style-src 'self').
    inlineStylesheets: 'never',
  },
  prefetch: {
    // Hovering any internal link prefetches (and, where supported, prerenders)
    // that page. Cross-origin links and the current page are always skipped.
    prefetchAll: true,
    defaultStrategy: 'hover',
  },
  experimental: {
    // Use the Speculation Rules API where the browser supports it (Chromium),
    // falling back to <link rel="prefetch"> elsewhere. The CSP allows only
    // speculation rules inline via 'inline-speculation-rules'.
    clientPrerender: true,
  },
  // The sitemap lives in src/pages/sitemap.xml.ts + src/lib/sitemap.ts, where
  // each URL's <lastmod> is the real date its content changed.
  vite: {
    plugins: [tailwindcss(), missingRoutes],
    build: {
      // Never inline JS into HTML: scripts stay as cacheable files so the CSP
      // can keep script-src 'self' with no inline exceptions.
      assetsInlineLimit: 0,
      // Lightning CSS minifier: faster and produces smaller CSS than esbuild.
      cssMinify: 'lightningcss',
    },
  },
});
