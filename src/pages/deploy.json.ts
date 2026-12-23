import type { APIRoute } from 'astro';
import { SITE } from '../data/site';

/**
 * /deploy.json — the commit this build came from.
 *
 * The IndexNow workflow (scripts/indexnow.mjs --wait) polls this file until
 * production reports the commit it is about to announce, so search engines are
 * only pinged after Cloudflare Pages has finished deploying that commit.
 *
 * Cloudflare Pages sets CF_PAGES_COMMIT_SHA; GitHub Actions sets GITHUB_SHA.
 */
export const GET: APIRoute = () => {
  const env = process.env;
  const payload = {
    site: SITE.url,
    commit: env.CF_PAGES_COMMIT_SHA ?? env.GITHUB_SHA ?? 'local',
    branch: env.CF_PAGES_BRANCH ?? env.GITHUB_REF_NAME ?? 'local',
    builtAt: new Date().toISOString(),
  };

  return new Response(`${JSON.stringify(payload, null, 2)}\n`, {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });
};
