/** Shape of a fully translated locale home page. Every visible string lives here. */
export interface LocalizedPage {
  metaTitle: string;
  metaDescription: string;
  skip: string;
  nav: {
    games: string;
    about: string;
    contact: string;
    language: string;
  };
  heroTitle: string;
  heroLead: string;
  play: string;
  allGames: string;
  gamesHeading: string;
  planetName: string;
  planetSummary: string;
  whyHeading: string;
  why: { title: string; text: string }[];
  guideHeading: string;
  guideParagraphs: string[];
  howHeading: string;
  howSteps: string[];
  faqHeading: string;
  faq: { q: string; a: string }[];
  languagesHeading: string;
  languagesNote: string;
  footer: {
    about: string;
    privacy: string;
    terms: string;
    contact: string;
    games: string;
    division: string;
  };
  homeLabel: string;
}

/** Extra localized pages: the games catalog and the Planet game page. */
export interface LocalizedCatalogPage {
  metaTitle: string;
  metaDescription: string;
  title: string;
  lead: string;
  intro: string[];
  faqHeading: string;
  faq: { q: string; a: string }[];
  details: string;
}

export interface LocalizedGamePage {
  metaTitle: string;
  metaDescription: string;
  title: string;
  lead: string;
  aboutHeading: string;
  about: string[];
  featuresHeading: string;
  features: { title: string; text: string }[];
  controlsHeading: string;
  controls: string[];
  faqHeading: string;
  faq: { q: string; a: string }[];
}

export interface LocaleExtras {
  catalog: LocalizedCatalogPage;
  game: LocalizedGamePage;
}
