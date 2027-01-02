/**
 * What was in a thing that breaks (docs/IMPACT.md §5, docs/LOOT.md): in half of them something, one common thing of the foes' (never a
 * star-stone, never a shard). Both rolls are settled by where the thing stands and which journey this is, on dice of their own: striking it
 * another way, or loading the save again, finds the same, and nothing else in the run is thrown differently for it. Pure: no Three.js.
 */

import { hash2, createRng, type Rng } from '../core/rng';
import { BREAKS, RUBY_REALMS, type BreakLoot } from '../data/breakables';
import { isSupply, isTreasure } from '../data/foeLoot';
import { breakDef, type Breakable } from '../world/breakables';
import type { Game } from './components';
import { draw, leaveLoot, roomFor, type Drawn } from './foeLoot';
import { bountyOf } from './relics';

const SALT = 0x5eed;

/** A thing's own dice in a journey: the first throw is whether it holds anything. */
export function diceFor(key: string, cycle: number): Rng {
  let h = 17;
  for (let i = 0; i < key.length; i++) h = (Math.imul(h, 31) + key.charCodeAt(i)) | 0;
  return createRng(Math.floor(hash2(h, cycle + 1, SALT) * 4294967296));
}

/** Whether a thing holds something in this journey. */
export const holdsLoot = (key: string, cycle: number): boolean => diceFor(key, cycle)() < BREAKS.loot;

/**
 * What a thing holds: nothing, or one thing. `room` says whether a pocket can take another of a supply: what would not fit is drawn again
 * among the supplies that do, and when none does it is a little gold, as with a foe's (foeLoot.ts `rollLoot`).
 */
export function insideOf(b: Pick<Breakable, 'key' | 'form' | 'region'>, cycle: number, room: (id: BreakLoot) => boolean = () => true): Drawn | null {
  const rng = diceFor(b.key, cycle);
  if (rng() >= BREAKS.loot) return null;
  const def = breakDef(b);
  let id = draw(rng, def.purse) as BreakLoot;
  let spare = 1;
  if (isSupply(id) && !room(id)) {
    const other = draw(rng, def.purse, (x) => isSupply(x) && room(x as BreakLoot)) as BreakLoot | null;
    [id, spare] = other ? [other, 1] : ['gold', BREAKS.spare];
  }
  if (id === 'gold' && RUBY_REALMS.has(b.region)) id = 'ruby';
  const [lo, hi] = BREAKS.rounds;
  const n = id === 'rounds' ? lo + Math.floor(rng() * (hi - lo + 1)) : 1;
  const worth = isTreasure(id) ? Math.max(10, Math.round((spare * (def.gold[0] + rng() * (def.gold[1] - def.gold[0]))) / 10) * 10) : 0;
  return { id, n, worth };
}

/** Throws what was in a broken thing clear of it. Whether there was anything. */
export function leaveInside(g: Game, b: Breakable): boolean {
  const cycle = g.player.cycle;
  const d = insideOf(b, cycle, (id) => !isSupply(id) || roomFor(g, id));
  if (!d) return false;
  if (d.worth) d.worth = bountyOf(g, d.worth);
  const at = { x: b.x, y: g.world.ground(b.x, b.z, b.y), z: b.z };
  const dice = diceFor(`${b.key}:lies`, cycle);
  leaveLoot(g, d, at, { from: { x: b.x, y: b.y + Math.max(0.25, b.h * 0.5), z: b.z }, radius: Math.min(0.8, Math.hypot(b.hx, b.hz) * 0.6), delay: BREAKS.toss, rng: dice });
  return true;
}
