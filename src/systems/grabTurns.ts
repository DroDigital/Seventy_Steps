/**
 * When somebody may reach to take hold of the investigator (2027-01-02, asked: "make sure the grabs don't happen frequently, because it will be frustrating especially in larger
 * groups when every enemy does their grab once after another"; the numbers: `GRASP`, data/grips.ts). Each creature used to choose its grab as it chose any blow, one in three at
 * close quarters, and five of a kind reached for him seventeen times a minute, often two at once. The clock is his now and not theirs: once anyone has reached for him nobody does
 * for a good while, whether it held or not, for longer where it did, and for longer still the more of them there are. Nor is a grab ever the first blow of a fight, nor a blow that
 * runs on into one. Meanwhile they strike as they would if they had no grab. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import type { BrainDef } from '../data/archetypes';
import { ATTACKS } from '../data/attacks';
import { GRASP, GRIPS } from '../data/grips';
import { SIM } from '../data/tuning';
import { statureOf } from './afflictions';
import type { Brain, Game, Pilot } from './components';
import { pilotOf } from './seats';

/** Whether a blow takes hold of whom it meets, or runs on into one that does. */
export function takesHold(move: string): boolean {
  for (let m: string | undefined = move, left = 6; m && left > 0; left--) {
    if (Object.hasOwn(GRIPS, m)) return true;
    m = ATTACKS[m as keyof typeof ATTACKS]?.follow;
  }
  return false;
}

/** Whether `by` may reach for `target` now: always for one who is no player's (nothing holds those). */
export function mayReach(g: Game, br: Brain, target: Entity): boolean {
  const p = pilotOf(g, target);
  if (!p) return true;
  return !p.held && g.frame >= (p.spared ?? 0) && !!br.recent?.length;
}

const bare = new WeakMap<BrainDef, BrainDef>();
/** What it strikes with while it may not reach for them. */
export function withoutGrabs(def: BrainDef): BrainDef {
  let d = bare.get(def);
  if (!d) {
    const attacks = def.attacks.filter((a) => !takesHold(a.move));
    bare.set(def, (d = attacks.length === def.attacks.length ? def : { ...def, attacks }));
  }
  return d;
}

/** Nobody reaches for `p` again for a while: `after` a grab begun, or a hold that is over. */
function spare(g: Game, p: Pilot, by: Entity, after: 'tried' | 'held'): void {
  const [lo, hi] = GRASP[after][statureOf(g, by) === 'horror' ? 'horror' : 'foe'];
  const more = Math.min(GRASP.crowd.most, 1 + GRASP.crowd.each * ((g.ecs.c.brain.get(by)?.company ?? 1) - 1));
  p.spared = Math.max(p.spared ?? 0, g.frame + Math.round((lo + (hi - lo) * g.rng()) * more * SIM.hz));
}

/** `by` begins to reach for `target`. */
export function reaches(g: Game, by: Entity, target: Entity): void {
  const p = pilotOf(g, target);
  if (p) spare(g, p, by, 'tried');
}

/** `by` has had hold of `p` and has no more. */
export const hadHold = (g: Game, p: Pilot, by: Entity): void => spare(g, p, by, 'held');
