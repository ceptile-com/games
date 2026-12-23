/** Every translated locale home page, keyed by locale code. */
import type { LocalizedPage } from '../types';
import { hi } from './hi';
import { es } from './es';
import { ja } from './ja';
import { fr } from './fr';
import { de } from './de';
import { ptBr } from './pt-br';
import { ko } from './ko';
import { it } from './it';
import { zhCn } from './zh-cn';
import { zhTw } from './zh-tw';
import { ar } from './ar';
import { ru } from './ru';

export const LOCALIZED_CONTENT: Record<string, LocalizedPage> = {
  hi,
  es,
  ja,
  fr,
  de,
  'pt-br': ptBr,
  ko,
  it,
  'zh-cn': zhCn,
  'zh-tw': zhTw,
  ar,
  ru,
};
