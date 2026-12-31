/**
 * The parts of a great adversary as they stand in the investigator's way (solid.ts): the capsules a blade meets (hurtParts.ts), but where its clip
 * changes, from its walk to its stand or into a blow, they go over from the one pose to the other in the time the picture takes, where a blade finds
 * them in the new pose at once. A colossus's foot went 1.9 m in a frame. The difference is taken once, in the body's own frame, and dies away.
 * Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import type { HurtClip } from '../data/hurt/shape';
import { OWN_SPECS } from '../data/bossMoves';
import { isLimb, ROUNDS, SOLID, strikesWith } from '../data/solidTuning';
import type { Body, Game } from './components';
import { hoverOf } from './components';
import { partsNow, shapeOf } from './hurtParts';

const TRUNK = 0;
/** A part it strikes with. */
export const LIMB = 1;
/** One that is thin enough to be rolled through, too. */
export const THIN = 2;

export interface SolidParts {
  caps: Float32Array; // in the world: seven floats each, two ends and a radius
  n: number;
  kind: Uint8Array; // of each: LIMB, THIN
  x: number; // where the body stands
  y: number;
  z: number;
  yaw: number;
  reach: number; // metres from there past which no part of it ever is
}

interface Kept extends SolidParts { asset: string | undefined; clip: HurtClip | null; off: Float32Array; left: number; at: number }
const kept = new WeakMap<Body, Kept>();

function create(body: Body): Kept {
  const s = shapeOf(body);
  const n = s ? s.radius.length : 1;
  const kind = new Uint8Array(n);
  const k = s ? body.height / s.height : 1;
  if (s) for (let i = 0; i < n; i++) kind[i] = isLimb(s.parts[s.part[i]], s.radius[i] * k) ? LIMB | (s.radius[i] * k <= SOLID.thin ? THIN : 0) : TRUNK;
  return { caps: new Float32Array(n * 7), n, kind, x: 0, y: 0, z: 0, yaw: 0, reach: s ? s.reach * k : 0, asset: body.hurt, clip: null, off: new Float32Array(n * 6), left: 0, at: -1 };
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

/** How the parts of `e` stand now; the arrays are the body's own, read them before it is asked again. Null for a thing with no body. */
export function solidParts(g: Game, e: Entity): SolidParts | null {
  const body = g.ecs.c.body.get(e);
  const tr = g.ecs.c.transform.get(e);
  if (!body || !tr) return null;
  let k = kept.get(body);
  if (!k || k.asset !== body.hurt) kept.set(body, (k = create(body)));
  const y = tr.pos.y + hoverOf(g.ecs.c.brain.get(e));
  const p = partsNow(g, e);
  if (!p) round(k, body, tr.pos.x, y, tr.pos.z);
  else {
    if (g.frame > k.at + 2) k.clip = null; // (out of sight, or long unasked: it has no pose to come out of)
    if (k.clip !== p.clip) {
      if (k.clip) differ(k, p.caps, p.x, p.y, p.z, p.yaw);
      else k.left = 0;
      k.clip = p.clip;
    } else if (g.frame !== k.at && k.left > 0) k.left--;
    k.caps.set(p.caps);
    if (k.left > 0) lay(k, p.yaw);
    [k.x, k.y, k.z, k.yaw] = [p.x, p.y, p.z, p.yaw];
    k.at = g.frame;
    return k;
  }
  [k.x, k.y, k.z, k.yaw, k.at] = [tr.pos.x, y, tr.pos.z, tr.yaw, g.frame];
  return k;
}

/** What each end as it last stood is off its place in the new pose, in the body's own frame. */
function differ(k: Kept, caps: Float32Array, x: number, y: number, z: number, yaw: number): void {
  const [s0, c0, s1, c1] = [Math.sin(k.yaw), Math.cos(k.yaw), Math.sin(yaw), Math.cos(yaw)];
  for (let i = 0; i < k.n; i++) {
    for (let end = 0; end < 2; end++) {
      const o = i * 7 + end * 3;
      const w = i * 6 + end * 3;
      const ax = k.caps[o] - k.x;
      const az = k.caps[o + 2] - k.z;
      const bx = caps[o] - x;
      const bz = caps[o + 2] - z;
      k.off[w] = ax * c0 - az * s0 - (bx * c1 - bz * s1);
      k.off[w + 1] = k.caps[o + 1] - k.y - (caps[o + 1] - y);
      k.off[w + 2] = ax * s0 + az * c0 - (bx * s1 + bz * c1);
    }
  }
  k.left = SOLID.blend;
}

/** Lays what is left of that difference on. */
function lay(k: Kept, yaw: number): void {
  const t = k.left / (SOLID.blend + 1);
  const w = t * t * (3 - 2 * t);
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  for (let i = 0; i < k.n; i++) {
    for (let end = 0; end < 2; end++) {
      const o = i * 7 + end * 3;
      const f = i * 6 + end * 3;
      const x = k.off[f] * w;
      const z = k.off[f + 2] * w;
      k.caps[o] += x * c + z * s;
      k.caps[o + 1] += k.off[f + 1] * w;
      k.caps[o + 2] += -x * s + z * c;
    }
  }
}
