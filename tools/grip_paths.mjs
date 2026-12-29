#!/usr/bin/env node
/**
 * Reads off the creatures' models where the hands of every grab are while it has the investigator (docs/AFFLICTIONS.md §5): the middle of the points that src/data/grips.ts names, on
 * each second frame of the blow's clip from its landing to the end of its worrying, in the body's own frame. Written to src/data/gripPaths.ts, by which systems/grapple.ts holds him
 * there. Posed by the game's own code, with nothing that swings. Run it again after a change to a grab's clip, to a model that has one, or to data/grips.ts.
 *
 *   node tools/grip_paths.mjs            writes src/data/gripPaths.ts
 *   node tools/grip_paths.mjs --check    writes nothing: says what is stale, and exits 1 if anything is
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const file = join(root, 'src', 'data', 'gripPaths.ts');
const server = await createServer({ root, logLevel: 'error', server: { middlewareMode: true, hmr: false }, appType: 'custom', define: { __DEMO__: 'false' } });
let stale = false;
try {
  const { bakeGripPaths, writeGripPaths } = await server.ssrLoadModule('/src/render/models/gripBake.ts');
  const { paths, missing } = bakeGripPaths((asset) => {
    const path = join(root, 'public', 'creatures', 'models', `${asset}.s7m`);
    if (!existsSync(path)) return undefined;
    const bytes = readFileSync(path);
    return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  });
  if (missing.length) throw new Error(`grips without a place: ${missing.join(', ')}`);
  const text = writeGripPaths(paths);
  stale = !existsSync(file) || readFileSync(file, 'utf8') !== text;
  if (process.argv.includes('--check')) console.log(stale ? 'stale: src/data/gripPaths.ts' : 'src/data/gripPaths.ts is current');
  else {
    writeFileSync(file, text);
    console.log(`${Object.values(paths).reduce((n, p) => n + Object.keys(p.moves).length, 0)} grabs of ${Object.keys(paths).length} models`);
  }
} finally {
  await server.close();
}
process.exit(process.argv.includes('--check') && stale ? 1 : 0);
