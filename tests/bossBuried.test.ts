/**
 * What lies in the ground cannot turn there (docs/BOSS_MOTION.md; 2026-12-31). The Colossus comes up out of the sand paws first, Cthulhu
 * and Bokrug out of the sea, and Great Cthulhu falls back under it: and all that while each looked round after whoever it was to fight, its
 * mane coming through the sand with it. So each is played twice, with him to its left and to its right.
 */

import { describe, expect, it } from 'vitest';
import type { CreatureModel, ModelClip } from '../src/render/models/modelFormat';
import { createPose, sampleClip } from '../src/render/models/modelPose';
import { createStand, solveStand } from '../src/render/models/life/stand';
import { ADVERSARIES, living, loadedOf, type Living, type Tick } from './lifeRig';

const TALL = 0.05; // of the height: what lies nearer the ground than this at rest is not in it, but of it
const DEEP = 0.02; // of the height: how far a joint is under before it is said to be in the ground
const COMES = 70; // ticks it takes over the change from standing, that is no lying in the ground yet

/** The bones of its back, from the hips to the head, that stand over the ground. */
const backOf = ({ model, rig }: Living): number[] =>
  [...new Set([rig.hips, ...rig.trunk, ...rig.crown])].filter((b) => b >= 0 && model.bones[b]!.at[1] > TALL * model.height);

/** Whether `clip` has any of `back` in the ground for a third of a second or more. */
function sinks(model: CreatureModel, clip: ModelClip, back: readonly number[]): boolean {
  const [pose, stand] = [createPose(model.bones.length), createStand(model.bones.length)];
  let under = 0;
  for (let f = 0; f <= clip.frames; f += 4) {
    sampleClip(clip, f, pose);
    solveStand(model, pose, stand);
    if (back.some((b) => stand.p[b * 3 + 1]! < 0)) under += 4;
  }
  return under > 20;
}

const apart = (a: Float32Array, b: Float32Array, bone: number): number => {
  const o = bone * 4;
  return (360 / Math.PI) * Math.acos(Math.min(1, Math.abs(a[o]! * b[o]! + a[o + 1]! * b[o + 1]! + a[o + 2]! * b[o + 2]! + a[o + 3]! * b[o + 3]!)));
};

const FOUND = ADVERSARIES.flatMap((id) => {
  const l = living(id);
  const back = backOf(l);
  if (!l.model.lods.length) return []; // (a vapour goes through the floor as it likes)
  return back.length ? ['arrive', 'phase'].filter((name) => l.model.clips.has(name) && sinks(loadedOf(id), l.model.clips.get(name)!, back)).map((name) => [id, name] as const) : [];
});

describe('a great adversary that comes up out of the ground', () => {
  it('is one of several', () => {
    expect(FOUND.map(([id]) => id)).toEqual(expect.arrayContaining(['bokrug', 'colossus_pyramids', 'cthulhu']));
  });

  it.each(FOUND)('%s, in %s, does not look round with what is under it, and does with what is out', (id, name) => {
    const [left, right] = [1, -1].map((side): Tick[] => {
      const l = living(id);
      l.play(1);
      l.player.act(name, 1 + 1 / 60);
      const h = l.model.height;
      return l.play(l.model.clips.get(name)!.frames - 20, () => ({ quarry: { left: side * h, up: 1.45, ahead: h } }));
    });
    const l = living(id);
    const back = backOf(l);
    let [most, where, free] = [0, '', 0];
    left!.forEach((tick, k) => {
      if (k < COMES) return;
      for (const b of back) {
        const off = apart(tick.q, right![k]!.q, b);
        if (Math.max(tick.p[b * 3 + 1]!, right![k]!.p[b * 3 + 1]!) < -DEEP * l.model.height) {
          if (off > most) [most, where] = [off, `${l.model.bones[b]!.name}@${k}`];
        } else if (b === l.rig.head) free = Math.max(free, off);
      }
    });
    expect(most, `turned under the ground: ${where}`).toBeLessThan(1);
    if (l.rig.head >= 0 && l.motion.gaze) expect(free, 'it never looked up').toBeGreaterThan(5);
  });

  it.each(FOUND.filter(([id]) => !living(id).motion.hover))('%s, in %s, lies as deep in it as its clip has it, whatever it does there', (id, name) => { // (the Colossus bows his head under the sand, and his back was borne up out of it for that)
    const [now, clip] = [true, false].map((life): Tick[] => {
      const l = living(id, life);
      l.play(1);
      l.player.act(name, 1 + 1 / 60);
      return l.play(l.model.clips.get(name)!.frames - 20);
    });
    const { model, rig } = living(id);
    const high = (t: Tick): number => t.p[rig.hips * 3 + 1]! / model.height;
    let [most, where] = [0, 0];
    clip!.forEach((t, k) => {
      if (k < COMES || high(t) > -DEEP) return;
      const off = Math.abs(high(now![k]!) - high(t));
      if (off > most) [most, where] = [off, k];
    });
    expect(most, `@${where}`).toBeLessThan(DEEP);
  });
});
