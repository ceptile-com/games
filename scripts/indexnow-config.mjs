/**
 * IndexNow settings for games.ceptile.com — the single source of truth.
 *
 * - The key is public by design: IndexNow verifies ownership by fetching
 *   https://games.ceptile.com/<key>.txt and comparing its contents with `key`.
 * - `scripts/build-indexnow.mjs` writes public/<key>.txt from this file on
 *   every build, and `scripts/indexnow.mjs` submits changed URLs with it.
 * - Rotate by replacing `key`; the build removes the old key file.
 */
export const INDEXNOW = {
  host: 'games.ceptile.com',
  origin: 'https://games.ceptile.com',
  key: '73ac616ba9474820cb8b62ea4016e3a3',
  /** Shared endpoint: forwards to every participating engine (Bing, Yandex, Seznam, Naver, Yep, Amazon). */
  endpoint: 'https://api.indexnow.org/indexnow',
  /** Where the key file is served from. Must be on the same host as the submitted URLs. */
  keyLocation: 'https://games.ceptile.com/73ac616ba9474820cb8b62ea4016e3a3.txt',
};

export default INDEXNOW;
