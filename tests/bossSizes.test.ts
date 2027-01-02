/**
 * What of a great adversary swells and shrinks goes over from one clip to the next as its turns do (life/blend.ts), and no size of it is
 * carried through nothing (it would be seen from inside, as a hollow shell) or to more than it ever is: as the globes of Yog-Sothoth were
 * in his last phase, of which the one is gone and comes again in five frames (2027-01-01).
 */

import { describe, expect, it } from 'vitest';
import { motionOf } from '../src/data/motion/bossMotion';
import { ADVERSARIES, living, type Living } from './lifeRig';

const IN = [0, 1, 2, 3];
const TAKEN = [11, 23, 37, 52, 64]; // ticks into its waiting at which it is parried: a globe may be anywhere on its way then

/** The size of every bone, tick for tick, as it waits, is parried and waits again. */
function sizes(l: Living, stage: number): Float32Array[] {
  const out: Float32Array[] = [];
  const { update } = l.player;
  l.player.update = (input) => {
    const pose = update(input);
    out.push(pose.scl.slice());
    return pose;
  };
  for (const wait of TAKEN) {
    l.play(wait, () => ({ stage }));
    l.play(40, (k) => ({ stage, kind: 'reaction', move: 'parried', frame: k, frames: 40 }));
  }
  l.play(40, () => ({ stage }));
  l.player.update = update;
  return out;
}

/** The most that what is said of this one in `src/data/motion` makes of a bone: what goes round under the High Priest's robe is meant to swell. */
function said(id: string, bone: string): number {
  let most = 1;
  const look = (v: unknown): void => {
    if (!v || typeof v !== 'object' || v instanceof RegExp) return;
    const { bones, size } = v as { bones?: unknown; size?: number[] };
    if (bones instanceof RegExp && Array.isArray(size) && bones.test(bone)) most = Math.max(most, 1 + Math.max(...size));
    Object.values(v).forEach(look);
  };
  look(motionOf(id));
  return most;
}

describe('the sizes of a great adversary', () => {
  it.each(ADVERSARIES)('%s: none goes through nothing, or beyond all it is made to', (id) => {
    const wrong: string[] = [];
    for (const stage of IN) {
      const { model } = living(id);
      if (stage && !model.clips.has(`idle@${stage}`)) continue;
      const [clips, is] = [sizes(living(id, false), stage), sizes(living(id), stage)];
      const most = new Float32Array(clips[0].length);
      for (const scl of clips) scl.forEach((s, k) => (most[k] = Math.max(most[k], s)));
      model.bones.forEach((b, n) => {
        for (let k = n * 3; k < n * 3 + 3; k++) most[k] *= said(id, b.name);
      });
      is.forEach((scl, tick) => scl.forEach((s, k) => {
        if (s < 0 || s > 1.6 * Math.max(1, most[k])) wrong.push(`${stage} ${model.bones[Math.floor(k / 3)].name}@${tick}: ${s.toFixed(2)} (${most[k].toFixed(2)})`);
      }));
    }
    expect(wrong.slice(0, 12)).toEqual([]);
  });
});
