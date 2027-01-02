/**
 * The lamp left lit at the middle of a light-bound horror's room once it is slain (2026-12-14, asked: "a single central lantern should
 * remain post-combat"; render/fightViews.ts draws it): its post is solid, as the fight's lamps were (arenaChanges.ts `lamps`). Held in the
 * world's colliders while its horror stays slain, taken out if it is not (a new journey). Pure: no Three.js.
 */

import { getEntity } from '../data/registry';
import { REALITY } from '../data/tuning';
import type { Collider } from '../world/colliders';
import { worldLayout } from '../world/placements';
import type { Game } from './components';

/** The post's girth and reach, as the fight's lamps have it. */
export const KEPT_POST = { radius: 0.2, below: 0.5, above: REALITY.lampPost };
const EVERY = 30; // frames between looks: it changes only when a horror falls or a journey begins

export interface KeptSpot { id: string; x: number; y?: number; z: number }

let spots: KeptSpot[] | null = null;
/** Where a lamp is kept: the arena of each horror whose fight brings lamps. */
export function keptLampSpots(): readonly KeptSpot[] {
  return (spots ??= worldLayout().spawns.filter((s) => s.arena && getEntity(s.entity)?.bossScript?.phases.some((p) => p.arenaChange === 'lamps')).map((s) => ({ id: s.id, x: s.arena!.x, y: s.arena!.y, z: s.arena!.z })));
}

const held = new WeakMap<Game, Map<string, Collider>>();

export function keptLampSystem(g: Game): void {
  if (g.frame % EVERY !== 0) return;
  const mine = held.get(g) ?? new Map<string, Collider>();
  held.set(g, mine);
  for (const s of keptLampSpots()) {
    const want = !!g.overworld?.slain.has(s.id);
    const c = mine.get(s.id);
    if (want && !c) {
      const y = g.world.ground(s.x, s.z, s.y);
      const post: Collider = { kind: 'cylinder', x: s.x, z: s.z, radius: KEPT_POST.radius, y0: y - KEPT_POST.below, y1: y + KEPT_POST.above, stands: true };
      g.world.colliders.push(post);
      mine.set(s.id, post);
    } else if (!want && c) {
      g.world.colliders = g.world.colliders.filter((o) => o !== c);
      mine.delete(s.id);
    }
  }
}
