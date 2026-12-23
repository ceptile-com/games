import { getCollection, type CollectionEntry } from 'astro:content';

export type Game = CollectionEntry<'games'>;
export type Update = CollectionEntry<'updates'>;

const STATUS_WEIGHT: Record<Game['data']['status'], number> = {
  live: 0,
  beta: 1,
  upcoming: 2,
};

/** Games in display order: live titles first, then by catalog order. */
export async function getGames(): Promise<Game[]> {
  const games = await getCollection('games');
  return games.sort((a, b) => {
    const status = STATUS_WEIGHT[a.data.status] - STATUS_WEIGHT[b.data.status];
    if (status !== 0) return status;
    return a.data.order - b.data.order || a.data.name.localeCompare(b.data.name, 'en');
  });
}

/** Updates, newest first. */
export async function getUpdates(): Promise<Update[]> {
  const updates = await getCollection('updates');
  return updates.sort(
    (a, b) => b.data.date.valueOf() - a.data.date.valueOf() || a.id.localeCompare(b.id),
  );
}

/** Every genre used by any game, alphabetically. */
export function getGenres(games: Game[]): string[] {
  const genres = new Set<string>();
  for (const game of games) {
    for (const genre of game.data.genres) genres.add(genre);
  }
  return [...genres].sort((a, b) => a.localeCompare(b, 'en'));
}

export function statusLabel(status: Game['data']['status']): string {
  if (status === 'live') return 'Live now';
  if (status === 'beta') return 'In beta';
  return 'Coming soon';
}

export function gamePath(game: Game): string {
  return `/games/${game.id}/`;
}
