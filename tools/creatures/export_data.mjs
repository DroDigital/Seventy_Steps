#!/usr/bin/env node
/**
 * Writes what the creature tools need to know of the game (docs/CREATURE_MODELS.md §8: clips are made for the game's frame data)
 * as JSON into tools/creatures/build/game.json: for each creature named, its capsule, its speed and every move it has as the
 * simulation compiles it (frames, hit window and shape, motion). Read with Vite's own TypeScript loader, so the numbers are the
 * game's, not a copy.   node tools/creatures/export_data.mjs ghoul [more ids]
 * (2026-12-24, docs/BOSS_WEIGHT.md) `moves` are the numbers a creature's clips are keyed to: the blows as they are written, without what a
 * great body's mass asks of them (src/data/heft.ts); `played` are the game's own, with it, which tools/creatures/weigh.py lays the clips out on.
 */
import { createServer } from 'vite';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ids = process.argv.slice(2);
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const unweighed = { name: 'unweighed', enforce: 'pre', transform: (code, id) => (/\/src\/data\/heft\.ts/.test(id) ? code.replace(/(export const (?:HEFT|REEL)\b[^=]*= )\{[\s\S]*?\n\};/g, '$1{};') : undefined) }; // the blows before their weight
/** The creatures named, as the game makes them, or as they are before their weight. */
async function read(plugins) {
const server = await createServer({ root, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom', define: { __DEMO__: 'false' }, plugins });
try {
  const { toCombatant } = await server.ssrLoadModule('/src/systems/creatures.ts');
  const { getEntity, paramsOf } = await server.ssrLoadModule('/src/data/registry.ts');
  const { resolveCreature } = await server.ssrLoadModule('/src/systems/creatures.ts');
  const { OWN_ASSET } = await server.ssrLoadModule('/src/data/modelAssets.ts');
  const { PUNISH, bandOf } = await server.ssrLoadModule('/src/data/bossPunish.ts');
  const { ATTACKS } = await server.ssrLoadModule('/src/data/attacks.ts');
  const out = {};
  for (const id of ids) {
    // (2026-12-14) a form's own body (`<id>_eldritch`, `_boss`; docs/CREATURE_MODELS.md §13) is built from its form's numbers
    const [, owner, form] = OWN_ASSET.exec(id) ?? [];
    const variant = form === 'eldritch' || form === 'boss' ? form : undefined;
    const def = owner && !getEntity(id) ? resolveCreature(owner, variant) : getEntity(id);
    if (!def) throw new Error(`no creature ${id}`);
    const c = toCombatant(def, variant);
    // how many frames each blow is held for each frame of its recovery (bossPunish.ts `recoveryFor`)
    const recovers = Object.fromEntries(Object.keys(c.moves).filter((m) => ATTACKS[m]).map((m) => [m, !def.bossScript || ATTACKS[m].follow || (ATTACKS[m].kind === 'special' && !ATTACKS[m].sanity) ? 1 : PUNISH[bandOf(def.id)].scale]));
    out[id] = { height: c.height, radius: c.radius, aim: c.aimHeight, speed: c.speed, archetype: def.behavior.archetype, attacks: def.behavior.attacks, params: paramsOf(def.behavior), moves: c.moves, recovers };
  }
  return out;
} finally {
  await server.close();
}
}
const [out, played] = await Promise.all([read([unweighed]), read([])]);
for (const id of ids) out[id].played = played[id].moves;
{
  const dir = join(root, 'tools', 'creatures', 'build');
  mkdirSync(dir, { recursive: true });
  const path = join(dir, 'game.json'); // the creatures named are written anew, the others' numbers kept (each creature's clips read only its own)
  const kept = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {};
  writeFileSync(path, JSON.stringify({ ...kept, ...out }, null, 1));
  console.log('wrote tools/creatures/build/game.json:', ids.map((id) => `${id} ${Object.keys(out[id].moves).join(' ')}`).join('; '));
}
