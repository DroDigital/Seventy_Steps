/**
 * A body set in its place (the author, 2026-12-28: "make sure the bosses feet/grounding never slides even when it turns on the spot"): one
 * that cannot walk, held at its post or of no speed (the growth in a cellar's earth, a thing at the bottom of a well, a window, a man in
 * his chair, a Shape on its stone). A man who walks into it, a blow or a wind moves it not at all (movement.ts): it gave way before by the
 * share its footprint weighed, and slid metres through its room in one fight. And it keeps here how it stands there while the simulation
 * turns it to who it fights: the way it was set down, which what is part of the place goes on lying by; where what it heaves up out of the
 * floor came up; and, of one that is walked round on its corners, how it stands on them now (wardrobe.ts). The picture is drawn by this
 * (render/models/life/place.ts), and struck by it: `standsAt` and `waysOf` are what hurtParts.ts asks. Which body does what is said in its
 * motion (data/motion/placeTypes.ts). Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { HURT_DATA } from '../data/hurt';
import type { HurtShape } from '../data/hurt/shape';
import { motionOf } from '../data/motion/bossMotion';
import { castOf } from '../data/motion/casts';
import type { MotionPlace } from '../data/motion/placeTypes';
import type { EntityDef } from '../data/schema';
import { moveDef } from './actions';
import type { Actor, Body, Game, Transform } from './components';
import { createStood, createWalk, stepWalk, stoodAs, type Walk } from './wardrobe';

export interface Placed {
  yaw: number; // the way it was set down
  size: number; // how large it is against its model
  risen?: number; // the yaw at which what is now over the ground came up out of it; none, and it is all under
  walk?: Walk;
}

const DEG = Math.PI / 180;
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/** What is said of how the model `asset` stands in its place. */
export const placeOf = (asset: string | undefined): MotionPlace | undefined => (asset ? motionOf(asset)?.place : undefined);

/** The body of a creature that cannot walk is set down facing `yaw`, and lies as it was if it is down already; one that can walk is free. */
export function setDown(body: Body, def: EntityDef, yaw: number): void {
  if (!def.model?.posted && def.stats.speed > 0) {
    body.placed = undefined;
    return;
  }
  const size = body.height / (HURT_DATA[body.hurt ?? '']?.height ?? body.height);
  body.placed ??= { yaw, size, walk: placeOf(body.hurt)?.walks && createWalk(yaw) };
}

/** Seconds until what it is about strikes, or goes off; Infinity: it is about nothing that will. */
function due(a: Actor | undefined): number {
  const def = a && a.move !== null ? moveDef(a) : undefined;
  if (!a || !def) return Infinity;
  const at = def.hit?.window[0] ?? castOf(def)?.from;
  return at === undefined || a.frame > at ? Infinity : (at - a.frame) / 60;
}

/** Whether what it heaves up is over the ground at `frame` of `move`. */
export function isOut(place: MotionPlace, move: string | null | undefined, frame: number): boolean {
  const span = move ? place.heaves?.out[move] : undefined;
  return !!span && frame >= span[0] && frame < span[1];
}

/** Each tick, once it has been turned. */
export function stepPlaced(g: Game, e: Entity, body: Body, tr: Transform, dt: number): void {
  const placed = body.placed!;
  const place = placeOf(body.hurt);
  if (!place) return;
  const a = g.ecs.c.actor.get(e);
  if (place.heaves) placed.risen = isOut(place, a?.move, a?.frame ?? 0) ? placed.risen ?? tr.yaw : undefined;
  if (place.walks && placed.walk) stepWalk(placed.walk, place.walks, placed.size, tr.yaw, dt, due(a));
}

/** How far what was heaved up goes over sideways on its foot after who has gone round by `by` since it came up: radians about the way it lies, its top to its left. */
export const leanOf = (place: MotionPlace, by: number): number => {
  const most = place.heaves!.leans * DEG;
  return most * Math.tanh(wrap(by) / most);
};

const STOOD = createStood();
const AT = { x: 0, z: 0, yaw: 0 };

/** Where a body is drawn, and struck, and the way it faces there: at its post if it is held at one; as it stands on its corners if it is walked on them; else where it is. Read it before it is asked again. */
export function standsAt(body: Body, tr: Transform): { x: number; z: number; yaw: number } {
  [AT.x, AT.z, AT.yaw] = [tr.pos.x, tr.pos.z, body.post ?? tr.yaw];
  const walk = body.placed?.walk;
  const spec = walk && placeOf(body.hurt)?.walks;
  if (walk && spec) {
    stoodAs(walk, spec, body.placed!.size, 0, STOOD);
    [AT.x, AT.z, AT.yaw] = [AT.x + STOOD.x, AT.z + STOOD.z, STOOD.yaw];
  }
  return AT;
}

const [WITH, LAIN, HEAVED] = [0, 1, 2];
const kinds = new WeakMap<HurtShape, Uint8Array | null>();

/** Of each capsule of `s` whether it goes with the body (0), lies as it was set down (1) or is of what was heaved up (2); null for a body all of which goes with it. */
function kindsOf(asset: string | undefined, s: HurtShape): Uint8Array | null {
  let k = kinds.get(s);
  if (k === undefined) {
    const place = placeOf(asset);
    const by = s.parts.map((name) => (place?.lain?.includes(name) ? LAIN : place?.heaves?.part === name ? HEAVED : WITH));
    kinds.set(s, (k = by.some((v) => v !== WITH) ? Uint8Array.from(s.part, (p) => by[p]) : null));
  }
  return k;
}

/** The parts of a body that go another way than it faces, brought there by its own axes in `caps` (seven floats a capsule, as `capsulesAt` writes them), before it is turned to face `yaw`. */
export function turnApart(body: Body, s: HurtShape, caps: Float32Array, yaw: number): void {
  const placed = body.placed;
  const kind = placed && kindsOf(body.hurt, s);
  if (!placed || !kind) return;
  const place = placeOf(body.hurt)!;
  const lain = wrap(placed.yaw - yaw);
  const heaved = placed.risen === undefined ? 0 : wrap(placed.risen - yaw);
  const lean = heaved ? leanOf(place, -heaved) : 0;
  for (let i = 0; i < kind.length; i++) {
    if (kind[i] === WITH) continue;
    const by = kind[i] === LAIN ? lain : heaved;
    const over = kind[i] === LAIN ? 0 : lean;
    if (!by) continue;
    const [sin, cos, s1, c1] = [Math.sin(by), Math.cos(by), Math.sin(over), Math.cos(over)];
    for (const o of [i * 7, i * 7 + 3]) {
      const [x, y, z] = [caps[o] * c1 + caps[o + 1] * s1, caps[o + 1] * c1 - caps[o] * s1, caps[o + 2]]; // (over on its foot, to its left)
      caps[o] = x * cos + z * sin;
      caps[o + 1] = y;
      caps[o + 2] = z * cos - x * sin;
    }
  }
}
