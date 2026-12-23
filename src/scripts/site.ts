/**
 * Every interactivity the site needs, in one small module.
 * Everything here is progressive enhancement: each page is complete and
 * readable without JavaScript, and any failure is caught and ignored.
 */

type SortKey = 'featured' | 'newest' | 'updated' | 'az';
type ThemeChoice = 'system' | 'light' | 'dark';
type MotionChoice = 'system' | 'reduced';

interface Settings {
  theme: ThemeChoice;
  size: number;
  motion: MotionChoice;
}

interface GameIndexItem {
  id: string;
  name: string;
  tagline: string;
  url: string;
  href: string;
  playLabel: string;
  host: string;
}

const SORT_KEYS: SortKey[] = ['featured', 'newest', 'updated', 'az'];
const PLAYED_KEY = 'ceptile-games:played';
const SAVED_KEY = 'ceptile-games:saved';
const SETTINGS_KEY = 'ceptile-games:settings';
const SIZE_LABELS = ['Small', 'Default', 'Large', 'Larger', 'Largest'];
const THEME_COLOR = { dark: '#101014', light: '#f4f5f7' } as const;
const SAVED_EVENT = 'ceptile:saved';

let savedCache: string[] = [];

/* -------------------------------------------------------------------------- */
/*  Small helpers                                                             */
/* -------------------------------------------------------------------------- */

function readStoredList(key: string): string[] {
  try {
    const raw = window.localStorage.getItem(key);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function writeStoredList(key: string, list: string[]): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(list));
  } catch {
    /* Storage can be blocked by the browser; the feature works for this page view. */
  }
}

/** Announces a short message to assistive technology through the layout's live region. */
function announce(message: string): void {
  const region = document.querySelector<HTMLElement>('[data-live-region]');
  if (!region) return;
  region.textContent = '';
  window.setTimeout(() => {
    region.textContent = message;
  }, 30);
}

/* -------------------------------------------------------------------------- */
/*  Mobile navigation                                                         */
/* -------------------------------------------------------------------------- */

function initHeaderMenu(): void {
  const menu = document.querySelector<HTMLDetailsElement>('[data-mobile-menu]');
  if (!menu) return;

  const summary = menu.querySelector('summary');

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      summary?.focus();
    }
  });

  document.addEventListener('click', (event) => {
    if (menu.open && event.target instanceof Node && !menu.contains(event.target)) {
      menu.open = false;
    }
  });

  menu.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      menu.open = false;
    });
  });
}

/* -------------------------------------------------------------------------- */
/*  Appearance & display settings: theme, text size, reduced motion           */
/* -------------------------------------------------------------------------- */

function readSettings(): Settings {
  const fallback: Settings = { theme: 'system', size: 1, motion: 'system' };
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return fallback;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return fallback;
    const record = parsed as Record<string, unknown>;
    const theme: ThemeChoice =
      record.theme === 'light' || record.theme === 'dark' || record.theme === 'system'
        ? record.theme
        : 'system';
    const sizeValue = Number(record.size);
    const size =
      Number.isInteger(sizeValue) && sizeValue >= 0 && sizeValue <= 4 ? sizeValue : 1;
    const motion: MotionChoice = record.motion === 'reduced' ? 'reduced' : 'system';
    return { theme, size, motion };
  } catch {
    return fallback;
  }
}

function writeSettings(settings: Settings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    /* Storage can be blocked; settings still apply for this page view. */
  }
}

function resolveTheme(choice: ThemeChoice): 'dark' | 'light' {
  if (choice === 'dark' || choice === 'light') return choice;
  try {
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

function applySettings(settings: Settings): void {
  const root = document.documentElement;
  const theme = resolveTheme(settings.theme);
  const size = String(settings.size);

  root.setAttribute('data-theme', theme);
  root.setAttribute('data-size', size);
  if (settings.motion === 'reduced') {
    root.setAttribute('data-motion', 'reduced');
  } else {
    root.removeAttribute('data-motion');
  }

  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', THEME_COLOR[theme]);

  document
    .querySelectorAll<HTMLInputElement>('input[name="theme"][data-setting="theme"]')
    .forEach((radio) => {
      radio.checked = radio.value === settings.theme;
    });

  const slider = document.querySelector<HTMLInputElement>('[data-setting="size"]');
  if (slider) slider.value = size;

  const output = document.querySelector<HTMLElement>('[data-size-value]');
  if (output) output.textContent = SIZE_LABELS[settings.size] ?? SIZE_LABELS[1] ?? 'Default';

  const motion = document.querySelector<HTMLInputElement>('[data-setting="motion"]');
  if (motion) motion.checked = settings.motion === 'reduced';
}

function initAppearance(): void {
  const panel = document.querySelector<HTMLDetailsElement>('[data-appearance-menu]');
  if (!panel) return;

  const summary = panel.querySelector('summary');
  const status = document.querySelector<HTMLElement>('[data-settings-status]');

  const update = (partial: Partial<Settings>, message: string): void => {
    const next = { ...readSettings(), ...partial };
    writeSettings(next);
    applySettings(next);
    if (status) status.textContent = message;
  };

  // Reflect whatever /theme.js resolved (or defaults) into the controls.
  applySettings(readSettings());

  panel
    .querySelectorAll<HTMLInputElement>('input[name="theme"][data-setting="theme"]')
    .forEach((radio) => {
      radio.addEventListener('change', () => {
        if (!radio.checked) return;
        const value = radio.value as ThemeChoice;
        update({ theme: value }, `Theme set to ${value}.`);
      });
    });

  const slider = panel.querySelector<HTMLInputElement>('[data-setting="size"]');
  slider?.addEventListener('input', () => {
    const size = Number(slider.value);
    update({ size }, `Text size set to ${SIZE_LABELS[size] ?? 'Default'}.`);
  });

  const motion = panel.querySelector<HTMLInputElement>('[data-setting="motion"]');
  motion?.addEventListener('change', () => {
    const value: MotionChoice = motion.checked ? 'reduced' : 'system';
    update({ motion: value }, value === 'reduced' ? 'Reduced motion on.' : 'Reduced motion off.');
  });

  panel.querySelector<HTMLButtonElement>('[data-settings-reset]')?.addEventListener('click', () => {
    const defaults: Settings = { theme: 'system', size: 1, motion: 'system' };
    writeSettings(defaults);
    applySettings(defaults);
    if (status) status.textContent = 'Appearance settings reset.';
  });

  try {
    window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => {
      const current = readSettings();
      if (current.theme === 'system') applySettings(current);
    });
  } catch {
    /* Older browsers: the saved choice still applies. */
  }

  window.addEventListener('storage', (event) => {
    if (event.key === SETTINGS_KEY) applySettings(readSettings());
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && panel.open) {
      panel.open = false;
      summary?.focus();
    }
  });

  document.addEventListener('click', (event) => {
    if (panel.open && event.target instanceof Node && !panel.contains(event.target)) {
      panel.open = false;
    }
  });
}

/* -------------------------------------------------------------------------- */
/*  My games: save / unsave games in localStorage                             */
/* -------------------------------------------------------------------------- */

function syncSavedButtons(saved: string[]): void {
  document.querySelectorAll<HTMLButtonElement>('[data-save-game]').forEach((button) => {
    const id = button.dataset.saveGame ?? '';
    const name = button.dataset.gameName ?? 'this game';
    const pressed = saved.includes(id);
    const label = pressed
      ? `Remove ${name} from My games`
      : `Save ${name} to My games`;

    button.setAttribute('aria-pressed', String(pressed));
    button.setAttribute('aria-label', label);
    button.title = label;
    button.querySelector('[data-save-icon-off]')?.classList.toggle('hidden', pressed);
    button.querySelector('[data-save-icon-on]')?.classList.toggle('hidden', !pressed);

    const text = button.querySelector<HTMLElement>('[data-save-text]');
    if (text) text.textContent = pressed ? 'Saved to My games' : 'Save to My games';
  });

  const count = document.querySelector<HTMLElement>('[data-saved-count]');
  if (count) count.textContent = `(${saved.length})`;
}

function initSaved(): void {
  savedCache = readStoredList(SAVED_KEY);
  syncSavedButtons(savedCache);

  document.addEventListener('click', (event) => {
    const button =
      event.target instanceof Element
        ? event.target.closest<HTMLButtonElement>('[data-save-game]')
        : null;
    const id = button?.dataset.saveGame;
    if (!button || !id) return;

    const wasSaved = savedCache.includes(id);
    savedCache = wasSaved ? savedCache.filter((item) => item !== id) : [id, ...savedCache];
    writeStoredList(SAVED_KEY, savedCache);
    syncSavedButtons(savedCache);

    const name = button.dataset.gameName ?? 'Game';
    announce(wasSaved ? `${name} removed from My games.` : `${name} saved to My games.`);
    window.dispatchEvent(new CustomEvent(SAVED_EVENT, { detail: savedCache }));
  });

  window.addEventListener('storage', (event) => {
    if (event.key !== SAVED_KEY) return;
    savedCache = readStoredList(SAVED_KEY);
    syncSavedButtons(savedCache);
    window.dispatchEvent(new CustomEvent(SAVED_EVENT, { detail: savedCache }));
  });
}

/* -------------------------------------------------------------------------- */
/*  Recently played: "Played before" badges + "Continue playing" strip        */
/* -------------------------------------------------------------------------- */

function readGamesIndex(): GameIndexItem[] {
  const script = document.querySelector<HTMLScriptElement>('script[data-games-index]');
  if (!script?.textContent) return [];
  try {
    const parsed: unknown = JSON.parse(script.textContent);
    return Array.isArray(parsed) ? (parsed as GameIndexItem[]) : [];
  } catch {
    return [];
  }
}

function syncPlayedBadges(played: string[]): void {
  document.querySelectorAll<HTMLElement>('[data-played-badge]').forEach((badge) => {
    if (badge.dataset.playedBadge && played.includes(badge.dataset.playedBadge)) {
      badge.classList.remove('hidden');
    }
  });
}

function renderRecentStrip(played: string[]): void {
  const section = document.querySelector<HTMLElement>('[data-recent-section]');
  const list = document.querySelector<HTMLElement>('[data-recent-list]');
  if (!section || !list) return;

  const index = readGamesIndex();
  const items = played
    .map((id) => index.find((game) => game.id === id))
    .filter((game): game is GameIndexItem => Boolean(game));

  list.replaceChildren();
  if (items.length === 0) {
    section.classList.add('hidden');
    return;
  }

  for (const game of items) {
    const li = document.createElement('li');
    li.className = 'panel flex min-w-0 items-center justify-between gap-4 p-4';

    const link = document.createElement('a');
    link.href = game.href;
    link.className = 'min-w-0 flex-1 rounded-control';
    link.title = `Open the ${game.name} page`;
    const name = document.createElement('span');
    name.className =
      'block truncate font-display text-[1.0625rem] font-semibold tracking-[-0.01em] text-ink';
    name.textContent = game.name;
    const tag = document.createElement('span');
    tag.className = 'mt-0.5 block truncate text-small text-ink-muted';
    tag.textContent = game.tagline;
    link.append(name, tag);

    const play = document.createElement('a');
    play.href = game.url;
    play.target = '_blank';
    play.rel = 'noopener';
    play.className = 'btn btn-primary btn-sm shrink-0';
    play.dataset.playGame = game.id;
    play.title = `Play ${game.name} at ${game.host} (opens in a new tab)`;
    play.textContent = game.playLabel || 'Play';
    const sr = document.createElement('span');
    sr.className = 'sr-only';
    sr.textContent = ' (opens in a new tab)';
    play.append(sr);

    li.append(link, play);
    list.append(li);
  }

  section.classList.remove('hidden');
}

function initRecent(): void {
  const refresh = (): void => {
    const played = readStoredList(PLAYED_KEY);
    syncPlayedBadges(played);
    renderRecentStrip(played);
  };

  refresh();

  document.addEventListener('click', (event) => {
    const target =
      event.target instanceof Element
        ? event.target.closest<HTMLElement>('[data-play-game]')
        : null;
    const id = target?.dataset.playGame;
    if (!id) return;
    const played = [id, ...readStoredList(PLAYED_KEY).filter((item) => item !== id)].slice(0, 8);
    writeStoredList(PLAYED_KEY, played);
    refresh();
  });

  window.addEventListener('storage', (event) => {
    if (event.key === PLAYED_KEY) refresh();
  });
}

/* -------------------------------------------------------------------------- */
/*  Share tool: copy the current address to the clipboard                     */
/* -------------------------------------------------------------------------- */

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* Permission denied or insecure context: try the legacy path below. */
  }
  try {
    const field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.top = '0';
    field.style.left = '0';
    field.style.opacity = '0';
    document.body.appendChild(field);
    field.select();
    // Legacy fallback for browsers without the async clipboard API.
    const legacy = (document as unknown as { execCommand?: (command: string) => boolean })
      .execCommand;
    const copied = legacy ? legacy.call(document, 'copy') : false;
    field.remove();
    return copied;
  } catch {
    return false;
  }
}

function initShare(): void {
  const button = document.querySelector<HTMLButtonElement>('[data-share]');
  if (!button) return;

  const label = button.querySelector<HTMLElement>('[data-share-text]');
  const idle = button.querySelector<HTMLElement>('[data-share-icon-idle]');
  const done = button.querySelector<HTMLElement>('[data-share-icon-done]');
  const status = document.querySelector<HTMLElement>('[data-share-status]');
  let timer = 0;

  const reset = (): void => {
    if (label) label.textContent = 'Copy link';
    idle?.classList.remove('hidden');
    done?.classList.add('hidden');
    if (status) status.textContent = '';
  };

  button.addEventListener('click', async () => {
    const copied = await copyToClipboard(window.location.href);
    if (copied) {
      if (label) label.textContent = 'Link copied';
      idle?.classList.add('hidden');
      done?.classList.remove('hidden');
      if (status) status.textContent = 'Link copied to clipboard.';
      window.clearTimeout(timer);
      timer = window.setTimeout(reset, 2200);
    } else if (status) {
      status.textContent = 'Could not copy. Copy the address from your browser bar.';
    }
  });
}

/* -------------------------------------------------------------------------- */
/*  Screenshot gallery: native <dialog> lightbox                              */
/* -------------------------------------------------------------------------- */

function initGallery(): void {
  const dialog = document.querySelector<HTMLDialogElement>('[data-gallery-dialog]');
  if (!dialog) return;

  const slides = Array.from(dialog.querySelectorAll<HTMLElement>('[data-gallery-slide]'));
  const count = dialog.querySelector<HTMLElement>('[data-gallery-count]');
  const openers = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-gallery-open]'));
  if (slides.length === 0) return;

  let index = 0;

  const show = (next: number): void => {
    index = (next + slides.length) % slides.length;
    slides.forEach((slide, position) => {
      slide.hidden = position !== index;
    });
    if (count) count.textContent = `${index + 1} / ${slides.length}`;
  };

  openers.forEach((opener) => {
    opener.addEventListener('click', () => {
      const start = Number(opener.dataset.galleryOpen ?? '0');
      show(Number.isFinite(start) ? start : 0);
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    });
  });

  dialog.querySelector('[data-gallery-prev]')?.addEventListener('click', () => show(index - 1));
  dialog.querySelector('[data-gallery-next]')?.addEventListener('click', () => show(index + 1));
  dialog.querySelector('[data-gallery-close]')?.addEventListener('click', () => {
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
  });

  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      show(index - 1);
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      show(index + 1);
    }
  });

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    }
  });
}

/* -------------------------------------------------------------------------- */
/*  Catalog: search, genre + saved filters, sort, random game, "/" shortcut   */
/* -------------------------------------------------------------------------- */

function initCatalog(): void {
  const root = document.querySelector<HTMLElement>('[data-catalog]');
  if (!root) return;

  const form = root.querySelector<HTMLFormElement>('[data-catalog-controls]');
  const searchInput = root.querySelector<HTMLInputElement>('[data-catalog-search]');
  const sortSelect = root.querySelector<HTMLSelectElement>('[data-catalog-sort]');
  const grid = root.querySelector<HTMLElement>('[data-catalog-grid]');
  const empty = root.querySelector<HTMLElement>('[data-catalog-empty]');
  const count = root.querySelector<HTMLElement>('[data-catalog-count]');
  const clearButton = root.querySelector<HTMLButtonElement>('[data-catalog-clear]');
  const savedButton = root.querySelector<HTMLButtonElement>('[data-filter-saved]');
  const randomButton = root.querySelector<HTMLButtonElement>('[data-random-game]');
  const genreButtons = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-genre]'));

  if (!grid || !searchInput || !sortSelect) return;

  const cards = Array.from(grid.querySelectorAll<HTMLElement>('[data-game-card]'));
  if (cards.length === 0) return;

  const params = new URLSearchParams(window.location.search);
  const initialSort = params.get('sort') as SortKey | null;
  const state = {
    q: params.get('q') ?? '',
    genre: (params.get('genre') ?? '').toLocaleLowerCase('en'),
    sort: initialSort && SORT_KEYS.includes(initialSort) ? initialSort : ('featured' as SortKey),
    saved: false,
  };

  const plural = (n: number) => `${n} ${n === 1 ? 'game' : 'games'}`;

  const compare = (a: HTMLElement, b: HTMLElement): number => {
    if (state.sort === 'az') {
      return (a.dataset.title ?? '').localeCompare(b.dataset.title ?? '', 'en');
    }
    if (state.sort === 'newest') {
      return (b.dataset.released ?? '').localeCompare(a.dataset.released ?? '');
    }
    if (state.sort === 'updated') {
      return (b.dataset.updated ?? '').localeCompare(a.dataset.updated ?? '');
    }
    return Number(a.dataset.order ?? '0') - Number(b.dataset.order ?? '0');
  };

  const syncUrl = (): void => {
    const next = new URLSearchParams();
    const q = state.q.trim();
    if (q) next.set('q', q);
    if (state.genre) next.set('genre', state.genre);
    if (state.sort !== 'featured') next.set('sort', state.sort);
    const query = next.toString();
    const url = `${window.location.pathname}${query ? `?${query}` : ''}`;
    window.history.replaceState(null, '', url);
  };

  const render = (updateUrl = true): void => {
    const query = state.q.trim().toLocaleLowerCase('en');

    const matches = cards.filter((card) => {
      const genreOk =
        !state.genre || (card.dataset.genres ?? '').split('|').includes(state.genre);
      const searchOk = !query || (card.dataset.search ?? '').includes(query);
      const savedOk = !state.saved || savedCache.includes(card.dataset.id ?? '');
      return genreOk && searchOk && savedOk;
    });

    for (const card of cards) card.hidden = !matches.includes(card);
    [...matches].sort(compare).forEach((card) => grid.appendChild(card));

    const filtered = matches.length !== cards.length || state.saved;
    if (empty) empty.hidden = matches.length !== 0;
    if (count) {
      count.textContent = filtered
        ? `Showing ${plural(matches.length)} of ${plural(cards.length)}`
        : `Showing ${plural(cards.length)}`;
    }

    for (const button of genreButtons) {
      button.setAttribute('aria-pressed', String((button.dataset.genre ?? '') === state.genre));
    }
    if (savedButton) savedButton.setAttribute('aria-pressed', String(state.saved));
    searchInput.value = state.q;
    sortSelect.value = state.sort;

    if (updateUrl) syncUrl();
  };

  searchInput.addEventListener('input', () => {
    state.q = searchInput.value;
    render();
  });

  sortSelect.addEventListener('change', () => {
    const value = sortSelect.value as SortKey;
    state.sort = SORT_KEYS.includes(value) ? value : 'featured';
    render();
  });

  for (const button of genreButtons) {
    button.addEventListener('click', () => {
      const genre = button.dataset.genre ?? '';
      state.genre = state.genre === genre ? '' : genre;
      render();
    });
  }

  savedButton?.addEventListener('click', () => {
    state.saved = !state.saved;
    render();
  });

  randomButton?.addEventListener('click', () => {
    const visible = cards.filter((card) => !card.hidden);
    const pool = visible.length > 0 ? visible : cards;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    const href = pick?.dataset.href;
    if (href) window.location.assign(href);
  });

  if (clearButton) {
    clearButton.addEventListener('click', () => {
      state.q = '';
      state.genre = '';
      state.saved = false;
      state.sort = 'featured';
      render();
      searchInput.focus();
    });
  }

  form?.addEventListener('submit', (event) => {
    event.preventDefault();
    state.q = searchInput.value;
    render();
  });

  window.addEventListener('popstate', () => {
    const current = new URLSearchParams(window.location.search);
    state.q = current.get('q') ?? '';
    state.genre = (current.get('genre') ?? '').toLocaleLowerCase('en');
    const sort = current.get('sort') as SortKey | null;
    state.sort = sort && SORT_KEYS.includes(sort) ? sort : 'featured';
    render(false);
  });

  // Press "/" anywhere to jump into the search box.
  document.addEventListener('keydown', (event) => {
    if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
    const target = event.target;
    if (
      target instanceof HTMLElement &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable)
    ) {
      return;
    }
    event.preventDefault();
    searchInput.focus();
  });

  // Keep the saved filter in sync when a game is saved or unsaved on this page.
  window.addEventListener(SAVED_EVENT, () => render(false));

  render(false);
}

/* -------------------------------------------------------------------------- */
/*  Language menus: close on outside click or Escape                          */
/* -------------------------------------------------------------------------- */

function initLanguageMenus(): void {
  const menus = Array.from(document.querySelectorAll<HTMLDetailsElement>('details[data-lang-menu]'));
  if (menus.length === 0) return;

  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Node)) return;
    for (const menu of menus) {
      if (menu.open && !menu.contains(event.target)) menu.open = false;
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    for (const menu of menus) {
      if (!menu.open) continue;
      menu.open = false;
      menu.querySelector('summary')?.focus();
    }
  });
}

/* -------------------------------------------------------------------------- */
/*  Error surface: script faults, connectivity and the error pages            */
/* -------------------------------------------------------------------------- */

let faultNoticeShown = false;

function toastRegion(): HTMLElement {
  const existing = document.querySelector<HTMLElement>('[data-toast-region]');
  if (existing) return existing;
  const region = document.createElement('div');
  region.className = 'toast-region';
  region.dataset.toastRegion = '';
  document.body.append(region);
  return region;
}

interface ToastOptions {
  /** Add a Reload link for faults a refresh can clear. */
  reload?: boolean;
  /** Marks the persistent offline notice so it can be found and removed. */
  offline?: boolean;
}

function showToast(
  role: 'alert' | 'status',
  message: string,
  options: ToastOptions = {},
): HTMLElement {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.setAttribute('role', role);

  const text = document.createElement('p');
  text.className = 'toast-text';
  text.textContent = message;

  const actions = document.createElement('div');
  actions.className = 'toast-actions';

  if (options.reload) {
    const reload = document.createElement('a');
    reload.className = 'btn btn-quiet btn-sm';
    reload.href = '';
    reload.textContent = 'Reload';
    reload.title = 'Reload this page';
    actions.append(reload);
  }

  const dismiss = document.createElement('button');
  dismiss.type = 'button';
  dismiss.className = 'btn btn-quiet btn-sm';
  dismiss.textContent = 'Dismiss';
  dismiss.title = 'Dismiss this message';
  dismiss.addEventListener('click', () => toast.remove());
  actions.append(dismiss);

  toast.append(text, actions);
  if (options.offline) toast.dataset.offlineNotice = '';
  toastRegion().append(toast);
  return toast;
}

/** Uncaught faults never take the page down: they surface one notice with a reload. */
function reportFault(): void {
  if (faultNoticeShown) return;
  faultNoticeShown = true;
  showToast('alert', 'Something on this page failed to run. Reloading usually fixes it.', {
    reload: true,
  });
}

function initErrorSurface(): void {
  window.addEventListener('error', (event) => {
    // Resource failures (an image or stylesheet that did not load) carry no message.
    const message = event instanceof ErrorEvent ? event.message : '';
    if (!message) return;
    if (/ResizeObserver loop/i.test(message)) return;
    reportFault();
  });

  window.addEventListener('unhandledrejection', (event) => {
    const reason: unknown = event.reason;
    const name =
      reason && typeof reason === 'object' && 'name' in reason
        ? String((reason as { name?: unknown }).name)
        : '';
    if (name === 'AbortError') return;
    reportFault();
  });

  const hideOffline = (): void => {
    document.querySelector('[data-offline-notice]')?.remove();
  };

  const showOffline = (): void => {
    if (document.querySelector('[data-offline-notice]')) return;
    showToast(
      'status',
      'You are offline. Pages you have already opened may still work; the rest will load when you are back online.',
      { offline: true },
    );
  };

  window.addEventListener('offline', showOffline);
  window.addEventListener('online', () => {
    hideOffline();
    announce('Back online.');
  });
  if (navigator.onLine === false) showOffline();
}

function readStatusNames(): Record<string, string> {
  const script = document.querySelector<HTMLScriptElement>('script[data-status-names]');
  if (!script?.textContent) return {};
  try {
    const parsed: unknown = JSON.parse(script.textContent);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function initErrorPage(): void {
  const root = document.querySelector<HTMLElement>('[data-error-page]');
  if (!root) return;

  const heading = root.querySelector<HTMLElement>('[data-error-heading]');
  const badge = root.querySelector<HTMLElement>('[data-error-badge]');
  const status = root.querySelector<HTMLElement>('[data-error-status]');
  const pathEl = root.querySelector<HTMLElement>('[data-error-path]');
  const timeEl = root.querySelector<HTMLTimeElement>('[data-error-time]');
  const copyButton = root.querySelector<HTMLButtonElement>('[data-error-copy]');
  const copyLabel = root.querySelector<HTMLElement>('[data-error-copy-text]');
  const report = root.querySelector<HTMLAnchorElement>('[data-error-report]');

  let code = root.dataset.errorCode ?? '';
  let statusText = status?.textContent?.trim() ?? `HTTP ${code}`;

  // The /4xx/ and /5xx/ templates read ?code=429 (or any status) and name it.
  if (root.dataset.errorGeneric !== undefined) {
    const asked = new URLSearchParams(window.location.search).get('code') ?? '';
    const name = readStatusNames()[asked];
    if (/^[45]\d\d$/.test(asked) && name) {
      code = asked;
      statusText = `HTTP ${asked} · ${name}`;
      if (badge) badge.textContent = statusText;
      if (status) status.textContent = statusText;
    }
  }

  const address = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  const now = new Date();
  const stamp = `${now.toISOString().slice(0, 19).replace('T', ' ')} UTC`;
  const fullUrl = `${window.location.origin}${address}`;
  const shownAddress = address.length > 300 ? `${address.slice(0, 297)}…` : address;

  if (pathEl) pathEl.textContent = shownAddress || '/';
  if (timeEl) {
    timeEl.dateTime = now.toISOString();
    timeEl.textContent = stamp;
  }

  const details = [
    'Ceptile Games error',
    `Status: ${statusText}`,
    `Address: ${fullUrl}`,
    `Time: ${stamp}`,
  ].join('\n');

  if (copyButton && copyLabel) {
    copyButton.removeAttribute('hidden');
    copyButton.addEventListener('click', async () => {
      const copied = await copyToClipboard(details);
      copyLabel.textContent = copied ? 'Copied' : 'Copy failed';
      announce(
        copied
          ? 'Error details copied to the clipboard.'
          : 'Could not copy. Select the details and copy them manually.',
      );
      window.setTimeout(() => {
        copyLabel.textContent = 'Copy details';
      }, 2200);
    });
  }

  // The report email carries the details so the visitor only adds what they did.
  if (report) {
    const base = report.getAttribute('href') ?? '';
    const recipient = base.startsWith('mailto:') ? base.slice('mailto:'.length).split('?')[0] : '';
    if (recipient) {
      const subject = `Error ${code} on ${window.location.host}`;
      const body = `What I was doing:\n\n\n---\n${details}\nBrowser: ${navigator.userAgent}`;
      report.href = `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    }
  }

  root.querySelectorAll<HTMLAnchorElement>('[data-error-retry]').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      window.location.reload();
    });
  });

  // Screen readers land on the heading; preventScroll keeps the browser's position.
  try {
    heading?.focus({ preventScroll: true });
  } catch {
    /* Older browsers: skip the focus move. */
  }
}

/* -------------------------------------------------------------------------- */
/*  Mobile app shell: bottom tab bar and service worker                       */
/* -------------------------------------------------------------------------- */

/** The Menu tab in the bottom bar opens the header's mobile menu at the top. */
function initTabBar(): void {
  const toggle = document.querySelector<HTMLButtonElement>('[data-mobile-menu-toggle]');
  const menu = document.querySelector<HTMLDetailsElement>('[data-mobile-menu]');
  if (!toggle || !menu) return;

  toggle.addEventListener('click', (event) => {
    // The header closes the menu on any outside click, so stop this one here.
    event.stopPropagation();
    window.scrollTo(0, 0);
    menu.open = true;
    menu.querySelector<HTMLElement>('a, button')?.focus({ preventScroll: true });
    announce('Menu opened.');
  });
}

/** Registers /sw.js so the site installs as an app and survives offline. */
function initServiceWorker(): void {
  if (!('serviceWorker' in navigator)) return;
  const secure =
    window.location.protocol === 'https:' ||
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1';
  if (!secure) return;

  window.addEventListener(
    'load',
    () => {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
        /* Offline support is optional; the site works without it. */
      });
    },
    { once: true },
  );
}

/* -------------------------------------------------------------------------- */

export function initSite(): void {
  initLanguageMenus();
  initTabBar();
  initServiceWorker();
  initHeaderMenu();
  initAppearance();
  initSaved();
  initRecent();
  initShare();
  initGallery();
  initCatalog();
  initErrorSurface();
  initErrorPage();
}
