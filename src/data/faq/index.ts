import type { FaqGroup, FaqItem } from './types';
import { homeFaqs } from './home';
import {
  freeOnlineGamesFaqs,
  browserGamesFaqs,
  noDownloadGamesFaqs,
  gamesForKidsFaqs,
  onlineGamesForPcFaqs,
  bestFreeOnlineGamesFaqs,
} from './landing';
import { catalogFaqs, aboutFaqs, contactFaqs, updatesFaqs } from './pages';
import { hubGroupsPart1 } from './hub-part1';
import { hubGroupsPart2 } from './hub-part2';

export type { FaqGroup, FaqItem };

/** Categorised FAQ used by the /faq/ hub. */
export const faqHubGroups: FaqGroup[] = [...hubGroupsPart1, ...hubGroupsPart2];

/** Flat list of every hub question, used for FAQPage JSON-LD on /faq/. */
export const faqHubAll: FaqItem[] = faqHubGroups.flatMap((group) => group.items);

export {
  homeFaqs,
  freeOnlineGamesFaqs,
  browserGamesFaqs,
  noDownloadGamesFaqs,
  gamesForKidsFaqs,
  onlineGamesForPcFaqs,
  bestFreeOnlineGamesFaqs,
  catalogFaqs,
  aboutFaqs,
  contactFaqs,
  updatesFaqs,
};
