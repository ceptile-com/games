/* Ceptile Games — early appearance bootstrap.
   Runs synchronously in <head>, before first paint, so the saved theme, text
   size and motion preference are applied without a flash. Kept as a separate
   same-origin file so the strict CSP (script-src 'self') needs no inline script. */
(function () {
  var KEY = 'ceptile-games:settings';
  var root = document.documentElement;
  var saved = {};

  try {
    saved = JSON.parse(window.localStorage.getItem(KEY) || '{}') || {};
  } catch (error) {
    saved = {};
  }

  var prefersLight = false;
  try {
    prefersLight = Boolean(
      window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches,
    );
  } catch (error) {
    prefersLight = false;
  }

  var theme =
    saved.theme === 'light' || saved.theme === 'dark'
      ? saved.theme
      : prefersLight
        ? 'light'
        : 'dark';

  var size = Number(saved.size);
  if (!(size >= 0 && size <= 4 && Math.floor(size) === size)) {
    size = 1;
  }

  root.setAttribute('data-theme', theme);
  root.setAttribute('data-size', String(size));

  if (saved.motion === 'reduced') {
    root.setAttribute('data-motion', 'reduced');
  }

  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', theme === 'light' ? '#f4f5f7' : '#101014');
  }
})();
