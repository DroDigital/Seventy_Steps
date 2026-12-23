/**
 * A body with no bones in it, drawn as the room about it has it (2026-12-22, Phase 17a; systems/squeeze.ts). Whatever clip it is in, its
 * arms are turned in clear of the walls by the simulation's own rule (systems/squeezeLimbs.ts), joint by joint, but for those a blow
 * lifts: so it draws them in as it comes to a doorway, the great ones first, and spreads them again as each is through. What of its bulk
 * would meet the lintel or the walls is pressed: its head flattens, its bag is laid back and drawn out behind it, and what flesh is
 * pressed out of one way goes the others. It is laid over the clip's pose, so the bag still swings and a wound still flinches. No Three.js.
 */

import type { Squeeze } from '../../data/schema';
import { SQUEEZE } from '../../data/squeezeTuning';
import { freeAt, type Room } from '../../systems/squeeze';
import { armsOf, armTurns, bendOf, closeFan, turnsFor, type Arm } from '../../systems/squeezeLimbs';
import type { CreatureModel } from './modelFormat';
import { boneMatrices, copyPose, createPose, createScratch, pointOn, type Pose, type PoseScratch } from './modelPose';

export const PRESS = {
  draws: 8, // radians a second an arm is drawn in by at most...
  spreads: 2.5, // ...and let out again
  bulk: 9, // how fast its bulk gives, a second
  clear: 0.7, // metres it bows under a lintel: more than it need, as a soft thing pours
  side: 0.1, // metres its bulk keeps off the walls beside it
  flat: 0.45, // the least of its height its head is flattened to
  back: 50, // degrees its bag is laid back at the most...
  sinks: 0.6, // ...which takes it down so far, metres,...
  thin: 0.4, // ...and as much of its height is pressed out of it
  narrow: 0.5, // the least of its breadth it is pressed to...
  broad: 1.3, // ...and the most it may spread to where there is room
  wider: 0.3, // the share of what is pressed out of its height that goes into its breadth
  longer: 1.55, // and the most it is drawn out along its way
};

interface ArmBones { bones: readonly number[]; end: readonly [bone: number, at: readonly [number, number, number]]; turn: number }

export interface Press {
  /** `pose` as the room about it has it (its own, untouched, where there is none), for a body drawn at `scale`, `dt` seconds on; `striking`: it is in a blow. */
  lay(pose: Pose, room: Room | undefined, striking: boolean, scale: number, dt: number): Pose;
}

const P = { x: 0, y: 0, z: 0 };
const ORIGIN = { x: 0, y: 0, z: 0, yaw: 0, scale: 1 };

/** Turns bone `b` of `pose` by `angle` about the axis (x, y, z) of the body's own frame, its parent turned as `wq` has it. */
function turnBone(pose: Pose, wq: Float32Array, parent: number, b: number, x: number, y: number, z: number, angle: number): void {
  const [qx, qy, qz, qw] = [-wq[parent * 4], -wq[parent * 4 + 1], -wq[parent * 4 + 2], wq[parent * 4 + 3]];
  const [cx, cy, cz] = [qy * z - qz * y + qw * x, qz * x - qx * z + qw * y, qx * y - qy * x + qw * z]; // the axis in the parent's frame
  const s = Math.sin(angle / 2);
  const [ax, ay, az, aw] = [(x + 2 * (qy * cz - qz * cy)) * s, (y + 2 * (qz * cx - qx * cz)) * s, (z + 2 * (qx * cy - qy * cx)) * s, Math.cos(angle / 2)];
  const o = b * 4;
  const [bx, by, bz, bw] = [pose.rot[o], pose.rot[o + 1], pose.rot[o + 2], pose.rot[o + 3]];
  pose.rot[o] = aw * bx + ax * bw + ay * bz - az * by;
  pose.rot[o + 1] = aw * by - ax * bz + ay * bw + az * bx;
  pose.rot[o + 2] = aw * bz + ax * by - ay * bx + az * bw;
  pose.rot[o + 3] = aw * bw - ax * bx - ay * by - az * bz;
}

/** How much a swell of (kx, ky, kz) in the body's frame is along each of bone `b`'s own rest axes. */
function along(wq: Float32Array, b: number, k: readonly [number, number, number]): [number, number, number] {
  const [x, y, z, w] = [wq[b * 4], wq[b * 4 + 1], wq[b * 4 + 2], wq[b * 4 + 3]];
  const r = [
    [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)],
    [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)],
    [2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)],
  ];
  return r.map((c) => c[0] ** 2 * k[0] + c[1] ** 2 * k[1] + c[2] ** 2 * k[2]) as [number, number, number];
}

export function createPress(model: CreatureModel, soft: Squeeze): Press {
  const parts = new Map(model.parts.map((p) => [p.name, p] as const));
  const laid: Arm[] = [];
  const arms: ArmBones[] = armsOf(soft, (part) => parts.get(part)?.bones.length ?? 0).map(({ part, arm }) => {
    const { bones, capsules } = parts.get(part)!;
    const last = capsules.find((c) => c[0] === bones[bones.length - 1])!;
    bones.forEach((b, i) => (arm.thick[i] = capsules.find((c) => c[0] === b)?.[7] ?? 0.1));
    laid.push(arm);
    return { bones, end: [last[0], [last[4], last[5], last[6]]], turn: 0 };
  });
  const turns = turnsFor(laid);
  const bulk = [...soft.bulk].map((part) => parts.get(part)!);
  const [trunk, head, bag] = bulk.map((p) => p.capsules[0][0]); // the bone the flesh of each hangs on (its part's first may be the root under it)
  const under = new Set(model.bones.flatMap((b, i) => (b.parent === trunk && i !== head && i !== bag ? [i] : []))); // what sits on its trunk moves in with it
  const onHead = model.bones.flatMap((b, i) => (b.parent === head ? [i] : []));
  const tops = (bones: readonly number[]): readonly (typeof model.anchors)[number][] => model.anchors.filter((a) => bones.includes(a.bone) && soft.crowns.includes(a.name));
  const [headTops, bagTops] = [tops([head]), tops(bulk[2].bones)];
  const wide = (part: (typeof bulk)[number]): readonly (readonly number[])[] => part.capsules.filter((c) => c[7] > 0.5);
  const scratch: PoseScratch = createScratch(model.bones.length);
  const mats = new Float32Array(model.bones.length * 12);
  const out = createPose(model.bones.length);
  let [low, back, slim] = [0, 0, PRESS.broad]; // metres its head and its bag are to come down, and the share of its breadth it may have
  let live = false;

  /** How far the highest of `of` stands over what is free there. */
  const over = (of: readonly (typeof model.anchors)[number][], room: Room): number => {
    let most = 0;
    for (const a of of) {
      pointOn(mats, 0, a.bone, a.at, P);
      most = Math.max(most, P.y + PRESS.clear - freeAt(room.over, P.z));
    }
    return most;
  };

  /** The share of its breadth the walls leave its bulk: over 1, it has room to spread. */
  const breadth = (room: Room, scale: number): number => {
    let least = PRESS.broad;
    for (const part of bulk) {
      for (const c of wide(part)) {
        pointOn(mats, 0, c[0], [c[1], c[2], c[3]], P);
        const free = Math.min(freeAt(room.left, P.z), freeAt(room.right, P.z)) - PRESS.side;
        least = Math.min(least, free / (c[7] * scale));
      }
    }
    return Math.max(PRESS.narrow, least);
  };

  return {
    lay(pose, room, striking, scale, dt) {
      if (!room && low + back < 1e-3 && slim > 0.999 && arms.every((a) => Math.abs(a.turn) < 1e-3)) {
        live = false;
        for (const a of arms) a.turn = 0;
        return pose;
      }
      ORIGIN.scale = scale;
      boneMatrices(model, pose, ORIGIN, scratch, mats, 0);
      const { wq, wp } = scratch;
      const near = (rate: number): number => (live ? 1 - Math.exp(-rate * dt) : 1);
      copyPose(pose, out);
      turns.of.fill(0);
      if (room) {
        arms.forEach((a, k) => {
          a.bones.forEach((b, i) => laid[k].at.set([wp[b * 3], wp[b * 3 + 1], wp[b * 3 + 2]], i * 3));
          pointOn(mats, 0, a.end[0], a.end[1], P);
          laid[k].at.set([P.x, P.y, P.z], a.bones.length * 3);
        });
        armTurns(laid, room, striking, turns);
      }
      arms.forEach((a, k) => { // as the walls have it, but for a wall come upon at once
        const most = live ? (Math.abs(turns.of[k]) > Math.abs(a.turn) ? PRESS.draws : PRESS.spreads) * dt : Infinity;
        turns.of[k] = a.turn + Math.min(most, Math.max(-most, turns.of[k] - a.turn));
      });
      closeFan(laid, turns);
      arms.forEach((a, k) => {
        a.turn = turns.of[k];
        if (Math.abs(a.turn) > 1e-4) for (let i = 0; i <= SQUEEZE.bends.length && i < a.bones.length; i++) turnBone(out, wq, model.bones[a.bones[i]].parent, a.bones[i], 0, 1, 0, bendOf(i, a.turn));
      });
      const k = near(PRESS.bulk);
      low += ((room ? over(headTops, room) : 0) - low) * k;
      back += ((room ? over(bagTops, room) : 0) - back) * k;
      slim += ((room ? breadth(room, scale) : PRESS.broad) - slim) * k;
      live = true;
      if (low + back > 1e-3 || slim < 0.999) press(wq, wp, scale);
      return out;
    },
  };

  /** Presses its bulk: the head flattened by `low`, the bag laid back and thinned by `back`, all of it narrowed to `slim`. */
  function press(wq: Float32Array, wp: Float32Array, scale: number): void {
    const flat = (keeps: number): [number, number, number] => {
      const x = Math.min(slim, 1 + PRESS.wider * (1 - keeps));
      return [x, keeps, Math.min(PRESS.longer, 1 / Math.sqrt(x * keeps))];
    };
    const swell = (b: number, s: readonly [number, number, number]): void => {
      for (let c = 0; c < 3; c++) out.scl[b * 3 + c] *= s[c];
    };
    const shift = (b: number, from: number, s: readonly [number, number, number]): void => { // a joint that sits on what is pressed goes with it
      for (let c = 0; c < 3; c++) out.pos[b * 3 + c] += (s[c] - 1) * (model.bones[b].at[c] - model.bones[from].at[c]);
    };
    if (low > 1e-3 || slim < 0.999) {
      const crown = headTops.reduce((most, a) => (pointOn(mats, 0, a.bone, a.at, P), Math.max(most, P.y)), wp[head * 3 + 1] + 0.1);
      const keeps = Math.max(PRESS.flat, 1 - low / (crown - wp[head * 3 + 1]));
      const s = along(wq, head, flat(keeps));
      swell(head, s);
      for (const b of onHead) shift(b, head, s);
    }
    const laid = Math.min(1, back / ((PRESS.sinks + PRESS.thin) * scale));
    if (laid > 1e-3) turnBone(out, wq, model.bones[bag].parent, bag, 1, 0, 0, (-laid * PRESS.back * Math.PI) / 180);
    for (const b of bulk[2].bones) swell(b, along(wq, b, flat(1 - PRESS.thin * laid)));
    if (slim < 0.999) {
      const s = along(wq, trunk, [slim, 1, 1]);
      swell(trunk, s);
      for (const b of under) shift(b, trunk, s);
    }
  }
}
