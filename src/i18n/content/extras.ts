/** Localized catalog and Planet pages, keyed by locale code. */
import type { LocaleExtras } from '../types';
import { extrasA } from './extras-a';
import { extrasB } from './extras-b';
import { extrasC } from './extras-c';

export const LOCALIZED_EXTRAS: Record<string, LocaleExtras> = {
  ...extrasA,
  ...extrasB,
  ...extrasC,
};
