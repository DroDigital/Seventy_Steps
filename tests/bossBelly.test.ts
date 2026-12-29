/**
 * A belly that lies on the ground, or hangs close over it (Bokrug's, Rhan-Tegoth's globe; docs/BOSS_MOTION.md, "The feet"): as the body
 * goes, comes round or is carried by a blow, that is heaved clear of the ground and not dragged over it; nothing presses it lower than its
 * own clip has it; and one that waits on its belly lies down on it again.
 */

import { describe, expect, it } from 'vitest';
import { motionOf } from '../src/data/motion/bossMotion';
import type { MotionBelly } from '../src/data/motion/motionTypes';
import { placeOn } from '../src/render/models/life/stand';
import type { CreatureModel } from '../src/render/models/modelFormat';
import { attacksOf, resolveCreature } from '../src/systems/creatures';
import { deeds } from './lifeDeeds';
import { ADVERSARIES, living, type Living, type Tick } from './lifeRig';

const BELLIED = ADVERSARIES.filter((id) => motionOf(id)!.belly);
const LOW = 0.35; // of its height: skin no higher than this as it is built is of its underside
const LIES = 0.004; // of its height: so near the ground it rests on that
const SETS = 6; // ticks in which it is still being let down, or already heaved up
const STAYS = 0.03; // of its height: how far a point of it may go over the ground while it lies there
const DRAGS = 0.1; // ...and how far it does at the least where nothing heaves it up
const PRESSED = 0.004; // of its height: how much lower than its clip has it, or than the ground, any of it may be

interface Point { bone: number; at: readonly [number, number, number] }

/** The skin of `model`'s underside that hangs on what `belly` names. */
function undersideOf(model: CreatureModel, belly: MotionBelly): Point[] {
  const { pos, bones, weights, verts } = model.lods[0]!;
  const theirs = model.bones.map((b) => belly.of.test(b.name));
  const all: Point[] = [];
  for (let v = 0; v < verts; v++) {
    if (!theirs[bones[v * 4]!] || weights[v * 4]! < 128 || pos[v * 3 + 1]! > LOW * model.height) continue;
    all.push({ bone: bones[v * 4]!, at: [pos[v * 3]!, pos[v * 3 + 1]!, pos[v * 3 + 2]!] });
  }
  return all.filter((_, i) => i % Math.ceil(all.length / 400) === 0);
}

/** Where each of `points` is as the body stands in `t`: over the world's ground, and how high. */
function placesOf(l: Living, points: readonly Point[], t: Tick): number[][] {
  const [x, z, yaw] = t.place;
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  const out = new Float32Array(3);
  return points.map(({ bone, at }) => {
    placeOn(l.model, t, bone, at, out, 0);
    return [out[0]! * c + out[2]! * s + x, out[1]!, out[2]! * c - out[0]! * s + z];
  });
}

/** The furthest any of its underside went over the ground while it lay on it, of its height, and in which of its deeds that ended. */
function slides(id: string, l: Living): { much: number; where: string } {
  const { model } = l;
  const points = undersideOf(model, motionOf(id)!.belly!);
  const lain = points.map((): number[][] => []);
  let slid = { much: 0, where: '' };
  const taken = (all: number[][], where: string): void => {
    const rests = all.slice(SETS, -SETS);
    for (const at of rests) {
      const much = Math.hypot(at[0]! - rests[0]![0]!, at[2]! - rests[0]![2]!) / model.height;
      if (much > slid.much) slid = { much, where: `${where} after ${all.length} ticks` };
    }
    all.length = 0;
  };
  for (const [name, ticks] of deeds(l, id)) ticks.forEach((t, k) => placesOf(l, points, t).forEach((at, i) => {
    if (at[1]! < LIES * model.height) lain[i]!.push(at);
    else taken(lain[i]!, `${model.bones[points[i]!.bone]!.name} ${name}@${k}`);
  }));
  lain.forEach((all) => taken(all, 'the end'));
  return slid;
}

/** How high the lowest of it is, of its height, tick after tick of each of its deeds. */
function lowsOf(id: string, l: Living): Map<string, number[]> {
  const points = undersideOf(l.model, motionOf(id)!.belly!);
  const all = new Map<string, number[]>();
  for (const [name, ticks] of deeds(l, id)) all.set(name, ticks.map((t) => Math.min(...placesOf(l, points, t).map((at) => at[1]!)) / l.model.height));
  return all;
}

describe('a belly on the ground', () => {
  it('is what a lizard waits on, and a globe hangs low among its limbs', () => {
    expect(BELLIED).toEqual(['bokrug', 'rhan_tegoth']);
  });

  it.each(BELLIED)('of %s is heaved clear of it to go over it', (id) => {
    const { much, where } = slides(id, living(id));
    expect(much, where).toBeLessThan(STAYS);
    expect(slides(id, living(id, true, 0.3, { ...motionOf(id)!, belly: undefined })).much, 'where nothing does').toBeGreaterThan(DRAGS); // (what the measure is worth)
  });

  it.each(BELLIED)('of %s is never pressed lower than its own clips have it', (id) => {
    const [now, clip] = [lowsOf(id, living(id)), lowsOf(id, living(id, false))];
    let worst = { much: 0, where: '' };
    for (const name of ['standing', ...attacksOf(resolveCreature(id)!)]) now.get(name)!.forEach((low, k) => {
      const near = clip.get(name)!.slice(Math.max(0, k - 6), k + 7); // (what its clip takes down fast comes a little later in the life, or sooner)
      const much = Math.min(0, ...near) - low;
      if (much > worst.much) worst = { much, where: `${name}@${k}` };
    });
    expect(worst.much, worst.where).toBeLessThan(PRESSED);
  });

  it('of one that waits on it is let down again where it stays', () => {
    const l = living('bokrug', true, 0.3, { ...motionOf('bokrug')!, shift: null, habits: undefined }); // (he heaves it up to shift his weight as well)
    const points = undersideOf(l.model, l.motion.belly!);
    const lowest = (ticks: Tick[]): number => Math.min(...ticks.slice(-90).map((t) => Math.min(...placesOf(l, points, t).map((at) => at[1]!)) / l.model.height)); // (over the last breaths: its back rises with each)
    expect(lowest(l.play(150)), 'as it waits').toBeLessThan(0.013);
    expect(lowest(l.play(120, () => ({ moved: { left: 0, ahead: 3 / 60 } }))), 'as it goes').toBeGreaterThan(0.017);
    expect(lowest(l.play(240)), 'and again').toBeLessThan(0.013);
  });
});
