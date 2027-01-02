/**
 * How the lens comes to look at the thing in the night sky, and how it is torn away from it (docs/OUTSIDENESS.md 4.3). It leans in from wherever the follow camera stands: round him, and never
 * through him, turning as it goes; holds the composition of data/claimLens.ts; and is at the grass by his feet when the dark lifts. Whoever looks away has it whipped down with his head,
 * and the ground is suddenly near. Walls between him and it draw it in, at once, and let it out again slowly. Pure arithmetic on places and angles; render/claimScene.ts asks it every frame.
 */

import { clamp, wrapAngle, type V3 } from '../core/geom';
import { CLAIM_BLEND, CLAIM_GRASS, CLAIM_ROUND, claimLensAt, type ClaimLens } from '../data/claimLens';
import { CLAIM } from '../data/claimScene';
import { claimEye, type ClaimPlace } from '../world/claimPlace';
import { raycast, type CollisionWorld } from '../world/colliders';
import type { Frame } from './cinemaPlan';

/** A lens: where it is, which way it looks (radians; up is positive), its roll and its width (degrees). */
export interface Eye {
  pos: V3;
  yaw: number;
  pitch: number;
  roll: number;
  fov: number;
}

const DEG = Math.PI / 180;
const HEAD = 1.5; // metres over his feet from which a wall between is looked for
const KEEP = 0.35; // ...and how far the lens stays off it
const LOW = 0.3; // metres over the ground, at the least
/** Whoever looks away: seconds the look takes to be down, how far past it that goes, and how long the ground takes to come near; then where the lens is and what it looks at. */
const AWAY = { down: 0.34, over: 5 * DEG, settles: 0.5, near: 1.05, back: 2.3, side: 0.62, up: 1.12, before: 0.42, aside: 9 * DEG } as const;
/** How far it sinks while the key for that is held. */
const SINKS = 5.5 * DEG;

const smooth = (x: number): number => {
  const k = clamp(x, 0, 1);
  return k * k * (3 - 2 * k);
};
/** From rest to rest, with no jolt at either end. */
const glide = (x: number): number => {
  const k = clamp(x, 0, 1);
  return k * k * k * (k * (6 * k - 15) + 10);
};
const mix = (a: number, b: number, k: number): number => a + (b - a) * k;

export const frameOfEye = (e: Eye): Frame => {
  const flat = Math.cos(e.pitch);
  return { pos: e.pos, look: { x: e.pos.x + Math.sin(e.yaw) * flat, y: e.pos.y + Math.sin(e.pitch), z: e.pos.z + Math.cos(e.yaw) * flat }, fov: e.fov, roll: e.roll };
};

/** What the lens is planned by: the land, where he stood as it began and which place was found for it. */
export interface ClaimStand {
  w: CollisionWorld;
  him: V3;
  place: ClaimPlace;
}

/** The composition at `t` seconds of the scene. */
export function composed({ w, him, place }: ClaimStand, t: number, still: boolean): Eye {
  const l: ClaimLens = claimLensAt(t, place.side, still);
  return { pos: claimEye(w.ground, him, place.back * l.back, l.side, l.up, l.turn), yaw: CLAIM.bearing + l.turn, pitch: l.pitch, roll: l.roll, fov: l.fov };
}

/** From the follow camera's `from` toward `to`, `k` of the way: round him, the look turning the same way round. */
export function leaned(from: Eye, to: Eye, him: V3, k: number): Eye {
  const [ax, az, bx, bz] = [from.pos.x - him.x, from.pos.z - him.z, to.pos.x - him.x, to.pos.z - him.z];
  const [a, b] = [Math.atan2(ax, az), Math.atan2(bx, bz)];
  const round = wrapAngle(b - a);
  let turn = wrapAngle(to.yaw - from.yaw);
  if (Math.abs(round) > 2 && Math.abs(turn) > 1.5 && round * turn < 0) turn += Math.sign(round) * 2 * Math.PI; // (behind his back both ways are as short: he stays in the picture)
  const [at, far] = [a + round * k, mix(Math.hypot(ax, az), Math.hypot(bx, bz), k)];
  return {
    pos: { x: him.x + Math.sin(at) * far, y: mix(from.pos.y, to.pos.y, k), z: him.z + Math.cos(at) * far },
    yaw: from.yaw + turn * k,
    pitch: mix(from.pitch, to.pitch, k),
    roll: mix(from.roll, to.roll, k),
    fov: mix(from.fov, to.fov, k),
  };
}

/** The ground at his feet, out of which the follow camera rises: `him` where he stands by now. */
export function atHisFeet({ w, place }: Pick<ClaimStand, 'w' | 'place'>, him: V3): Eye {
  const pos = claimEye(w.ground, him, CLAIM_GRASS.back, CLAIM_GRASS.side * place.side, CLAIM_GRASS.up, 0);
  const look = { x: him.x, y: w.ground(him.x, him.z) + CLAIM_GRASS.look, z: him.z };
  return { pos, yaw: Math.atan2(look.x - pos.x, look.z - pos.z), pitch: Math.atan2(look.y - pos.y, Math.hypot(look.x - pos.x, look.z - pos.z)), roll: 0, fov: CLAIM_GRASS.fov };
}

/** `u` seconds after he looked away from where the lens was `from`. */
export function tornAway({ w, place }: Pick<ClaimStand, 'w' | 'place'>, from: Eye, him: V3, u: number): Eye {
  const pos = claimEye(w.ground, him, AWAY.back, AWAY.side * place.side, AWAY.up, 0);
  const [fx, fz] = [him.x - Math.sin(CLAIM.bearing) * AWAY.before, him.z - Math.cos(CLAIM.bearing) * AWAY.before]; // (behind his heels)
  const down = Math.atan2(w.ground(fx, fz) - pos.y, Math.hypot(fx - pos.x, fz - pos.z));
  const falls = glide(u / AWAY.down);
  const past = u < AWAY.down ? 0 : Math.sin(Math.PI * clamp((u - AWAY.down) / AWAY.settles, 0, 1)) * (1 - clamp((u - AWAY.down) / AWAY.settles, 0, 1)); // (the head goes a little too far, and comes back)
  const near = glide(u / AWAY.near);
  const yaw = Math.atan2(fx - pos.x, fz - pos.z);
  return {
    pos: { x: mix(from.pos.x, pos.x, near), y: mix(from.pos.y, pos.y, near), z: mix(from.pos.z, pos.z, near) },
    yaw: from.yaw + wrapAngle(yaw - from.yaw) * near - place.side * AWAY.aside * falls * (1 - near),
    pitch: mix(from.pitch, down, falls) - AWAY.over * 1.7 * past,
    roll: from.roll * (1 - falls),
    fov: mix(from.fov, CLAIM_GRASS.fov, near),
  };
}

/** While the key is held: the look sinks a little, and comes up again if it is let go. */
export const sinking = (e: Eye, held: number): Eye => (held > 0 ? { ...e, pitch: e.pitch - SINKS * smooth(held) } : e);

/** How many seconds the lens takes to lean round him from `from` to `to`: the farther round, the longer. */
export function leansFor(from: Eye, to: Eye, him: V3): number {
  const side = (e: Eye): number => Math.atan2(e.pos.x - him.x, e.pos.z - him.z);
  const round = Math.abs(wrapAngle(side(to) - side(from)));
  return CLAIM_BLEND[0] + CLAIM_ROUND.more * clamp((round - CLAIM_ROUND.from) / (Math.PI - CLAIM_ROUND.from), 0, 1);
}

/** The share of the lean that is done. */
export const leanOf = (t: number, still: boolean, seconds: number): number => (still ? (t < 0.6 ? 0 : 1) : glide(t / seconds));

/** Draws the lens in before whatever stands between it and his head, at once, and lets it out again slowly; and keeps it over the ground. One to a scene. */
export function createKeeper(): (w: CollisionWorld, him: V3, e: Eye, dt: number) => Eye {
  let free = 1;
  return (w, him, e, dt) => {
    const head = { x: him.x, y: him.y + HEAD, z: him.z };
    const far = Math.hypot(e.pos.x - head.x, e.pos.y - head.y, e.pos.z - head.z);
    const way = raycast(w, head, e.pos);
    const open = far > 0.01 ? clamp(way - (way < 1 ? KEEP / far : 0), 0.12, 1) : 1;
    free = open < free ? open : free + (open - free) * (1 - Math.exp(-dt / 0.5));
    const [x, z] = [mix(head.x, e.pos.x, free), mix(head.z, e.pos.z, free)];
    const [y, floor] = [mix(head.y, e.pos.y, free), w.ground(x, z) + LOW];
    return { ...e, pos: { x, y: y > floor + 0.3 ? y : (y + floor + Math.hypot(y - floor, 0.12)) / 2, z } };
  };
}
