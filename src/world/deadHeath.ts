/**
 * The trees of the blasted heath (2026-12-31). The Colour Out of Space: where the Colour had been nothing grew, and "the high bare boughs of all the trees in the yard were moving"; the dead
 * trunks "stood or lay rotting at the rim". The land had sown oaks and elms in autumn leaf to the very bank of its court. Those next to it are dead now, and farther out fewer and fewer of them,
 * each by its own chance; no tree is moved or taken away. Pure: no Three.js.
 */

import { ELMO } from '../data/wonders';
import { worldLayout } from './placements';
import type { Prop } from './props';

const DEAD: ReadonlySet<string> = new Set(['dead', 'blasted', 'snag']);

/** Gives the trees about the Colour's well, among `props` of its realm, a dead one's form; one that was planted as its own kind (Nahum's orchard: world/groves.ts) only where every tree is dead. */
export function deadenHeath(region: string, props: readonly Prop[]): void {
  const well = worldLayout().arenas.find((a) => a.region === region && a.bosses.includes(ELMO.boss));
  if (!well) return;
  const { all, none } = ELMO.dead;
  for (const p of props) {
    if ((p.kind !== 'tree' && p.kind !== 'pine') || (p.form && DEAD.has(p.form))) continue;
    const off = Math.hypot(p.x - well.x, p.z - well.z);
    if (p.form && off >= all) continue;
    const chance = (none - off) / (none - all);
    const own = ((Math.abs(p.seed) * 0.6180339887) % 1);
    if (own < chance) p.form = p.kind === 'pine' ? 'snag' : own * 97 % 1 < 0.6 ? 'dead' : 'blasted'; // (a dead one has twice a blasted one's twigs)
  }
}
