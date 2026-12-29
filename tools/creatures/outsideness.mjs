#!/usr/bin/env node
/**
 * Makes the model of limbs that comes out of the investigator's clothes on the Tall Man's way (docs/creature_models/outsideness.md):
 * public/creatures/models/worn/outsideness.s7m, from public/creatures/models/wilbur_whateley.s7m. The six cuts are src/render/growthSix.ts's, the
 * cutting src/render/growthLimbs.ts's: each limb is the outer part of one of his ten feelers, laid straight, with more joints. The page is his
 * own, texel for texel: nothing is baked, painted or scaled, and only what no limb wears is left blank (so that the file packs small).
 * Run it again after a change of a cut, or of his model.
 *
 *   node tools/creatures/outsideness.mjs            writes the file
 *   node tools/creatures/outsideness.mjs --check    writes nothing: exits 1 if the file is not what the tool would write
 */
import { createServer } from 'vite';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const models = join(root, 'public', 'creatures', 'models');
const MARGIN = 10; // texels kept about what a limb wears, for the coarser pages the card makes of it

const server = await createServer({ root, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom', define: { __DEMO__: 'false' } });
try {
  const { writeLimbs } = await server.ssrLoadModule('/src/render/growthLimbs.ts');
  const { SIX, LIMBS_ASSET } = await server.ssrLoadModule('/src/render/growthSix.ts');
  const from = readFileSync(join(models, 'wilbur_whateley.s7m'));
  const bytes = Buffer.from(writeLimbs(from.buffer.slice(from.byteOffset, from.byteOffset + from.byteLength), 'outsideness', SIX.map((l) => l.cut), MARGIN));
  const path = join(models, `${LIMBS_ASSET}.s7m`);
  if (process.argv.includes('--check')) {
    const same = existsSync(path) && readFileSync(path).equals(bytes);
    console.log(same ? 'the limbs are current' : 'the limbs are stale: run tools/creatures/outsideness.mjs');
    process.exitCode = same ? 0 : 1;
  } else {
    writeFileSync(path, bytes);
    console.log(`${path}: ${bytes.length} bytes`);
  }
} finally {
  await server.close();
}
