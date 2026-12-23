/**
 * Every language the site publishes, in the order they appear in the language
 * menu and the hreflang cluster. `en` is the default locale and lives at "/".
 * Locale codes must match `i18n.locales` in astro.config.mjs.
 */
export interface LocaleMeta {
  /** Locale code used in URLs and Astro's i18n config. */
  code: string;
  /** BCP 47 tag for html lang and hreflang. */
  htmlLang: string;
  /** Writing direction. */
  dir: 'ltr' | 'rtl';
  /** Native language name, shown in the language menu. */
  label: string;
  /** English name of the language, shown beside the native name. */
  english: string;
}

export const LOCALES: LocaleMeta[] = [
  { code: 'en', htmlLang: 'en', dir: 'ltr', label: 'English', english: 'English' },
  { code: 'hi', htmlLang: 'hi', dir: 'ltr', label: 'हिन्दी', english: 'Hindi' },
  { code: 'es', htmlLang: 'es', dir: 'ltr', label: 'Español', english: 'Spanish' },
  { code: 'ja', htmlLang: 'ja', dir: 'ltr', label: '日本語', english: 'Japanese' },
  { code: 'fr', htmlLang: 'fr', dir: 'ltr', label: 'Français', english: 'French' },
  { code: 'de', htmlLang: 'de', dir: 'ltr', label: 'Deutsch', english: 'German' },
  { code: 'pt-br', htmlLang: 'pt-BR', dir: 'ltr', label: 'Português (Brasil)', english: 'Portuguese' },
  { code: 'ko', htmlLang: 'ko', dir: 'ltr', label: '한국어', english: 'Korean' },
  { code: 'it', htmlLang: 'it', dir: 'ltr', label: 'Italiano', english: 'Italian' },
  { code: 'zh-cn', htmlLang: 'zh-CN', dir: 'ltr', label: '简体中文', english: 'Chinese (Simplified)' },
  { code: 'zh-tw', htmlLang: 'zh-TW', dir: 'ltr', label: '繁體中文', english: 'Chinese (Traditional)' },
  { code: 'ar', htmlLang: 'ar', dir: 'rtl', label: 'العربية', english: 'Arabic' },
  { code: 'ru', htmlLang: 'ru', dir: 'ltr', label: 'Русский', english: 'Russian' },
];

export const DEFAULT_LOCALE = 'en';

/** Languages that have a translated page (everything except the default). */
export const TRANSLATED_LOCALES = LOCALES.filter((locale) => locale.code !== DEFAULT_LOCALE);

/** URL path of a locale's home page: "/" for English, "/hi/" etc. otherwise. */
export function localePath(code: string): string {
  return code === DEFAULT_LOCALE ? '/' : `/${code}/`;
}

export function getLocale(code: string): LocaleMeta | undefined {
  return LOCALES.find((locale) => locale.code === code);
}

/** Path of a page inside a locale: localePathFor('hi', 'games/planet') -> '/hi/games/planet/'. */
export function localePathFor(code: string, suffix = ''): string {
  const clean = suffix.replace(/^\/+|\/+$/g, '');
  const base = localePath(code);
  return clean ? `${base}${clean}/` : base;
}

/** hreflang alternates for a page that exists in every locale, including x-default. */
export function localizedAlternates(suffix = ''): { hreflang: string; href: string }[] {
  return [
    ...LOCALES.map((locale) => ({
      hreflang: locale.htmlLang,
      href: localePathFor(locale.code, suffix),
    })),
    { hreflang: 'x-default', href: localePathFor(DEFAULT_LOCALE, suffix) },
  ];
}

/** hreflang alternates for the localized home page cluster, including x-default. */
export function homeAlternates(): { hreflang: string; href: string }[] {
  return localizedAlternates('');
}
