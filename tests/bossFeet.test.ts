/**
 * What a great adversary stands on never slides over the ground (docs/BOSS_MOTION.md; the author, 2026-12-28: "make sure the bosses
 * feet/grounding never slides even when it turns on the spot"). Every point of its soles that touches the ground stays where it came down
 * for as long as it lies there: standing, going every way at its own pace, coming round as fast as the simulation turns it, in each of its
 * blows, turned after who it strikes at, and struck as it goes. And a giant's hands that come down on the ground are held as its feet are.
 */

import { describe, expect, it } from 'vitest';
import { motionOf } from '../src/data/motion/bossMotion';
import type { Leg } from '../src/render/models/life/rig';
import { feltAt, treadsOf } from '../src/render/models/life/tread';
import type { Stand } from '../src/render/models/life/stand';
import { deeds } from './lifeDeeds';
import { ADVERSARIES, living, type Living } from './lifeRig';

const LIES = [-0.015, 0.003] as const; // of its height: how near the ground what touches it is (what has sunk into it is not seen)
const SETS = 2; // ticks in which it is still coming down, or already taken up...
const DROWNS = 15; // ...and those in which one that sinks out of sight is let go
const STAYS = 0.022; // of its height: how far what touches the ground may go over it from when it comes down to when it is taken up (it was up to a third of it)
const WRITHES: Record<string, number> = { mother_hydra: 0.07 }; // (each of her feet is the first link of a tendril, that turns a little where it lies)

/** How far a point of its soles went over the ground while it lay there, of its height; and which, and when. */
interface Slid { much: number; where: string }

/** The furthest any point of `limbs`' soles went over the ground while it lay there, in all that `l` does. */
function slides(l: Living, id: string, limbs: readonly Leg[]): Slid[] {
  const { model } = l;
  const treads = treadsOf(model, limbs);
  const at = new Float32Array(3);
  const worst = limbs.map((): Slid => ({ much: 0, where: '' }));
  const lay = treads.map((tread) => tread.felt.map((): { x: number; z: number; name: string; k: number }[] => []));
  const its = treads.map((tread, i) => tread.felt.map(({ bones, by }) => { // (what bears it, foot or toes: not a pincer or a tendril's end, that does things of its own)
    const { bones: leg, toes } = limbs[i]!;
    const most = bones[by.indexOf(Math.max(...by))]!;
    return !!limbs[i]!.hand || most === leg.at(-1) || toes.bones.includes(most);
  }));
  /** Point `k` of sole `i` has left the ground, or gone down into it (`sinks`): how far it went while it lay there, but for as it came down and was let go. */
  const left = (i: number, k: number, sinks = false): void => {
    const all = lay[i]![k]!;
    const from = all[SETS];
    for (const to of from ? all.slice(SETS, sinks ? -DROWNS : -SETS) : []) {
      const much = Math.hypot(to.x - from!.x, to.z - from!.z) / model.height;
      if (much > worst[i]!.much) worst[i] = { much, where: `${model.bones[limbs[i]!.point.bone]!.name}.${k} ${to.name}@${to.k} of ${all.length} ticks` };
    }
    all.length = 0;
  };
  for (const [name, ticks] of deeds(l, id)) ticks.forEach((t, k) => {
    const [x, z, yaw] = t.place;
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    treads.forEach((tread, i) => tread.felt.forEach((_, p) => {
      if (!its[i]![p]) return;
      feltAt(model, t as Stand, tread, p, at);
      const high = at[1]! / model.height;
      if (high > LIES[0] && high < LIES[1]) lay[i]![p]!.push({ x: at[0]! * c + at[2]! * s + x, z: at[2]! * c - at[0]! * s + z, name, k });
      else left(i, p, high < 0);
    }));
  });
  treads.forEach((tread, i) => tread.felt.forEach((_, p) => left(i, p)));
  return worst;
}

const GOERS = ADVERSARIES.filter((id) => motionOf(id)!.steps && living(id).rig.legs.length && id !== 'high_priest'); // (his are only bones, under the silk)

describe('the feet of a great adversary', () => {
  it.each(GOERS)('of %s stay where they came down', (id) => {
    const l = living(id);
    for (const { much, where } of slides(l, id, l.rig.legs)) expect(much, `so much of its height over the ground: ${where}`).toBeLessThan(WRITHES[id] ?? STAYS);
  });
});

const LEANERS = ADVERSARIES.filter((id) => living(id).rig.hands.length);

describe('the hands of a giant that leans on them', () => {
  it.each(LEANERS)('of %s stay where they came down, fingers and all', (id) => {
    const l = living(id);
    for (const { much, where } of slides(l, id, l.rig.hands)) expect(much, `so much of its height over the ground: ${where}`).toBeLessThan(STAYS);
  });
});
