/**
 * A dungeon trap's blow (2026-11-27; systems/dungeonTraps.ts): everything with a body inside the shape a mechanism strikes is struck, the
 * investigator and foes alike (a foe led over a plate takes the darts), unblockable but not undodgeable (a roll's i-frames are, as for the
 * ways' blasts, systems/blasts.ts). Fair by rule: a body struck by any trap is not struck by one again for `TRAP.grace` frames, so two
 * mechanisms never take one body twice in a breath, and nothing reaches an investigator who is sheltered (at peace on arriving, in a talk).
 * Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import type { V3 } from '../core/geom';
import type { Carried } from '../data/afflictions';
import { SIM, TRAP } from '../data/tuning';
import { pushOutOfRect, resolveCapsule, toBoxFrame, type BoxCollider, type Collider, type CylinderCollider, type OrientedBoxCollider } from '../world/colliders';
import type { TrapPiece } from '../world/trapPlan';
import { strike } from './combat';
import { isAbsent, isConcealed, isSheltered, type Game } from './components';
import { awaitsIntroduction } from './npcIntroduction';
import { isPilot } from './seats';

export const SPIKE_SOLID = TRAP.spikes.half * 0.8; // where the 4×4 iron spikes stand inside the grate
const BLADE_HALF_THICK = 0.14;
const BLADE_HALF_WIDE = 0.45;

const struck = new WeakMap<Game, Map<Entity, number>>();

export interface TrapStrikeOptions {
  foesOnly?: boolean;
  lingering?: boolean;
  poise?: number;
  carries?: Carried; // what it leaves in who it strikes (data/placeAfflictions.ts)
}

export interface TrapState {
  p: TrapPiece;
  state: 'idle' | 'warn' | 'on' | 'rest';
  t: number;
  collider?: Collider;
}

export const lerpV3 = (a: V3, b: V3, t: number): V3 => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t });

export const unitXZ = (a: V3, b: V3): { x: number; z: number; len: number } => {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const len = Math.hypot(dx, dz) || 1;
  return { x: dx / len, z: dz / len, len };
};

/** Where a blade's edge is now, along its swing (from `from` to `to`), and how far through its swing (−1..1). */
export function bladeAt(g: Game, p: TrapPiece): { pos: V3; swing: number } {
  const swing = Math.sin(((g.frame / SIM.hz) / TRAP.blades.period + p.phase) * Math.PI * 2);
  return { pos: lerpV3(p.from!, p.to!, (swing + 1) / 2), swing };
}

/** Where a boulder is on its roll at frame `t` (a share of its run). */
export const boulderAt = (l: Pick<TrapState, 'p' | 't'>, t = l.t): V3 => {
  const run = Math.hypot(l.p.to!.x - l.p.from!.x, l.p.to!.z - l.p.from!.z);
  return lerpV3(l.p.from!, l.p.to!, Math.min(1, (t * TRAP.boulder.speed) / SIM.hz / Math.max(run, 0.1)));
};

/** How high a crusher slab's underside sits above the floor (shared with render/trapViews.ts). */
export function crusherY(l: Pick<TrapState, 'p' | 'state' | 't'>): number {
  const hang = l.p.top - l.p.at.y - 0.65;
  const T = TRAP.crusher;
  const low = 0.3;
  if (l.state !== 'on') return hang;
  if (l.t <= T.fall) return hang - (hang - low) * (l.t / T.fall);
  if (l.t <= T.fall + T.down) return low;
  return low + (hang - low) * Math.min(1, (l.t - T.fall - T.down) / T.rise);
}

/** The living, physical bodies whose feet stand where `inside` says (given each body's radius), within `vertical` m of `at`'s height. */
export function bodiesIn(g: Game, at: V3, inside: (p: V3, radius: number) => boolean, vertical = 2.5): Entity[] {
  const c = g.ecs.c;
  const out: Entity[] = [];
  for (const [id] of c.combatant) {
    const pos = c.transform.get(id)?.pos;
    const h = c.health.get(id);
    if (!pos || !h || h.hp <= 0 || !c.actor.has(id) || c.dead.has(id) || c.phantom.has(id) || isAbsent(g, id) || isConcealed(g, id) || awaitsIntroduction(g, id)) continue;
    if (Math.abs(pos.y - at.y) > vertical) continue;
    if (inside(pos, c.body.get(id)?.radius ?? 0.4)) out.push(id);
  }
  return out;
}

/** Strikes every body `inside` the trap's reach at `at` for `damage`; returns those it landed on (not one that rolled through it). */
export function trapStrike(g: Game, at: V3, inside: (p: V3, radius: number) => boolean, damage: number, opts?: TrapStrikeOptions): Entity[] {
  let last = struck.get(g);
  if (!last) struck.set(g, (last = new Map()));
  const c = g.ecs.c;
  const hit = bodiesIn(g, at, inside).filter(
    (id) => g.frame - (last!.get(id) ?? -1e9) >= TRAP.grace && !(isPilot(g, id) && isSheltered(g)) && (!opts?.foesOnly || c.combatant.get(id)?.faction === 'enemy'),
  );
  if (!hit.length) return hit;
  const source = g.ecs.spawn(); // a body of no kind the blow comes from: gone with it
  c.transform.set(source, { pos: { ...at }, prev: { ...at }, yaw: 0, prevYaw: 0 });
  const landed: Entity[] = [];
  for (const id of hit) {
    const foe = c.combatant.get(id)?.faction === 'enemy';
    const dmg = foe ? Math.min(160, damage * 1.5 + 0.05 * (c.health.get(id)?.max ?? 0)) : damage; // (a foe takes the trap as a body would, a little more: luring them in is worth it)
    const blow = {
      damage: dmg, poise: opts?.poise ?? 40, guard: 0, hitstop: opts?.lingering ? 0 : 5,
      parryable: false, interrupts: false, unblockable: true, enemyScale: 1,
      ...(opts?.lingering && { lingering: true }),
      ...(opts?.carries && { carries: opts.carries }),
      ...(foe && { credit: g.player.id }),
    };
    if (strike(g, source, id, blow, at) === 'dodged') continue; // (a roll's i-frames: no grace earned, and a dart flies on through)
    last.set(id, g.frame);
    landed.push(id);
  }
  g.ecs.despawn(source);
  return landed;
}

/** Whether `p` lies within `r` of the segment a..b in the ground plane. */
export function nearSegment(p: V3, a: V3, b: V3, r: number): boolean {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const len2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / len2));
  return Math.hypot(p.x - (a.x + dx * t), p.z - (a.z + dz * t)) <= r;
}

/** Registers a physical collider in `g.world.colliders` for a trap piece's solid hardware. */
export function makeTrapCollider(g: Game, p: TrapPiece): Collider | undefined {
  let col: Collider | undefined;
  let off = false;
  switch (p.kind) {
    case 'crusher': {
      const hang = p.top - p.at.y - 0.65;
      col = { kind: 'box', min: { x: p.at.x - TRAP.crusher.half, y: p.at.y + hang - 0.3, z: p.at.z - TRAP.crusher.half }, max: { x: p.at.x + TRAP.crusher.half, y: p.at.y + hang + 0.55, z: p.at.z + TRAP.crusher.half } };
      break;
    }
    case 'boulder':
      col = { kind: 'cylinder', x: p.from!.x, z: p.from!.z, radius: TRAP.boulder.radius, y0: p.at.y, y1: p.at.y + TRAP.boulder.radius * 2 };
      off = true;
      break;
    case 'spikes':
      col = { kind: 'box', min: { x: p.at.x - SPIKE_SOLID, y: p.at.y, z: p.at.z - SPIKE_SOLID }, max: { x: p.at.x + SPIKE_SOLID, y: p.at.y + 0.72, z: p.at.z + SPIKE_SOLID }, lightPass: true };
      off = true;
      break;
    case 'blades': {
      const d = unitXZ(p.from!, p.to!);
      col = { kind: 'obox', x: p.at.x, z: p.at.z, hx: BLADE_HALF_THICK, hz: BLADE_HALF_WIDE, yaw: Math.atan2(d.x, d.z), y0: p.at.y + 0.35, y1: p.at.y + 1.25, lightPass: true };
      break;
    }
    case 'darts':
    case 'flames': {
      const d = unitXZ(p.from!, p.to!);
      const back = p.kind === 'darts' ? 0.32 : 0.3;
      col = { kind: 'cylinder', x: p.from!.x - d.x * back, z: p.from!.z - d.z * back, radius: 0.24, y0: p.from!.y - 0.35, y1: p.from!.y + 0.35, lightPass: true };
      break;
    }
  }
  if (!col) return undefined;
  g.world.colliders.push(col);
  if (off) g.world.off.add(col);
  return col;
}

/** Keeps a trap's collider aligned with its current state and position. */
export function syncTrapCollider(g: Game, l: TrapState): void {
  const col = l.collider;
  if (!col) return;
  const p = l.p;
  if (p.kind === 'spikes') {
    if (l.state === 'on') g.world.off.delete(col);
    else g.world.off.add(col);
  } else if (p.kind === 'boulder') {
    if (l.state === 'on') {
      const b = boulderAt(l);
      (col as CylinderCollider).x = b.x;
      (col as CylinderCollider).z = b.z;
      g.world.off.delete(col);
    } else g.world.off.add(col);
  } else if (p.kind === 'crusher') {
    const hang = p.top - p.at.y - 0.65;
    const y = l.state === 'on' && l.t < TRAP.crusher.fall ? hang : crusherY(l); // stay overhead until impact so standing victims are crushed, not slid clear
    (col as BoxCollider).min.y = p.at.y + y - 0.3;
    (col as BoxCollider).max.y = p.at.y + y + 0.55;
  } else if (p.kind === 'blades') {
    const now = bladeAt(g, p);
    const len = Math.max(1.6, p.top - p.at.y - 1.1);
    const reach = Math.hypot(p.to!.x - p.from!.x, p.to!.z - p.from!.z) / 2;
    const s = Math.max(-0.95, Math.min(0.95, (now.swing * reach) / len));
    const ob = col as OrientedBoxCollider;
    ob.x = now.pos.x;
    ob.z = now.pos.z;
    ob.y0 = p.at.y + 0.35 + len * (1 - Math.sqrt(1 - s * s));
    ob.y1 = ob.y0 + 0.9;
  }
}

/** Removes all colliders belonging to a dungeon's live traps from the world. */
export function clearTrapColliders(g: Game, live: readonly TrapState[]): void {
  const own = new Set<Collider>();
  for (const l of live) if (l.collider) own.add(l.collider);
  if (!own.size) return;
  for (const c of own) g.world.off.delete(c);
  g.world.colliders = g.world.colliders.filter((c) => !own.has(c));
}

/** Pushes every living, movable body currently overlapping a moving or newly active trap collider `col` out of it (and clear of walls). */
export function pushBodiesOut(g: Game, col: Collider, lateral?: { x: number; z: number }): void {
  if (g.world.off.has(col)) return;
  const { transform, body, actor, health, dead, phantom } = g.ecs.c;
  for (const [id, b] of body) {
    if (b.fixed || dead.has(id) || phantom.has(id) || isAbsent(g, id) || isConcealed(g, id) || awaitsIntroduction(g, id)) continue;
    if (health.has(id) && health.get(id)!.hp <= 0) continue;
    if ((isPilot(g, id) && g.cutscene) || (id === g.player.id && (g.player.falling || g.player.fogPass || g.player.gatePass))) continue;
    if (actor.get(id)?.frozen) continue;
    const tr = transform.get(id);
    if (!tr) continue;
    const pos = tr.pos;
    const [wasX, wasZ] = [pos.x, pos.z];
    if (col.kind === 'box') {
      if (pos.y + b.height <= col.min.y || pos.y >= col.max.y) continue;
      pushOutOfRect(pos, b.radius, col.min.x, col.min.z, col.max.x, col.max.z);
    } else if (col.kind === 'obox') {
      if (pos.y + b.height <= col.y0 || pos.y >= col.y1) continue;
      const l = toBoxFrame(col, pos.x, pos.z);
      const q = { x: l.x, y: 0, z: l.z };
      pushOutOfRect(q, b.radius, -col.hx, -col.hz, col.hx, col.hz);
      if (q.x === l.x && q.z === l.z) continue;
      const [s, k] = [Math.sin(col.yaw), Math.cos(col.yaw)];
      pos.x = col.x + q.x * k + q.z * s;
      pos.z = col.z - q.x * s + q.z * k;
    } else {
      if (pos.y + b.height <= col.y0 || pos.y >= col.y1) continue;
      const dx = pos.x - col.x;
      const dz = pos.z - col.z;
      const d = Math.hypot(dx, dz);
      const min = b.radius + col.radius;
      if (d >= min) continue;
      let [nx, nz] = [1, 0];
      if (d > 1e-6) {
        [nx, nz] = [dx / d, dz / d];
        if (lateral) {
          const side = nx * lateral.x + nz * lateral.z;
          if (Math.abs(side) < 0.25) {
            const sign = side < 0 ? -1 : 1;
            const [bx, bz] = [nx + sign * lateral.x * 0.6, nz + sign * lateral.z * 0.6];
            const bl = Math.hypot(bx, bz) || 1;
            [nx, nz] = [bx / bl, bz / bl];
          }
        }
      } else if (lateral) {
        const openEdge = id === g.player.id && !!g.overworld;
        const reach = (sign: number): number => {
          const probe = { x: col.x + lateral.x * sign * min, y: pos.y, z: col.z + lateral.z * sign * min };
          resolveCapsule(g.world, probe, b.radius, b.height, openEdge);
          return Math.hypot(probe.x - col.x, probe.z - col.z);
        };
        const sign = reach(1) >= reach(-1) ? 1 : -1;
        [nx, nz] = [lateral.x * sign, lateral.z * sign];
      }
      pos.x = col.x + nx * min;
      pos.z = col.z + nz * min;
    }
    if (pos.x !== wasX || pos.z !== wasZ) resolveCapsule(g.world, pos, b.radius, b.height, id === g.player.id && !!g.overworld);
  }
}
