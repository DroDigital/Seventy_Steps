/**
 * A body with no bones in it gives to the place it is in (2026-12-22, Phase 17a; asked by the author: "octopuses can actually squeeze
 * through tight passages irl"; the tale has its god, who "gropingly squeezed Its gelatinous green immensity through the black doorway").
 * What stands about it is felt each step: how far the walls are to either side of its middle line at stations along its length, what
 * hangs over each, and how far that line is free before it and behind. It goes wherever its least size goes (`squeeze`, data/schema.ts),
 * the rest of its breadth leaning out of the stone. How its limbs lie in that room: systems/squeezeLimbs.ts. Pure: no Three.js.
 */

import { clamp, type V3 } from '../core/geom';
import type { Squeeze } from '../data/schema';
import { SQUEEZE } from '../data/squeezeTuning';
import { colliderBounds, firstHit, resolveCapsule, type Collider, type CollisionWorld } from '../world/colliders';
import type { Body } from './components';

const MID = (SQUEEZE.stations - 1) / 2;

/** What is about a soft body, in its own frame: z ahead of it, x to its left. */
export interface Room {
  left: Float32Array; // metres free to its left of its middle line, at each station...
  right: Float32Array; // ...to its right...
  over: Float32Array; // ...and above its feet
  ahead: number; // metres its middle line is free before it...
  behind: number; // ...and behind it
  tight: boolean; // whether any of it is near enough to matter
  felt: number; // how often it has changed
  calm: boolean; // whether it has come to what is there
  from: { x: number; y: number; z: number; yaw: number }; // where it was felt from
}

const rooms = new WeakMap<Body, Room>();

/** What a soft body feels about it now; undefined for any other body, or where nothing is near it. */
export function roomOf(body: Body | undefined): Room | undefined {
  const room = body && rooms.get(body);
  return room?.tight ? room : undefined;
}

/** What is free at `z` metres along its length, between the stations. */
export function freeAt(of: Float32Array, z: number): number {
  const k = clamp(z / SQUEEZE.apart + MID, 0, SQUEEZE.stations - 1);
  const i = Math.min(Math.floor(k), SQUEEZE.stations - 2);
  return of[i] + (of[i + 1] - of[i]) * (k - i);
}

const solid: Collider[] = [];
const WIDER = SQUEEZE.apart / 2;

/** `c` broader by half the way between two stations, so that no corner falls between them. */
const broader = (c: Collider): Collider =>
  c.kind === 'box'
    ? { ...c, min: { x: c.min.x - WIDER, y: c.min.y, z: c.min.z - WIDER }, max: { x: c.max.x + WIDER, y: c.max.y, z: c.max.z + WIDER } }
    : c.kind === 'obox' ? { ...c, hx: c.hx + WIDER, hz: c.hz + WIDER } : { ...c, radius: c.radius + WIDER };

/** The walls and lintels near enough to `at` to press what stands there, each `broader`. */
function solids(w: CollisionWorld, at: V3): Collider[] {
  const r = SQUEEZE.far * 1.5;
  solid.length = 0;
  for (const list of [w.colliders, w.near?.(at.x - r, at.z - r, at.x + r, at.z + r) ?? []]) {
    for (const c of list) {
      if (w.off.has(c) || c.fall || c.edge) continue;
      const [y0, y1] = c.kind === 'box' ? [c.min.y, c.max.y] : [c.y0, c.y1];
      if (y1 < at.y + SQUEEZE.low || y0 > at.y + SQUEEZE.tall) continue;
      const b = colliderBounds(c);
      if (b.x0 < at.x + r && b.x1 > at.x - r && b.z0 < at.z + r && b.z1 > at.z - r) solid.push(broader(c));
    }
  }
  return solid;
}

const fresh = (): Room => {
  const of = (): Float32Array => new Float32Array(SQUEEZE.stations);
  return { left: of(), right: of(), over: of(), ahead: 0, behind: 0, tight: false, felt: 0, calm: false, from: { x: NaN, y: 0, z: 0, yaw: 0 } };
};
const now = fresh();

/** What a row of stations lets it keep: no more at each than its neighbours allow, `slope` metres for each metre toward them. */
function funnel(of: Float32Array, slope: number): void {
  const most = slope * SQUEEZE.apart;
  for (let k = 1; k < of.length; k++) of[k] = Math.min(of[k], of[k - 1] + most);
  for (let k = of.length - 2; k >= 0; k--) of[k] = Math.min(of[k], of[k + 1] + most);
}

/** Feels the room about a soft body standing at `at`, `dt` seconds on. */
export function feelRoom(w: CollisionWorld, body: Body, at: V3, yaw: number, dt: number): void {
  let room = rooms.get(body);
  if (!room) rooms.set(body, (room = fresh()));
  const was = room.from;
  const still = was.x === at.x && was.y === at.y && was.z === at.z && was.yaw === yaw;
  if (still && room.calm) return;
  const near = solids(w, at);
  if (!near.length && !room.tight) return;
  const [fx, fz] = [Math.sin(yaw), Math.cos(yaw)];
  const F = SQUEEZE.far;
  const cast = (z: number, dx: number, dy: number, dz: number, far: number): number =>
    far * firstHit(w, near, { x: at.x + fx * z, y: at.y + SQUEEZE.knee, z: at.z + fz * z }, { x: dx * far, y: dy * far, z: dz * far }, 1);
  now.ahead = cast(0, fx, 0, fz, F) + WIDER;
  now.behind = cast(0, -fx, 0, -fz, F) + WIDER;
  for (let k = 0; k < SQUEEZE.stations; k++) {
    const z = clamp((k - MID) * SQUEEZE.apart, WIDER + 0.05 - now.behind, now.ahead - WIDER - 0.05); // (past a wall across its way, what the last place before it has)
    now.left[k] = cast(z, fz, 0, -fx, F) + WIDER;
    now.right[k] = cast(z, -fz, 0, fx, F) + WIDER;
    now.over[k] = SQUEEZE.knee + cast(z, 0, 1, 0, SQUEEZE.tall);
  }
  funnel(now.left, SQUEEZE.draw);
  funnel(now.right, SQUEEZE.draw);
  funnel(now.over, SQUEEZE.bow);
  const most = was.x !== was.x || Math.hypot(at.x - was.x, at.z - was.z) > 3 ? Infinity : SQUEEZE.eases * dt; // (set down in a new place, it is as it finds itself)
  let moved = 0;
  const ease = (from: number, to: number): number => {
    const step = clamp(to - from, -most, most);
    moved = Math.max(moved, Math.abs(step));
    return from + step;
  };
  for (const row of ['left', 'right', 'over'] as const) for (let k = 0; k < SQUEEZE.stations; k++) room[row][k] = ease(room[row][k], now[row][k]);
  room.ahead = ease(room.ahead, now.ahead);
  room.behind = ease(room.behind, now.behind);
  room.calm = moved < 1e-4;
  room.tight = near.length > 0 || !room.calm;
  if (!still || !room.calm) room.felt++;
  Object.assign(was, { x: at.x, y: at.y, z: at.z, yaw });
}

const whole = { x: 0, y: 0, z: 0 };

/** Takes a soft body that has come from `was` out of the stone: its least size never enters it, and the rest of its breadth leans out a share a step, so that it goes on through what is narrower than itself. */
export function giveWay(w: CollisionWorld, pos: V3, body: Body, soft: Squeeze, was: { x: number; z: number }): void {
  resolveCapsule(w, pos, soft.radius, soft.height);
  Object.assign(whole, pos);
  resolveCapsule(w, whole, body.radius, soft.height);
  let [px, pz] = [whole.x - pos.x, whole.z - pos.z];
  const [ux, uz] = [pos.x - was.x, pos.z - was.z];
  const against = (px * ux + pz * uz) / Math.max(1e-9, ux * ux + uz * uz);
  if (against < 0) [px, pz] = [px - ux * against * (1 - SQUEEZE.slows), pz - uz * against * (1 - SQUEEZE.slows)];
  pos.x += px * SQUEEZE.lean;
  pos.z += pz * SQUEEZE.lean;
  resolveCapsule(w, pos, soft.radius, soft.height);
}
