/**
 * Writes the IndexNow ownership key file into public/ from scripts/indexnow-config.mjs.
 * Runs on every `npm run build` so the deployed file and the key used by
 * scripts/indexnow.mjs can never drift apart.
 *
 *   npm run build-indexnow
 *
 * The file must contain the key and nothing else (no HTML, no BOM, no extra lines).
 */
import { readdir, readFile, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { INDEXNOW } from './indexnow-config.mjs';

const publicDir = path.join(process.cwd(), 'public');
const keyFile = path.join(publicDir, `${INDEXNOW.key}.txt`);

if (!/^[a-zA-Z0-9-]{8,128}$/.test(INDEXNOW.key)) {
  throw new Error(`INDEXNOW key "${INDEXNOW.key}" must be 8-128 characters of a-z, A-Z, 0-9 or -.`);
}
if (INDEXNOW.keyLocation !== `${INDEXNOW.origin}/${INDEXNOW.key}.txt`) {
  throw new Error('INDEXNOW.keyLocation must be `${origin}/${key}.txt`.');
}

await writeFile(keyFile, INDEXNOW.key, 'utf8');
console.log(`indexnow: wrote public/${INDEXNOW.key}.txt`);

// Remove key files left behind by an older key (same shape: 32 hex chars + .txt).
for (const name of await readdir(publicDir)) {
  if (!/^[a-f0-9]{32}\.txt$/.test(name) || name === `${INDEXNOW.key}.txt`) continue;
  const stale = path.join(publicDir, name);
  const content = (await readFile(stale, 'utf8')).trim();
  if (/^[a-f0-9]{32}$/.test(content)) {
    await unlink(stale);
    console.log(`indexnow: removed stale key file public/${name}`);
  }
}
