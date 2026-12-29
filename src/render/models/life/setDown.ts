/**
 * A thing a body sets down, and steps into or out of (docs/BOSS_MOTION.md; Zkauba's coffin-shaped clock). It is a bone of that body's own,
 * so it went round with him as he turned beside it, its foot scraping over the floor (the author, 2026-12-28: "make sure the bosses
 * feet/grounding never slides even when it turns on the spot"). Here it stands in the world where it came down until it is gone again;
 * who is still in it stands as it does, and comes round to who he fights as he comes out at its door, throwing back its leaf where that is
 * in his way and keeping his arms before it, not through its side. Pure numbers, no Three.js.
 */

import type { MotionSet } from '../../../data/motion/placeTypes';
import type { CreatureModel, ModelClip } from '../modelFormat';
import { createPose, sampleClip, type Pose } from '../modelPose';
import { smooth } from './drift';
import type { Went } from './pace';
import type { Rig } from './rig';
import { createStand, product, putBone, solveBone, type Lay, type Stand } from './stand';

const THERE = 0.02; // of its size at rest: smaller than this any way across, it is not there
const WHOLE = 0.9; // of the size it comes to in a clip: it has opened, and stands where it will stand
const OPEN = [90, 150].map((d) => (d * Math.PI) / 180); // how far round its leaf is as he can begin to throw it back, and as it goes all the way with him
const THROWN = 2; // and how many degrees it goes for each he comes round
const BESIDE = [70, 90].map((d) => (d * Math.PI) / 180); // how far round from the way its door faces an arm of his goes freely as he turns, and at the most: level with its front
const GIRTH = { trunk: 0.16, head: 0.12 }; // metres of the model: so far before its front they stay where a jamb is behind them, and so far to either side they need to pass
const WOUND = (240 * Math.PI) / 180; // an arm goes no further round than so from its own side
const TURNED = (15 * Math.PI) / 180; // he has to have come round by so much for that to be asked at all
const LETS = 0.08; // seconds he takes to come round of what is left of its turn, when it goes with him still in it

export interface SetDown {
  /** `pose`, as its clips have it: the thing put where it stands, and its body as it stands in it. `went`: how the body has gone since the last picture (null: it was put somewhere else). */
  lay(pose: Pose, clip: ModelClip | null, frame: number, went: Went | null, dt: number): void;
  /** He, whom his clip has as `stand`, kept clear of it as he comes round before it: his arms turned on `lay` so that none goes back through its side, and all of him moved on `move` till no jamb is in his back. */
  clear(lay: Lay, move: Float32Array, stand: Stand, rig: Rig): void;
}

const DEG = Math.PI / 180;
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/** Where a clip has the thing, frame by frame: three numbers for its place and four for its turn, in the body's own space. Before it has opened, and as it closes, where it stands whole. */
function standsIn(model: CreatureModel, clip: ModelClip, thing: number): Float32Array | null {
  const shows = clip.tracks.find((t) => t.bone === thing && t.kind === 'scale');
  if (!shows?.values.some((v) => (v / 32767) * shows.scale >= THERE)) return null;
  const above = new Set<number>();
  for (let i = thing; i >= 0; i = model.bones[i].parent) above.add(i);
  const only = { ...clip, tracks: clip.tracks.filter((t) => above.has(t.bone)) };
  const order = [...above].sort((a, b) => a - b); // (parents come before what they bear)
  const [pose, stand] = [createPose(model.bones.length), createStand(model.bones.length)];
  const beats = Math.ceil(clip.frames) + 1;
  const out = new Float32Array(beats * 7);
  const sizes = new Float32Array(beats);
  for (let f = 0; f < beats; f++) {
    sampleClip(only, f, pose);
    for (const i of order) solveBone(model, pose, stand, i);
    out.set(stand.p.subarray(thing * 3, thing * 3 + 3), f * 7);
    out.set(stand.q.subarray(thing * 4, thing * 4 + 4), f * 7 + 3);
    sizes[f] = sizeOf(pose, thing);
  }
  const whole = WHOLE * Math.max(...sizes);
  if (whole < THERE) return null;
  let near = sizes.findIndex((s) => s >= whole);
  for (let f = 0; f < beats; f++) {
    if (sizes[f] >= whole) near = f;
    else out.copyWithin(f * 7, near * 7, near * 7 + 7);
  }
  return out;
}

const sizeOf = ({ scl }: Pose, i: number): number => Math.min(scl[i * 3], scl[i * 3 + 1], scl[i * 3 + 2]);

export function createSetDown(model: CreatureModel, hips: number, { bone, door, far, leaf }: MotionSet): SetDown {
  const thing = model.bones.findIndex((b) => b.name === bone);
  const hinged = model.bones.findIndex((b) => b.name === leaf?.bone);
  const up = model.bones[thing].parent;
  const body = model.bones.flatMap((b, i) => (b.parent === up && i !== thing ? [i] : [])); // what goes with him, and not with it
  const order: number[] = [];
  for (let i = up; i >= 0; i = model.bones[i].parent) order.unshift(i);
  const stands = new Map<ModelClip, Float32Array | null>();
  for (const clip of model.clips.values()) stands.set(clip, standsIn(model, clip, thing));
  const stand = createStand(model.bones.length);
  const at = new Float32Array(7); // where its clip last had it
  const jamb = [0, 0]; // how far the hinge of its leaf is to the side of that, and ahead of it
  const held = { turn: 0, x: 0, z: 0 }; // and how it stands from there, by the way the body stands now
  const his = { turn: 0, x: 0, z: 0 }; // and he, while he is in it
  let out = false;
  let wide = 0; // how far round its leaf stands
  let big = 0; // and how big the thing was
  let most = 0; // at the most
  let ways: number[] = []; // the way each of his arms goes, round from straight ahead: followed on past his back, so that one behind him is not taken for one on his other side

  /** Its leaf, as he leaves it: thrown back out of his way, and never shut through him. */
  const swing = (pose: Pose, inside: number): void => {
    const o = hinged * 4;
    const side = Math.sign(leaf!.back);
    const now = 2 * Math.atan2(pose.rot[o + 1], pose.rot[o + 3]) * side;
    wide = inside < 0.5 ? Math.max(wide, now) : now;
    const back = Math.min(Math.abs(leaf!.back) * DEG, Math.max(0, -held.turn * side) * THROWN) * smooth((wide - OPEN[0]) / (OPEN[1] - OPEN[0]));
    const turn = (wide + back) * side;
    [pose.rot[o], pose.rot[o + 1], pose.rot[o + 2], pose.rot[o + 3]] = [0, Math.sin(turn / 2), 0, Math.cos(turn / 2)];
  };

  /** Bone `i` turned by `turn` about the body's middle, and moved. */
  const carry = (pose: Pose, i: number, { turn, x, z }: typeof held): void => {
    const { q, p } = stand;
    const [r, t] = [i * 4, i * 3];
    const [s, c] = [Math.sin(turn), Math.cos(turn)];
    [p[t], p[t + 2]] = [p[t] * c + p[t + 2] * s + x, p[t + 2] * c - p[t] * s + z];
    product(q, r, 0, Math.sin(turn / 2), 0, Math.cos(turn / 2), q[r], q[r + 1], q[r + 2], q[r + 3]);
    putBone(model, pose, stand, i);
  };

  return {
    lay(pose, clip, frame, went, dt) {
      const there = sizeOf(pose, thing) >= THERE;
      if (!went) his.turn = his.x = his.z = 0;
      if (!there && !his.turn && !his.x && !his.z) {
        out = false;
        return;
      }
      for (const i of order) solveBone(model, pose, stand, i);
      for (const i of body) solveBone(model, pose, stand, i);
      if (there) {
        const known = clip && stands.get(clip);
        if (known) at.set(known.subarray(Math.min(known.length / 7 - 1, Math.round(frame)) * 7).subarray(0, 7));
        else if (!out) { // (no clip of its own shows it: it is as it is)
          solveBone(model, pose, stand, thing);
          at.set(stand.p.subarray(thing * 3, thing * 3 + 3));
          at.set(stand.q.subarray(thing * 4, thing * 4 + 4), 3);
        }
        if (!out || !went) {
          [held.turn, held.x, held.z, wide, big, most] = [0, 0, went ? 0 : -far, 0, 0, 0];
          ways = [];
        }
        else { // the body has come round, and gone on: it has not
          const [s, c] = [Math.sin(went.yaw), Math.cos(went.yaw)];
          [held.x, held.z] = [held.x * c - held.z * s - went.left, held.x * s + held.z * c - went.ahead];
          held.turn = wrap(held.turn - went.yaw);
        }
        out = true;
        stand.p.set(at.subarray(0, 3), thing * 3);
        stand.q.set(at.subarray(3, 7), thing * 4);
        const [x, z] = [stand.p[hips * 3] - at[0], stand.p[hips * 3 + 2] - at[2]];
        const [fx, fz] = [2 * (at[3] * at[5] + at[6] * at[4]), 1 - 2 * (at[3] * at[3] + at[4] * at[4])]; // (the way its door faces)
        const inside = 1 - smooth((x * fx + z * fz - door[0]) / (door[1] - door[0]));
        [his.turn, his.x, his.z] = [held.turn * inside, held.x * inside, held.z * inside];
        carry(pose, thing, held);
        if (hinged >= 0) {
          const from = model.bones[thing].at;
          const [h, a] = [model.bones[hinged].at, hinged * 3];
          [jamb[0], jamb[1]] = [Math.abs(h[0] - from[0] + pose.pos[a]), h[2] - from[2] + pose.pos[a + 2]];
          swing(pose, inside);
        }
        big = sizeOf(pose, thing);
        most = Math.max(most, big);
      } else {
        out = false;
        const lets = Math.exp(-dt / LETS);
        for (const k of ['turn', 'x', 'z'] as const) his[k] = Math.abs(his[k]) < 1e-3 ? 0 : his[k] * lets;
      }
      if (his.turn || his.x || his.z) for (const i of body) carry(pose, i, his);
    },
    clear(lay, move, { p }, rig) {
      const come = his.turn - held.turn; // how far he stands turned from it, to his left
      const much = out && most > 0 ? smooth(Math.abs(come) / TURNED) * smooth(big / most) : 0;
      if (!much) return;
      if (hinged >= 0) {
        const yaw = Math.atan2(2 * (at[3] * at[5] + at[6] * at[4]), 1 - 2 * (at[3] * at[3] + at[4] * at[4])) + held.turn;
        const [s, c, hs, hc] = [Math.sin(yaw), Math.cos(yaw), Math.sin(held.turn), Math.cos(held.turn)];
        const [ox, oz] = [at[0] * hc + at[2] * hs + held.x, at[2] * hc - at[0] * hs + held.z]; // where it stands
        let push = 0;
        for (const b of [rig.hips, rig.chest, rig.head]) {
          const [x, z] = [p[b * 3] - ox, p[b * 3 + 2] - oz];
          const girth = b === rig.head ? GIRTH.head : GIRTH.trunk;
          const beside = smooth(2 + (2 * (Math.abs(x * c - z * s) - jamb[0])) / girth); // (in the middle of its opening he has nothing behind him)
          push = Math.max(push, beside * (jamb[1] + girth - x * s - z * c));
        }
        [move[0], move[2]] = [move[0] + push * much * s, move[2] + push * much * c];
      }
      rig.arms.forEach(({ upper, hand, side }, i) => {
        const [x, y, z] = [0, 1, 2].map((c) => p[hand * 3 + c] - p[upper * 3 + c]);
        const flat = Math.hypot(x, z);
        const own = (side * Math.PI) / 2;
        const last = ways[i] ?? own;
        let to = last + wrap(Math.atan2(x, z) - last);
        if (Math.abs(to - own) > WOUND) to -= Math.sign(to - own) * 2 * Math.PI;
        ways[i] = to;
        const round = to + come; // by the way its door faces
        const over = Math.abs(round) - BESIDE[0];
        if (over <= 0 || round * come < 0) return; // (what he turns away from it is free)
        const least = Math.max(BESIDE[0] + (BESIDE[1] - BESIDE[0]) * (1 - Math.exp(-over / (BESIDE[1] - BESIDE[0]))), Math.min(Math.abs(to), Math.abs(round)));
        lay.turn[upper * 3 + 1] -= Math.sign(round) * (Math.abs(round) - least) * much * smooth((2 * flat) / (Math.hypot(flat, y) || 1));
      });
    },
  };
}
