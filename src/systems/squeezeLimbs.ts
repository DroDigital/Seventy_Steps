/**
 * How a body with no bones in it lies in the room it feels about it (2026-12-22, Phase 17a; systems/squeeze.ts): its arms are turned in
 * about their roots until they lie clear of the walls, the great ones on before it and the others trailing; one it lifts to strike swings
 * free. Its bulk is pressed between the walls and under what hangs over it. What a blade can strike (hurtParts.ts) and what is drawn
 * (render/models/modelSqueeze.ts) are laid by the same rule. Pure: no Three.js.
 */

import { clamp } from '../core/geom';
import type { HurtShape } from '../data/hurt/shape';
import type { Squeeze } from '../data/schema';
import { SQUEEZE } from '../data/squeezeTuning';
import { freeAt, type Room } from './squeeze';

/** One arm of a soft body: its joints and its end as they lie in the body's frame, metres, x, y, z after x, y, z, and how thick it is at each joint. */
export interface Arm {
  joints: number;
  at: Float64Array;
  thick: Float64Array;
  side: 1 | -1; // 1: at its left
  ahead: boolean; // sent on before it, or trailing
}

/** The arms of a body whose parts have so many joints each, by its entry, in the order `armTurns` wants them: which part each is, and how it goes through. */
export function armsOf(soft: Squeeze, joints: (part: string) => number): { part: string; arm: Arm }[] {
  const arm = (part: string, ahead: boolean): { part: string; arm: Arm } => {
    const n = joints(part);
    return { part, arm: { joints: n, at: new Float64Array((n + 1) * 3), thick: new Float64Array(n), side: part.endsWith('R') ? -1 : 1, ahead } };
  };
  return [...soft.ahead.map((p) => arm(p, true)), ...soft.behind.flat().map((p) => arm(p, false))].filter((a) => a.arm.joints > 0);
}

const share = (joint: number): number => SQUEEZE.bends[joint] ?? 1;

/** How far out of the room an arm would lie with `turn` radians taken at its root (from straight ahead toward its left): 0 when it is clear. */
function outBy(a: Arm, room: Room, turn: number): number {
  let [x, z, worst] = [a.at[0], a.at[2], 0];
  for (let i = 0; i < a.joints; i++) {
    const [s, c] = [Math.sin(turn * share(i)), Math.cos(turn * share(i))];
    const [dx, dz] = [a.at[i * 3 + 3] - a.at[i * 3], a.at[i * 3 + 5] - a.at[i * 3 + 2]];
    x += dx * c + dz * s;
    z += dz * c - dx * s;
    if (i === 0) continue; // (its root is in the body)
    const r = a.thick[Math.min(i + 1, a.joints - 1)] + SQUEEZE.skin;
    const own = freeAt(a.side > 0 ? room.left : room.right, z);
    const other = freeAt(a.side > 0 ? room.right : room.left, z);
    worst = Math.max(worst, a.side * x + r - own, -a.side * x + r - other, z + r - room.ahead, -z + r - room.behind);
  }
  return worst;
}

const STEP = 0.07; // radians between the turns tried
const OUTWARD = 1.2; // radians an arm may be turned the other way, from a wall across its body's way
const outs = new Float64Array(64); // how far out of the room it lies at each turn tried

/**
 * The turn `way`, up to `most` radians, that lays the arm clear; or the one that leaves it least out of the room; and by how much it is
 * out. Of the turns that are clear it is let out from the one nearest to `from` only as far as it stays clear all the way: so an arm
 * that trails is drawn through a doorway to its end before it spreads, and is not thrown through the jamb.
 */
function turnBy(a: Arm, room: Room, way: number, most: number, from: number): { turn: number; out: number } {
  const tries = Math.min(outs.length - 1, Math.ceil(most / STEP));
  let [least, clear] = [0, -1];
  for (let k = 0; k <= tries; k++) {
    outs[k] = outBy(a, room, way * k * STEP);
    if (outs[k] < outs[least] - 1e-3) least = k;
    if (outs[k] <= 0 && (clear < 0 || Math.abs(k * STEP - from) < Math.abs(clear * STEP - from))) clear = k;
  }
  if (clear < 0) return { turn: way * least * STEP, out: outs[least] };
  while (clear > 0 && outs[clear - 1] <= 0) clear--;
  if (clear === 0) return { turn: 0, out: 0 };
  let [lo, hi] = [(clear - 1) * STEP, clear * STEP];
  for (let k = 0; k < 5; k++) {
    const mid = (lo + hi) / 2;
    if (outBy(a, room, way * mid) <= 0) hi = mid;
    else lo = mid;
  }
  return { turn: way * hi, out: 0 };
}

/** A body's arms as the room has them: how far each is turned at its root, and how far it is from there to straight ahead, or straight behind. */
export interface Turns { of: Float64Array; most: Float64Array }

export const turnsFor = (arms: readonly Arm[]): Turns => ({ of: new Float64Array(arms.length), most: new Float64Array(arms.length) });

/**
 * How far each arm is turned at its root to lie clear of the walls, into `turns`: in toward its body's middle line, or out from it
 * before a wall across its way. `striking`: its body is in a blow, and what of it is lifted swings free.
 */
export function armTurns(arms: readonly Arm[], room: Room, striking: boolean, turns: Turns): void {
  arms.forEach((a, i) => {
    const end = a.joints * 3;
    let bearing = Math.atan2(a.side * (a.at[end] - a.at[0]), a.at[end + 2] - a.at[2]); // off straight ahead, on its own side
    if (bearing < -Math.PI / 2) bearing += 2 * Math.PI; // (behind it, and over to the other)
    const [way, most] = a.ahead ? [-a.side, clamp(bearing, 0, 1.6)] : [a.side, clamp(Math.PI - bearing, 0, 2.2)];
    turns.of[i] = 0;
    turns.most[i] = most;
    const up = striking ? clamp((a.at[end + 1] - SQUEEZE.lies[0]) / (SQUEEZE.lies[1] - SQUEEZE.lies[0]), 0, 1) : 0;
    if (up >= 1) return;
    let best = turnBy(a, room, way, most + SQUEEZE.past, most);
    if (best.out > 0 && (a.ahead ? room.ahead : room.behind) < SQUEEZE.far) {
      const out = turnBy(a, room, -way, OUTWARD, 0);
      if (out.out < best.out) best = out;
    }
    turns.of[i] = best.turn * (1 - up * up * (3 - 2 * up));
  });
}

/** The arms that trail close like a fan: each pair goes `SQUEEZE.fan` times the share of its way to straight behind that the pair without it has gone, or further, so that none is laid across another. */
export function closeFan(arms: readonly Arm[], turns: Turns): void {
  let [left, right] = [0, 0];
  arms.forEach((a, i) => {
    if (a.ahead) return;
    const most = Math.max(0.05, turns.most[i]);
    const without = a.side > 0 ? left : right;
    const closed = Math.max((turns.of[i] * a.side) / most, without);
    if (closed > 0 && closed === without) turns.of[i] = a.side * most * closed;
    if (a.side > 0) left = Math.max(0, closed * SQUEEZE.fan);
    else right = Math.max(0, closed * SQUEEZE.fan);
  });
}

/** Lays the arm so turned: its joints and its end where they come to. */
export function layArm(a: Arm, turn: number): void {
  let [x, z, wasX, wasZ] = [a.at[0], a.at[2], a.at[0], a.at[2]];
  for (let i = 0; i < a.joints; i++) {
    const o = i * 3 + 3;
    const [s, c] = [Math.sin(turn * share(i)), Math.cos(turn * share(i))];
    const [dx, dz] = [a.at[o] - wasX, a.at[o + 2] - wasZ];
    [wasX, wasZ] = [a.at[o], a.at[o + 2]];
    x += dx * c + dz * s;
    z += dz * c - dx * s;
    a.at[o] = x;
    a.at[o + 2] = z;
  }
}

/** The turn each joint of an arm turned by `turn` takes past the one before it. */
export const bendOf = (joint: number, turn: number): number => turn * (share(joint) - (joint > 0 ? share(joint - 1) : 0));

interface Limbs { arms: Arm[]; first: number[]; turns: Turns; bulk: number[] }
const limbs = new WeakMap<HurtShape, Limbs>();

/** A baked shape's arms, by the first capsule of each, and the capsules of its bulk. */
function limbsOf(s: HurtShape, soft: Squeeze): Limbs {
  let of = limbs.get(s);
  if (!of) {
    const count = (part: string): number => s.part.filter((p) => s.parts[p] === part).length;
    const all = armsOf(soft, count);
    const [arms, first] = [all.map((a) => a.arm), all.map((a) => s.part.indexOf(s.parts.indexOf(a.part)))];
    const held = new Set(arms.flatMap((a, k) => Array.from({ length: a.joints }, (_, i) => first[k] + i)));
    limbs.set(s, (of = { arms, first, turns: turnsFor(arms), bulk: Array.from(s.part, (_, i) => i).filter((i) => !held.has(i) && s.radius[i] > 0.5) }));
  }
  return of;
}

/** A soft body's struck parts (`caps`, as `capsulesAt` leaves them) as the room about it has them; `striking`: it is in a blow. */
export function pressCaps(s: HurtShape, soft: Squeeze, caps: Float32Array, room: Room, striking: boolean, scale: number): void {
  const { arms, first, turns, bulk } = limbsOf(s, soft);
  arms.forEach((arm, a) => {
    for (let i = 0; i <= arm.joints; i++) {
      const o = i < arm.joints ? (first[a] + i) * 7 : (first[a] + i - 1) * 7 + 3;
      for (let k = 0; k < 3; k++) arm.at[i * 3 + k] = caps[o + k] * scale;
      if (i < arm.joints) arm.thick[i] = s.radius[first[a] + i] * scale;
    }
  });
  armTurns(arms, room, striking, turns);
  closeFan(arms, turns);
  arms.forEach((arm, a) => {
    if (turns.of[a] === 0) return;
    layArm(arm, turns.of[a]);
    for (let i = 0; i < arm.joints; i++) for (let k = 0; k < 6; k++) caps[(first[a] + i) * 7 + k] = arm.at[i * 3 + k] / scale;
  });
  for (const i of bulk) {
    const o = i * 7;
    for (const e of [o, o + 3]) {
      const z = caps[e + 2] * scale;
      const [left, right] = [freeAt(room.left, z), freeAt(room.right, z)];
      const r = Math.min(caps[o + 6] * scale, (left + right) / 2);
      caps[e] = clamp(caps[e] * scale, r - right, left - r) / scale;
      caps[e + 1] = Math.min(caps[e + 1] * scale, freeAt(room.over, z) - r * 0.9) / scale;
      caps[o + 6] = r / scale;
    }
  }
}
