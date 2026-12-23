const DATE_FORMAT = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

const YEAR_FORMAT = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  timeZone: 'UTC',
});

function toDate(value: Date | string): Date {
  return value instanceof Date ? value : new Date(`${value}T00:00:00Z`);
}

/** "Dec 22, 2026" — formatted once, never hardcoded in templates. */
export function formatDate(value: Date | string): string {
  return DATE_FORMAT.format(toDate(value));
}

export function formatYear(value: Date | string): string {
  return YEAR_FORMAT.format(toDate(value));
}

/** Machine readable `datetime` attribute (YYYY-MM-DD). */
export function isoDay(value: Date | string): string {
  return toDate(value).toISOString().slice(0, 10);
}
