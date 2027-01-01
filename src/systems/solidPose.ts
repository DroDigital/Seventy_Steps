/**
 * The parts of a great adversary as they stand in the investigator's way (solid.ts): the same capsules a blade meets (hurtParts.ts), where they are drawn. A blade finds each where
 * the clip of its blow has it, and out of a blow where it mostly is. Who walks into it meets what he sees: its feet where they were set down, its head turned to him, its tail and its
 * hem behind it in a turn. All of that is the body's life, laid over its clips as it is drawn (docs/BOSS_MOTION.md), so the picture's side plays each such body along with the
 * simulation and hands its parts in (`holdAsDrawn`: render/models/livingBodies.ts), and nothing here knows how. Where a body is drawn as its sprite, or nothing is drawn (the bots'
 * fights, most of the tests), its clips stand in, and its parts go over from one pose to the next where a blade finds them in the new one at once. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { OWN_SPECS } from '../data/bossMoves';
import { capsulesAt, type HurtShape } from '../data/hurt/shape';
import { isLimb, POSING, ROUNDS, SOLID, strikesWith } from '../data/solidTuning';
import { SIM } from '../data/tuning';
import { aloftLift } from './aloft';
import { hoverOf, type Body, type Game } from './components';
import { hurtPose, shapeOf, stand } from './hurtParts';
import { standsAt, turnApart } from './placed';
import { roomOf } from './squeeze';
import { pressCaps } from './squeezeLimbs';

const TRUNK = 0;
/** A part it strikes with. */
export const LIMB = 1;
/** One that is thin enough to be rolled through, too. */
export const THIN = 2;

export interface SolidParts {
  caps: Float32Array; // in the world: seven floats each, two ends and a radius
  n: number;
  kind: Uint8Array; // of each: TRUNK, or LIMB, and THIN with it
  x: number; // the middle of it, and its feet
  y: number;
  z: number;
  yaw: number;
  reach: number; // metres from there past which no part of it is
}

/** The bodies of a game as they are drawn. */
export interface DrawnBodies {
  /** Where the parts of `e` are in this step, in its own frame and its model's metres: seven floats each, in the order of its hurt shape. Null for one that is not drawn as its model. The array is the body's own. */
  step(e: Entity): Float32Array | null;
}
const drawn = new WeakMap<Game, DrawnBodies>();
/** From now on the parts of a great adversary of `g` are where `bodies` has them. */
export const holdAsDrawn = (g: Game, bodies: DrawnBodies): void => void drawn.set(g, bodies);

interface Kept extends SolidParts {
  asset: string | undefined;
  shape: HurtShape | null;
  pose: Float32Array; // as `caps`, in the body's own frame and its model's metres
  seen: boolean; // that is its pose as it is drawn
  step: number; // the frame it was last posed in
  plays: string; // out of sight: the clip it was last in...
  off: Float32Array; // ...what each end was off its new place as that began...
  left: number; // ...and the share of it that is left
  tall: number; // its height against its model's
}
const kept = new WeakMap<Body, Kept>();

function create(body: Body): Kept {
  const s = shapeOf(body);
  const n = s ? s.radius.length : 1;
  const kind = new Uint8Array(n);
  const tall = s ? body.height / s.height : 1;
  if (s) for (let i = 0; i < n; i++) kind[i] = isLimb(s.parts[s.part[i]], s.radius[i] * tall) ? LIMB | (s.radius[i] * tall <= SOLID.thin ? THIN : 0) : TRUNK;
  return {
    caps: new Float32Array(n * 7), n, kind, x: 0, y: 0, z: 0, yaw: 0, reach: 0, asset: body.hurt, shape: s, pose: new Float32Array(n * 7), seen: false, step: -9, plays: '', off: new Float32Array(n * 6), left: 0, tall,
  };
}

const blows = new Map<string, Uint8Array>();
/** Which of the parts of `body` strike in its blow `move`: 1 for each that does. */
export function strikersOf(body: Body, move: string): Uint8Array {
  const key = `${body.hurt} ${move}`;
  let on = blows.get(key);
  if (!on) {
    const s = shapeOf(body);
    const k = s ? body.height / s.height : 1;
    on = new Uint8Array(s ? s.radius.length : 1);
    if (s) for (let i = 0; i < on.length; i++) on[i] = strikesWith(s.parts[s.part[i]], OWN_SPECS[move]?.by, s.parts, s.radius[i] * k) ? 1 : 0;
    blows.set(key, on);
  }
  return on;
}

/** A body with no parts is one upright round, as broad as its circle or as is said of it, from its feet to its top. */
function round(k: Kept, body: Body, x: number, y: number, z: number): void {
  const r = ROUNDS[body.hurt ?? ''] ?? body.radius;
  const c = k.caps;
  c[0] = c[3] = x;
  c[2] = c[5] = z;
  c[1] = y;
  c[4] = y + Math.max(0, body.height - r);
  c[6] = r;
  k.reach = r;
}

/** Poses a body that is not drawn by its clips: what it is in now, and what is left of the pose it was in before. */
function byClips(g: Game, e: Entity, k: Kept, s: HurtShape, on: boolean): void {
  const { clip, name, frame } = hurtPose(g, e, s);
  const turns = k.plays !== name && k.plays !== '';
  if (turns) for (let i = 0; i < k.n; i++) for (let w = 0; w < 6; w++) k.off[i * 6 + w] = k.pose[i * 7 + w];
  capsulesAt(s, clip, frame, k.pose);
  if (turns) {
    for (let i = 0; i < k.n; i++) for (let w = 0; w < 6; w++) k.off[i * 6 + w] -= k.pose[i * 7 + w];
    k.left = 1;
  } else if (on) k.left = Math.max(0, k.left - 1 / (SIM.hz * Math.min(POSING.over[1], Math.max(POSING.over[0], POSING.man * Math.sqrt((s.height * k.tall) / 1.8)))));
  k.plays = name;
  if (k.left <= 0) return;
  const w = k.left * k.left * (3 - 2 * k.left);
  for (let i = 0; i < k.n; i++) for (let j = 0; j < 6; j++) k.pose[i * 7 + j] += k.off[i * 6 + j] * w;
}

/** Takes the parts of `e` on by a step, once a frame, when every body has moved (solid.ts). `near`: somebody it holds off is about it; no other's life is followed. */
export function stepParts(g: Game, e: Entity, near = true): void {
  const body = g.ecs.c.body.get(e);
  if (!body) return;
  let k = kept.get(body);
  if (!k || k.asset !== body.hurt) kept.set(body, (k = create(body)));
  if (!k.shape || k.step === g.frame) return;
  if (g.frame > k.step + 2) [k.plays, k.left] = ['', 0]; // (long unasked: it has no pose to come out of)
  k.step = g.frame;
  const seen = near ? drawn.get(g)?.step(e) : undefined;
  k.seen = !!seen && seen.length === k.pose.length;
  if (k.seen) {
    k.pose.set(seen!);
    k.plays = '';
  } else byClips(g, e, k, k.shape, true);
}

/** How the parts of `e` stand now; the arrays are the body's own, read them before it is asked again. Null for a thing with no body. */
export function solidParts(g: Game, e: Entity): SolidParts | null {
  const body = g.ecs.c.body.get(e);
  const tr = g.ecs.c.transform.get(e);
  if (!body || !tr) return null;
  let k = kept.get(body);
  if (!k || k.asset !== body.hurt || g.frame > k.step + 2) {
    stepParts(g, e);
    k = kept.get(body)!;
  }
  const y = tr.pos.y + hoverOf(g.ecs.c.brain.get(e)) + aloftLift(g.ecs.c.actor.get(e));
  const s = k.shape;
  if (!s) {
    round(k, body, tr.pos.x, y, tr.pos.z);
    [k.x, k.y, k.z, k.yaw] = [tr.pos.x, y, tr.pos.z, tr.yaw];
    return k;
  }
  k.caps.set(k.pose);
  if (k.seen) [k.x, k.z, k.yaw] = [tr.pos.x, tr.pos.z, body.post ?? tr.yaw]; // (how it stands in its place, and what the walls leave it, are in its pose)
  else {
    const at = standsAt(body, tr);
    const walls = roomOf(body);
    const move = g.ecs.c.actor.get(e)?.move;
    if (walls) pressCaps(s, body.squeeze!, k.caps, walls, !!move && move !== 'death' && move !== 'evade', k.tall);
    if (body.placed) turnApart(body, s, k.caps, at.yaw);
    [k.x, k.z, k.yaw] = [at.x, at.z, at.yaw];
  }
  k.y = y;
  stand(k.caps, k.n, k.x, y, k.z, k.yaw, k.tall);
  k.reach = (s.reach + POSING.trails) * k.tall;
  return k;
}
