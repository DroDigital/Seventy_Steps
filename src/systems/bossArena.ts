/**
 * A boss keeps to its arena (spec §3E): it wakes as the investigator steps into the ring, never
 * loses them while they stay within reach of it and never gives the fight up while they do, and it
 * keeps inside the ring itself. Round 12: once the investigator is inside an engaged ring the fog
 * closes behind them (a soulslike's fog gate), and they cannot leave until the boss falls or they do. Quick foes (and
 * the sorcerers among the bosses) may slip a blow as it winds up: a short step aside with a
 * moment's i-frames that never carries a boss out of its ring. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { distXZ, type XZ } from '../core/geom';
import type { MoveDef } from '../data/moves';
import { BOSS } from '../data/tuning';
import { resolveCapsule } from '../world/colliders';
import { onLevel } from '../world/storeys';
import { moveDef, startMove } from './actions';
import type { ArenaCircle, Brain, Game, Mover } from './components';

/** The sidestep of a foe with `evade` in its temperament. */
export const EVADE: MoveDef = { frames: 26, iframes: [2, 12], motion: { window: [0, 14], distance: 3.2, dir: 'input' } };

/** The ring a creature fights in: its own boss fight's (a summoned boss fights as a servant, with none). */
export const arenaOf = (g: Game, id: Entity): ArenaCircle | undefined => g.ecs.c.fight.get(id)?.arena;

/** Metres from `p` to the edge of the floor the fight is held on (negative within): the walls of its court or room where it has them, else its ring. */
export const floorGap = (a: ArenaCircle, p: XZ): number => (a.gap ? a.gap(p) : distXZ(a, p) - a.radius);

/** Metres from the fight's centre to the edge of its floor along the bearing (sx, sz), a unit vector (2026-12-14: its court's walls, where the fog holds; a place's outline reaches unequally each way). */
export function edgeAlong(a: ArenaCircle, sx: number, sz: number): number {
  const out = (r: number): boolean => floorGap(a, { x: a.x + sx * r, z: a.z + sz * r }) > 0;
  let [lo, hi] = [0, a.radius];
  while (!out(hi) && hi < a.radius * 8) [lo, hi] = [hi, hi * 1.5];
  for (let i = 0; i < 12; i++) {
    const mid = (lo + hi) / 2;
    if (out(mid)) hi = mid;
    else lo = mid;
  }
  return lo;
}

/** Whether `p` lies on the fight's floor, or no more than `margin` metres past its edge. */
export const within = (g: Pick<Game, 'world'>, a: ArenaCircle, p: XZ, margin: number = BOSS.margin): boolean => floorGap(a, p) <= margin && onLevel(g.world, a, p);

/** Whether `p` lies inside the ring itself, the line a sleeping horror wakes at. */
export const inRing = (g: Pick<Game, 'world'>, a: ArenaCircle, p: XZ): boolean => distXZ(a, p) <= a.radius && onLevel(g.world, a, p);

/** How far inside the edge of its floor a boss stands (negative: outside it). */
export const rimGap = (a: ArenaCircle, p: XZ): number => -floorGap(a, p);

/** The way out across the floor's edge at `p`: the gap's slope, or straight out from the centre where it has none. */
function outward(a: ArenaCircle, p: XZ): [number, number] {
  const e = 0.25;
  if (a.gap) {
    const [gx, gz] = [a.gap({ x: p.x + e, z: p.z }) - a.gap({ x: p.x - e, z: p.z }), a.gap({ x: p.x, z: p.z + e }) - a.gap({ x: p.x, z: p.z - e })];
    const n = Math.hypot(gx, gz);
    if (n > 1e-6) return [gx / n, gz / n];
  }
  const [dx, dz] = [p.x - a.x, p.z - a.z];
  const d = Math.hypot(dx, dz) || 1;
  return [dx / d, dz / d];
}

/** Takes away the part of a walk that would carry the body past the floor's edge (it slides along it) and draws a stray back in. */
export function holdInside(a: ArenaCircle, pos: XZ, m: Mover, speed: number): void {
  const gap = floorGap(a, pos);
  if (gap < -BOSS.rim) return;
  const [nx, nz] = outward(a, pos);
  const out = m.vx * nx + m.vz * nz;
  if (out > 0) [m.vx, m.vz] = [m.vx - out * nx, m.vz - out * nz];
  if (gap > -BOSS.rim * 0.5) [m.vx, m.vz] = [m.vx - nx * speed * 0.5, m.vz - nz * speed * 0.5];
}

/**
 * The fog at an engaged fight (round 12): it closes once the investigator is on its floor, and then holds them on it. 2026-12-14 (asked
 * for): the floor is the whole court or room to its walls, not the ring inside them, so no unseen wall stands short of the seen ones;
 * the walls' own colliders stop a body first, and only the gate's or a doorway's opening is held by the fog.
 */
export function holdInVeil(g: Game, f: { arena: ArenaCircle; veiled?: boolean }): void {
  const tr = g.ecs.c.transform.get(g.player.id)!;
  const body = g.ecs.c.body.get(g.player.id);
  const br = body?.radius ?? 0.4;
  const gap = floorGap(f.arena, tr.pos) + br;
  if (!f.veiled) f.veiled = gap <= 0;
  if (!f.veiled || gap <= 0) return;
  if (gap > BOSS.margin + br) return void (f.veiled = false); // carried far off (a leap across the world): the fog does not reach them, and the boss lets them go
  const at = { ...tr.pos };
  for (let i = 0; i < 4; i++) {
    const g2 = floorGap(f.arena, at) + br;
    if (g2 <= 0) break;
    const [nx, nz] = outward(f.arena, at);
    [at.x, at.z] = [at.x - nx * (g2 + 0.01), at.z - nz * (g2 + 0.01)];
  }
  at.y = g.world.ground(at.x, at.z, at.y);
  const set = { ...at };
  resolveCapsule(g.world, set, br, body?.height ?? 1.8);
  if (Math.hypot(set.x - at.x, set.z - at.z) > 0.1) return; // the edge lies in a wall: the fog does not set them down inside it, where the wall and the fog would hold them fast (round 34)
  [tr.pos.x, tr.pos.z] = [at.x, at.z];
}

/** Whether `id`'s blow is still winding up. */
function windingUp(def: MoveDef | undefined, frame: number): boolean {
  const strike = def?.hit?.window[0] ?? def?.shot?.frame;
  return strike !== undefined && frame < strike;
}

/**
 * Slips the investigator's blow if its temperament allows: a step to one side and back, whichever
 * keeps it inside its ring (and on open ground). True when it steps.
 */
export function evade(g: Game, id: Entity, br: Brain): boolean {
  const c = g.ecs.c;
  const chance = br.def.params.evade;
  if (!chance || (br.evadeIn ?? 0) > 0 || br.target !== g.player.id) return false;
  const pa = c.actor.get(g.player.id)!;
  if (!windingUp(moveDef(pa), pa.frame)) return false;
  const a = c.actor.get(id)!;
  const pos = c.transform.get(id)!.pos;
  const pp = c.transform.get(g.player.id)!.pos;
  const d = distXZ(pos, pp);
  if (d > BOSS.evadeRange + (c.body.get(id)?.radius ?? 0.5) || !a.moves.evade) return false;
  br.evadeIn = BOSS.evadeEvery;
  if (g.rng() >= chance) return false;
  const [ax, az] = [(pos.x - pp.x) / (d || 1), (pos.z - pp.z) / (d || 1)]; // away from the blow
  const arena = arenaOf(g, id);
  const side = g.rng() < 0.5 ? 1 : -1;
  const reach = EVADE.motion!.distance;
  for (const turn of [side * 0.9, -side * 0.9, side * 1.5, -side * 1.5]) {
    const [s, co] = [Math.sin(turn), Math.cos(turn)];
    const dir = { x: ax * co - az * s, z: ax * s + az * co };
    const end = { x: pos.x + dir.x * reach, z: pos.z + dir.z * reach };
    if (arena && rimGap(arena, end) < BOSS.rim) continue;
    startMove(a, 'evade');
    a.dir = dir;
    return true;
  }
  return false;
}
