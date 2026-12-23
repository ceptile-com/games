import type { ImageMetadata } from 'astro';

/**
 * Cover art lives in src/assets/games/<key>.(jpg|png|webp|avif).
 * Games reference it by key so the JSON content stays portable.
 */
const files = import.meta.glob<{ default: ImageMetadata }>(
  '/src/assets/games/*.{jpg,jpeg,png,webp,avif}',
  { eager: true },
);

const byKey = new Map<string, ImageMetadata>();
for (const [path, mod] of Object.entries(files)) {
  const file = path.split('/').pop() ?? '';
  const key = file.replace(/\.[^.]+$/, '');
  byKey.set(key, mod.default);
}

export function getCover(key: string): ImageMetadata {
  const image = byKey.get(key);
  if (!image) {
    throw new Error(`No cover art named "${key}" in src/assets/games/.`);
  }
  return image;
}
