/**
 * Where a colossus with a model lets another body stand (2026-12-07): it is struck only where its parts are (hurtParts.ts), so a
 * body is kept out of its legs, not off its whole breadth. Its shins and feet, posed as they stand now (the same pose a blade
 * meets), are walls of their own thickness from the ground to the other body's height; between and under them the ground is
 * free, and the investigator may walk in under the body. Only the shove between two bodies reads this (movement.ts): the
 * world's walls, the arena's bounds, a blow's origin, the dread of its presence and the picture still take its whole radius,
 * and two colossi still keep their radii apart. One who strikes at it turns to the nearest of its parts, not to its middle, which
 * between its legs is empty air (`strikeAt`).
 * Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { STANCE, ZONES } from '../data/bossTuning';
import { SOLID } from '../data/solidTuning';
import { COMBAT } from '../data/tuning';
import type { HurtShape } from '../data/hurt/shape';
import type { Body, Game } from './components';
import { partsNow, shapeOf } from './hurtParts';

/** The parts a body stands on (legs, feet, grounded forepaws, and the arched tendrils Mother Hydra stands on, 2026-12-20): what keeps another out from under a colossus. */
const LEG = /^(shin|foot|paw|stalk)/;
const legs = new WeakMap<HurtShape, number[]>();

/** Its legs' capsules, by their place in its shape. */
export function legsOf(s: HurtShape): number[] {
  let l = legs.get(s);
  if (!l) legs.set(s, (l = [...s.part].flatMap((p, i) => (LEG.test(s.parts[p]) ? [i] : []))));
  return l;
}

/** Whether a body is a colossus that keeps others off its legs only (one tall enough for zones, with a model's shape and legs). */
export function hasStance(g: Game, e: Entity): boolean {
  const b = g.ecs.c.body.get(e);
  const s = shapeOf(b);
  return !!s && !!b!.assembly && b!.height >= ZONES.height && legsOf(s).length > 0;
}

/**
 * How far, and which way across the ground, a body of `radius` and `height` standing at `at` must move to be clear of the
 * colossus's legs: the sum of its pushes out of each leg it stands in (null: clear). One right on a leg's line goes away from the
 * colossus's middle.
 */
export function stancePush(g: Game, e: Entity, at: { x: number; y: number; z: number }, radius: number, height: number): { x: number; z: number } | null {
  const s = shapeOf(g.ecs.c.body.get(e));
  const p = partsNow(g, e);
  const mid = g.ecs.c.transform.get(e)?.pos;
  if (!s || !p || !mid) return null;
  const caps = p.caps;
  let px = 0;
  let pz = 0;
  for (const i of legsOf(s)) { // (every leg of every colossus, several times a frame: no array is made for one the body is clear of)
    const o = i * 7;
    const r = caps[o + 6];
    let ax = caps[o];
    let az = caps[o + 2];
    let bx = caps[o + 3];
    let bz = caps[o + 5];
    const ay = caps[o + 1];
    const by = caps[o + 4];
    const lo = at.y - r; // the part of the leg beside the body, its ends' spheres counted
    const hi = at.y + height + r;
    if (Math.max(ay, by) < lo || Math.min(ay, by) > hi) continue;
    if (Math.abs(by - ay) > 1e-6) { // cut to that height
      const t0 = (lo - ay) / (by - ay);
      const t1 = (hi - ay) / (by - ay);
      const u = Math.max(0, Math.min(t0, t1));
      const v = Math.min(1, Math.max(t0, t1));
      const wx = bx - ax;
      const wz = bz - az;
      bx = ax + wx * v;
      bz = az + wz * v;
      ax += wx * u;
      az += wz * u;
    }
    const dx = bx - ax;
    const dz = bz - az;
    const span = dx * dx + dz * dz;
    const t = span > 1e-9 ? Math.min(1, Math.max(0, ((at.x + px - ax) * dx + (at.z + pz - az) * dz) / span)) : 0;
    const nx = at.x + px - ax - dx * t;
    const nz = at.z + pz - az - dz * t;
    const near = r + radius;
    if (nx * nx + nz * nz > near * near * (1 + 1e-9)) continue; // clear of it
    const d = Math.hypot(nx, nz);
    const push = near - d;
    if (push <= 1e-6) continue;
    const [ux, uz] = d > 1e-6 ? [nx / d, nz / d] : away(at.x + px - mid.x, at.z + pz - mid.z);
    px += ux * push;
    pz += uz * push;
  }
  return px || pz ? { x: px, z: pz } : null;
}

const away = (x: number, z: number): [number, number] => {
  const d = Math.hypot(x, z);
  return d > 1e-6 ? [x / d, z / d] : [1, 0];
};

const MIDDLE = -1;
/** What of a horror each who fights it turned to last: its middle, or a part. */
const turned = new WeakMap<Body, Map<Entity, number>>();

/**
 * Where one standing at `from` turns to strike a body, and how far its skin is there. A colossus with a model: the part of it that is nearest to his blade, from his knee to his waist
 * (a lock or a blade's assist that turned him to its middle, standing among its legs, faced him at nothing). Any other horror with one (2026-12-31: every part of it holds him off now,
 * solid.ts): its middle, as long as something of it lies before him on the way there that his blade comes to; else the nearest part too, a tail, a wing, an arm laid on the ground, and
 * the further round it is the nearer it has to be. What he has turned to he keeps to till another is well nearer, or he would look from one of its ropes to the next as they swing. Any
 * other body: its place, its skin its radius off. `who` turns: each of two who play together keeps to what he himself has turned to (one's aim jumped with the other's, 2027-01-02).
 * `asks`: he has turned to nothing yet, as one who has still to choose between several of them.
 */
export function strikeAt(g: Game, e: Entity, from: { x: number; y: number; z: number }, who: Entity = g.player.id, asks = false): { x: number; z: number; gap: number } | null {
  const at = g.ecs.c.transform.get(e)?.pos;
  if (!at) return null;
  const b = g.ecs.c.body.get(e);
  const [mx, mz] = [at.x - from.x, at.z - from.z];
  const far = Math.hypot(mx, mz);
  const gap = far - (b?.radius ?? 0);
  const stands = hasStance(g, e);
  const p = b && (b.solid || stands) ? partsNow(g, e) : null;
  if (!b || !p) return { x: at.x, z: at.z, gap };
  const last = turned.get(b)?.get(who) ?? MIDDLE;
  const among = stands || far < b.radius / 2; // (the middle of one he stands under is over his head, and which way it lies turns with every step: then only what is nearest counts)
  let before = Infinity;
  const beside = { x: at.x, z: at.z, gap: Infinity };
  let [least, part] = [Infinity, MIDDLE];
  for (let i = 0; i < p.n; i++) {
    for (const y of AIMED) {
      const near = towards(p.caps, i * 7, from.x, from.y + y, from.z, among ? least + SOLID.keepsTo : Math.max(least + SOLID.keepsTo, before));
      if (near === Infinity) continue; // (further than what he has: a body of sixty parts is looked at three times a frame)
      const off = among ? 0 : aside(AT.x - from.x, AT.z - from.z, mx, mz);
      if (!among && off < SOLID.before && near < before) before = near;
      const cost = near + off * SOLID.beside - (i === last ? SOLID.keepsTo : 0);
      if (cost < least) [least, part, beside.x, beside.z, beside.gap] = [cost, i, AT.x, AT.z, near];
    }
  }
  const comes = (to: number, was: boolean): boolean => to < SOLID.reaches + (was ? SOLID.keepsTo : 0);
  if (among || (!comes(before, last === MIDDLE) && comes(beside.gap, last !== MIDDLE))) {
    if (!asks) turnsTo(b, who, part);
    return beside;
  }
  if (!asks) turnsTo(b, who, MIDDLE);
  return { x: at.x, z: at.z, gap: Math.min(before, Math.max(gap, beside.gap)) };
}

/**
 * Where one who holds up his guard turns to it: its middle, for that is where a blow of its body comes from; where he stands under it, as he turns to strike. (2027-01-02: he turned
 * to the nearest part as he does to strike it, and as Father Dagon's hand swept out past him he looked after it, his back to Dagon, and the blow came in behind his guard.)
 */
export function guardTo(g: Game, e: Entity, from: { x: number; y: number; z: number }): { x: number; z: number } | null {
  const at = g.ecs.c.transform.get(e)?.pos;
  if (!at) return null;
  return Math.hypot(at.x - from.x, at.z - from.z) < (g.ecs.c.body.get(e)?.radius ?? 0) / 2 ? strikeAt(g, e, from) : at;
}

/** He has turned to `part` of it, and keeps to that. */
function turnsTo(b: Body, who: Entity, part: number): void {
  const of = turned.get(b);
  if (of) of.set(who, part);
  else turned.set(b, new Map([[who, part]]));
}

const AIMED = [COMBAT.knee, STANCE.blade] as const;
const AT = { x: 0, z: 0 }; // the point of its line that the part last asked is nearest at
/** How far (x, y, z) is from the skin of the capsule at `o`; Infinity where that is further than `most`. */
function towards(c: Float32Array, o: number, x: number, y: number, z: number, most: number): number {
  const [dx, dy, dz] = [c[o + 3] - c[o], c[o + 4] - c[o + 1], c[o + 5] - c[o + 2]];
  const span = dx * dx + dy * dy + dz * dz;
  const t = span > 1e-9 ? Math.min(1, Math.max(0, ((x - c[o]) * dx + (y - c[o + 1]) * dy + (z - c[o + 2]) * dz) / span)) : 0;
  const [nx, ny, nz] = [c[o] + dx * t, c[o + 1] + dy * t, c[o + 2] + dz * t];
  const past = most + c[o + 6] + 1e-6;
  if ((x - nx) * (x - nx) + (y - ny) * (y - ny) + (z - nz) * (z - nz) > past * past) return Infinity;
  AT.x = nx;
  AT.z = nz;
  return Math.max(0, Math.hypot(x - nx, y - ny, z - nz) - c[o + 6]);
}
/** The angle between two ways across the ground, radians. */
const aside = (ax: number, az: number, bx: number, bz: number): number => Math.abs(Math.atan2(ax * bz - az * bx, ax * bx + az * bz));
