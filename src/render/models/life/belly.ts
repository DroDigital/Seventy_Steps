/**
 * A belly that lies on the ground, or goes close over it (docs/BOSS_MOTION.md; the author, 2026-12-28: "make sure the bosses feet/grounding
 * never slides even when it turns on the spot"). Bokrug waits on his, as a crocodile does; and as he set out, came round or was carried by a
 * blow, on feet that stood, it was dragged over the floor between them. A crocodile that goes heaves itself up on its legs, and lets itself
 * down where it means to stay. So as soon as the underside would go over the ground, whatever takes it there, it is lifted clear of it, and
 * let down again once it lies still; and whatever its life asks of it besides, a breath, the drop into a blow, it is never pressed further
 * down than its own clip has it. Only where a clip throws the belly itself on the ground (its `land` marks say so: Rhan-Tegoth's globe) does
 * it come down on that there. Pure numbers, no Three.js; nothing is allocated a frame.
 */

import { BELLY } from '../../../data/motion/motionTuning';
import type { MotionBelly } from '../../../data/motion/motionTypes';
import type { CreatureModel, ModelClip } from '../modelFormat';
import type { Pose } from '../modelPose';
import { lifted } from './clear';
import { near, smooth } from './drift';
import type { Went } from './pace';
import { underneath } from './rig';
import { carryBone, placeOn, type Stand } from './stand';

export interface Belly {
  /** How much lower than it was last laid its legs may bring it, metres: what was heaved clear of the ground is not let down onto it again for a foot that stands far out. */
  readonly room: number;
  /** Lifts the body of `pose`, laid but for its legs (`stand`), as far as that is asked; `clip`: as its clips alone have it. `does`: the clip of what it is about, and its frame; `amount`: how much of its life there is; `fresh`: it was put somewhere else. */
  lay(pose: Pose, clip: Stand, stand: Stand, went: Went, dt: number, does: { clip: ModelClip; frame: number } | null, amount: number, fresh: boolean): void;
}

interface Felt { bone: number; at: readonly [number, number, number] }

/** The lowest points of the skin that hangs most on `bone`: straight down, and on the slant all round. */
function feltOf({ lods: [skin] }: CreatureModel, bone: number): Felt[] {
  const { pos, bones, weights, verts } = skin;
  const best = Array.from({ length: BELLY.ways + 1 }, () => ({ v: -1, out: -Infinity }));
  for (let v = 0; v < verts; v++) {
    let share = 0;
    for (let k = 0; k < 4; k++) if (bones[v * 4 + k] === bone) share += weights[v * 4 + k];
    if (share < 128) continue;
    const [x, y, z] = [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]];
    best.forEach((b, w) => {
      const a = (2 * Math.PI * w) / BELLY.ways;
      const slant = w === BELLY.ways ? 0 : BELLY.slant;
      const out = slant * (x * Math.sin(a) + z * Math.cos(a)) - y;
      if (out > b.out) [b.v, b.out] = [v, out];
    });
  }
  return [...new Set(best.map(({ v }) => v))].filter((v) => v >= 0).map((v) => ({ bone, at: [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]] as const }));
}

export function createBelly(model: CreatureModel, hips: number, spec: MotionBelly, root: number): Belly {
  const { bones, height } = model;
  const felt = bones.flatMap((b, i) => (spec.of.test(b.name) ? feltOf(model, i) : []));
  const under = [hips, ...underneath(model, hips)];
  const [clear, eases] = [spec.clear * height, BELLY.eases * spec.clear * height];
  const at = new Float32Array(3);
  const were = new Float32Array(felt.length * 2); // where each of its points lay when it was last drawn, by the way the body stood then
  let known = false;
  let up = 0; // how far it is to be clear, 0 to 1
  let still = 0; // seconds it has lain still

  /** How high the lowest of it is, as `stand` has the body; and with `went`, how fast the quickest of it goes over the ground, of the height a second. */
  const lowest = (stand: Stand, went: Went | null, dt: number): [low: number, goes: number] => {
    const [s, c] = went ? [Math.sin(went.yaw), Math.cos(went.yaw)] : [0, 1];
    let [low, far] = [Infinity, 0];
    felt.forEach(({ bone, at: rest }, i) => {
      placeOn(model, stand, bone, rest, at, 0);
      low = Math.min(low, at[1]);
      if (!went) return;
      const [x, z] = [at[0] * c + at[2] * s + went.left * c + went.ahead * s, at[2] * c - at[0] * s + went.ahead * c - went.left * s]; // (where it is now, by the way the body stood)
      if (known) far = Math.max(far, Math.hypot(x - were[i * 2], z - were[i * 2 + 1]));
      [were[i * 2], were[i * 2 + 1]] = [at[0], at[2]];
    });
    return [low, far / (height * Math.max(dt, 1e-4))];
  };

  const thrown = new Map<ModelClip, readonly number[]>(); // the frames at which each clip throws it on the ground
  const throwsOf = (clip: ModelClip): readonly number[] => {
    let frames = thrown.get(clip);
    if (!frames) thrown.set(clip, (frames = Object.keys(clip.markers).flatMap((name) => (spec.of.test(/^land\d*_(.+)$/.exec(name)?.[1] ?? '') ? clip.markers[name] : []))));
    return frames;
  };

  let room = Infinity;
  return {
    get room() {
      return room;
    },
    lay(pose, clip, stand, went, dt, does, amount, fresh) {
      if (fresh) [known, up, still] = [false, 0, 0];
      const [low, goes] = lowest(stand, went, dt);
      known = true;
      const drags = smooth((goes - BELLY.goes[0]) / (BELLY.goes[1] - BELLY.goes[0]));
      still = drags > 0 ? 0 : still + dt;
      if (drags > up) up += (drags - up) * near(BELLY.up * root, dt);
      else if (still > BELLY.waits * root) up -= up * near(BELLY.down * root, dt);
      const rests = Math.min(clear, lowest(clip, null, dt)[0]);
      let falls = 0; // how near it is to being thrown down there
      for (const f of does ? throwsOf(does.clip) : []) falls = Math.max(falls, does!.frame < f ? smooth(1 - (f - does!.frame) / BELLY.falls[0]) : smooth(1 - (does!.frame - f - BELLY.falls[0]) / (BELLY.falls[1] * root)));
      const wants = rests + (clear - rests) * up * (1 - falls);
      const by = lifted(wants - low, eases) * amount;
      room = Math.max(0, low + by - wants) + (1 - amount) * height;
      if (by < 1e-5) return;
      carryBone(model, pose, stand, hips, 0, by, 0);
      for (const b of under) stand.p[b * 3 + 1] += by;
    },
  };
}
