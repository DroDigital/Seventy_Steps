/** The ground a mount takes up: it cannot enter buildings, dungeon doors, boss grounds or water; and how it comes off what it touches. */
import type { V3 } from '../core/geom';
import { MOUNT_SENSE, MOUNT_SHAPES, MOUNT_TRAVERSAL, type MountShape } from '../data/mounts';
import { WORLD } from '../data/tuning';
import { resolveCapsule } from '../world/colliders';
import { worldLayout } from '../world/placements';
import { inDungeon, standable } from '../world/terrain';
import { engagedFights } from './bossFight';
import { isAbsent, type Game } from './components';
import { isSolid, partsPush } from './solid';

/** A dungeon room, or a boss arena out to the chariot's own margin. */
export function mountPlaceForbidden(x: number, z: number): boolean {
  if (inDungeon(x, z)) return true;
  const margin = MOUNT_TRAVERSAL.radius;
  return worldLayout().arenas.some((a) => Math.hypot(x - a.x, z - a.z) < a.radius + margin);
}

/** The shape of the mount ridden, or of the one that would be called. */
export const shapeOf = (g: Game): MountShape => MOUNT_SHAPES[g.player.mount.active ?? g.player.mount.selected];

/** The rider or any circle of the mount lies in a dungeon or a boss arena. */
export function mountFootprintForbidden(at: V3, yaw: number, shape: MountShape = MOUNT_SHAPES.grey): boolean {
  if (mountPlaceForbidden(at.x, at.z)) return true;
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  for (const [ahead, radius] of shape) {
    const x = at.x + s * ahead;
    const z = at.z + c * ahead;
    if (mountPlaceForbidden(x, z)) return true;
    for (const side of [-1, 1]) if (mountPlaceForbidden(x + c * radius * side, z - s * radius * side)) return true;
  }
  return false;
}

export function mountGroundAllowed(g: Game, at: V3): boolean {
  if (!g.overworld || !standable(at.x, at.z) || mountPlaceForbidden(at.x, at.z) || at.y <= WORLD.seaLevel + 0.4 || g.reality.flood > 0.05 || engagedFights(g).length) return false;
  return true;
}

/** Past the coast's edge the ground is the fall, not a wall (where the world has no containing wall: in play it does, and a ride stops a rider's length short of the drop, as it does at a wall). Water and slopes still refuse. */
function overVoid(at: V3): boolean {
  return !standable(at.x, at.z);
}

/** Where a circle of the mount is pushed to by what is solid about it: walls and things, and the bodies of others. Null where nothing touches it. */
function pressed(g: Game, sample: V3, radius: number): { x: number; z: number } | null {
  const out = { ...sample };
  resolveCapsule(g.world, out, radius, MOUNT_TRAVERSAL.height, false, true);
  const rider = g.coop && g.coop.downed <= 0 ? g.coop.seat.id : -1; // a companion on their feet climbs aboard: they do not stand in its way
  for (const [id, body] of g.ecs.c.body) {
    if (id === g.player.id || id === rider || isAbsent(g, id)) continue;
    const pos = g.ecs.c.transform.get(id)?.pos;
    if (!pos) continue;
    if (body.solid && isSolid(g, id)) { // (2026-12-31) a horror holds the ridden off as it does the investigator: by its parts
      const push = partsPush(g, id, out.x, sample.y, out.z, radius, MOUNT_TRAVERSAL.height);
      if (push) [out.x, out.z] = [out.x + push.x, out.z + push.z];
      continue;
    }
    const [dx, dz, least] = [out.x - pos.x, out.z - pos.z, radius + body.radius];
    const d = Math.hypot(dx, dz);
    if (d >= least) continue;
    out.x = pos.x + (d > 1e-6 ? dx / d : 1) * least;
    out.z = pos.z + (d > 1e-6 ? dz / d : 0) * least;
  }
  const [x, z] = [out.x - sample.x, out.z - sample.z];
  return Math.hypot(x, z) > 0.001 ? { x, z } : null;
}

/** Whether the ground under one circle can be ridden: dry, no one's boss ground, and not a cliff along or across. */
function groundRidden(g: Game, sample: V3, atY: number, ahead: number, yaw: number, radius: number, edge: boolean): boolean {
  if (edge && overVoid(sample)) return true;
  const steep = MOUNT_SENSE.steep;
  if (!mountGroundAllowed(g, sample) || Math.abs(sample.y - atY) > Math.abs(ahead) * steep + MOUNT_TRAVERSAL.maxStep) return false;
  for (const side of [-1, 1]) { // a broad axle cannot perch on a steep edge that happens to miss its centreline
    const x = sample.x + Math.cos(yaw) * radius * side;
    const z = sample.z - Math.sin(yaw) * radius * side;
    const at = { x, y: g.world.ground(x, z), z };
    if (edge && overVoid(at)) continue;
    if (!mountGroundAllowed(g, at) || Math.abs(at.y - sample.y) > steep * radius + 0.1) return false;
  }
  return true;
}

/**
 * Every circle must remain where requested; summoning and turning never push the rider through a wall.
 * `edge` is a ride already under way: the nose may overhang the void, and the step off it is the fall.
 */
export function footprintClear(g: Game, at: V3, yaw: number, edge = false): boolean {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  for (const [ahead, radius] of shapeOf(g)) {
    const sample = { x: at.x + s * ahead, y: 0, z: at.z + c * ahead };
    sample.y = g.world.ground(sample.x, sample.z);
    if (!groundRidden(g, sample, at.y, ahead, yaw, radius, edge)) return false;
    if (!(edge && overVoid(sample)) && pressed(g, sample, radius)) return false;
  }
  return true;
}

/** How steep the ground under a mount is along its way, up positive. */
export function gradeAt(g: Game, at: V3, yaw: number): number {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  return (g.world.ground(at.x + s * 1.5, at.z + c * 1.5) - g.world.ground(at.x - s * 1.5, at.z - c * 1.5)) / 3;
}

const GYRE = 2.2; // m²: how unwilling a rig is to come round against being pushed aside whole

/**
 * A mount that touches something at `at` comes off it, as a rig does with a shoulder: the end that touches is turned aside, by no more than `most`
 * radians, and what is left is pushed whole. Null if it cannot stand clear so: it is held.
 */
export function shoulder(g: Game, at: V3, yaw: number, most: number): { at: V3; yaw: number } | null {
  const pos = { ...at };
  let [turned, facing] = [0, yaw];
  for (let i = 0; i < 6; i++) {
    let deepest: { x: number; z: number } | null = null;
    let [depth, lever] = [0, 0];
    const [s, c] = [Math.sin(facing), Math.cos(facing)];
    for (const [ahead, radius] of shapeOf(g)) {
      const sample = { x: pos.x + s * ahead, y: 0, z: pos.z + c * ahead };
      sample.y = g.world.ground(sample.x, sample.z);
      const push = overVoid(sample) ? null : pressed(g, sample, radius);
      const d = push ? Math.hypot(push.x, push.z) : 0;
      if (push && d > depth) [deepest, depth, lever] = [push, d, ahead];
    }
    if (!deepest) {
      pos.y = g.world.ground(pos.x, pos.z);
      return footprintClear(g, pos, facing, true) ? { at: pos, yaw: facing } : null;
    }
    const aside = deepest.x * c - deepest.z * s; // to its left
    const room = most - Math.abs(turned);
    const swing = Math.max(-room, Math.min(room, (aside * lever) / (lever * lever + GYRE) * 1.6));
    turned += swing;
    facing += swing;
    const [s2, c2] = [Math.sin(facing), Math.cos(facing)];
    pos.x += deepest.x * 1.02 - (s2 - s) * lever; // what the swing did not give it
    pos.z += deepest.z * 1.02 - (c2 - c) * lever;
  }
  return null;
}
