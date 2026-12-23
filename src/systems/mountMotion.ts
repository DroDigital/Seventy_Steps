/** Swept, substepped locomotion for every mount appearance. The investigator keeps their ordinary hurtbox. */
import { wrapAngle, type V3 } from '../core/geom';
import { MOUNT_SENSE, MOUNT_TRAVERSAL, MOUNT_TURNING } from '../data/mounts';
import { WORLD } from '../data/tuning';
import { inDungeon } from '../world/terrain';
import { regionAt } from '../world/worldMap';
import { cyclesFor } from './mountGait';
import { joltSystem } from './mountJolts';
import { stepReins } from './mountReins';
import { steerArcade, steerHorse } from './mountSteer';
import type { Game } from './components';
import { footprintClear, gradeAt, mountFootprintForbidden, mountPlaceForbidden, shapeOf, shoulder } from './mountGround';
import { wayRound } from './mountSense';
import { portalSpeedFloor, portalVeil } from './mountPortal';

/** The coast, the sea or the abyss, where nothing stops the mount first: one step is taken, then the fall kills. (In play the world's containing wall stops the ride a rider's length short of the land's edge: it is on foot that the edge is walked off.) */
function environmentalDrop(g: Game, at: V3): boolean {
  if (!g.overworld || inDungeon(at.x, at.z)) return false;
  return !regionAt(at.x, at.z) || at.y <= WORLD.seaLevel + 0.4;
}

/** `idle` is on foot. `rode` kept the saddle. `drop` reached a dungeon or a boss arena. */
export type MountMove = 'idle' | 'rode' | 'drop';

const JAM_FRAMES = 6; // frames wanting to turn and unable to, before the rig is backed off what it is against
const SCRAPE = 0.04; // radians a rig may be swung aside by what it touches in a frame, however many steps it takes (at a gallop two): about twice the pace a horse comes round at a gallop, so a scrape past a wall is not a steer, and no snap either
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/**
 * A turn of `dyaw` radians about the rig's seat, as much of it as the world allows: all of it, half, a quarter, none. The footprint is
 * the whole length of the rig, which swings out as it comes round; where it cannot, it does not.
 */
function turnBy(g: Game, tr: { pos: V3; yaw: number }, dyaw: number): number {
  for (const share of [1, 0.5, 0.25]) {
    if (footprintClear(g, tr.pos, tr.yaw + dyaw * share, true)) {
      tr.yaw = wrapAngle(tr.yaw + dyaw * share);
      return dyaw * share;
    }
  }
  return 0;
}

/**
 * A rig that wants to come round and can neither turn nor go on is against something that its swing would hit: it is
 * backed off, a handful of centimetres at a time, in whatever direction is clear (behind first), turning as it goes.
 */
function backOff(g: Game, tr: { pos: V3; yaw: number }, want: number): boolean {
  const behind = tr.yaw + Math.PI;
  for (const dist of [0.2, 0.45]) {
    for (const k of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6]) {
      const a = behind + (k * Math.PI) / 6;
      const at = { x: tr.pos.x + Math.sin(a) * dist, y: 0, z: tr.pos.z + Math.cos(a) * dist };
      at.y = g.world.ground(at.x, at.z);
      for (const share of [1, 0.5, 0]) {
        if (!footprintClear(g, at, tr.yaw + want * share, true)) continue;
        Object.assign(tr.pos, at);
        tr.yaw = wrapAngle(tr.yaw + want * share);
        return true;
      }
    }
  }
  return false;
}

export function moveMounted(g: Game, dt: number): MountMove {
  const p = g.player;
  const mount = p.mount;
  if (!mount.active) return 'idle';
  if (p.gatePass && portalVeil(g)) return 'rode'; // the veil's walk owns the body; the pace stays what it was at the gate
  const tr = g.ecs.c.transform.get(p.id)!;
  if (mountPlaceForbidden(tr.pos.x, tr.pos.z)) return 'drop';
  const m = g.ecs.c.mover.get(p.id)!;
  const t = MOUNT_TRAVERSAL;
  const k = MOUNT_TURNING[mount.active];
  const target = Math.hypot(m.vx, m.vz);
  const grade = Math.abs(gradeAt(g, tr.pos, tr.yaw));
  const pace = target * (1 - 0.55 * clamp((grade - MOUNT_SENSE.laboured) / (MOUNT_SENSE.steep - MOUNT_SENSE.laboured), 0, 1)); // steep ground is taken slower, up or down
  const face = m.face === null ? null : wayRound(g, tr.pos, tr.yaw, m.face, mount.speed); // round what is narrow, of itself
  const steered = k.arcade ? steerArcade(k, mount.speed, tr.yaw, face, pace, dt, p.sprinting) : steerHorse(k, mount.yawRate, mount.speed, tr.yaw, face, pace, dt);
  const floor = portalSpeedFloor(g); // a gate just left, the stick still taken: the pace does not fall below what it was
  mount.speed = floor === null ? steered.speed : Math.max(steered.speed, floor);
  // The rig comes round about its seat, as much as the world lets it; the horse and the carriage never strafe.
  const asked = steered.yawRate * dt;
  const turned = asked === 0 ? 0 : turnBy(g, tr, asked);
  mount.yawRate = turned / dt;
  const wanting = face !== null && Math.abs(wrapAngle(face - tr.yaw)) > 0.12 && Math.abs(asked) > 1e-4 && Math.abs(turned) < Math.abs(asked) * 0.5;
  const distance = mount.speed * dt;
  const n = Math.max(1, Math.ceil(distance / t.substep));
  const step = distance / n;
  let blocked = false;
  let scrape = SCRAPE;
  for (let i = 0; i < n; i++) {
    const [sx, sz] = [Math.sin(tr.yaw) * step, Math.cos(tr.yaw) * step];
    const next = { x: tr.pos.x + sx, y: tr.pos.y, z: tr.pos.z + sz };
    next.y = g.world.ground(next.x, next.z);
    if (environmentalDrop(g, next)) {
      Object.assign(tr.pos, next);
      mount.speed = 0;
      p.sprinting = false;
      break;
    }
    if (footprintClear(g, next, tr.yaw, true)) {
      Object.assign(tr.pos, next);
      mount.phase += cyclesFor(step, mount.speed);
      continue;
    }
    // Something in the way: it comes off it with a shoulder and goes on by, slower for the rub; ridden square at what is broad, it stops.
    const off = shoulder(g, next, tr.yaw, Math.max(0, scrape));
    const [dx, dz] = off ? [off.at.x - tr.pos.x, off.at.z - tr.pos.z] : [0, 0];
    const won = (dx * Math.sin(tr.yaw) + dz * Math.cos(tr.yaw)) / step; // the share of the step it still made
    if (off && won > 0.12 && Math.hypot(dx, dz) < step * 1.6) {
      scrape -= Math.abs(wrapAngle(off.yaw - tr.yaw));
      Object.assign(tr.pos, off.at);
      tr.yaw = wrapAngle(off.yaw);
      mount.phase += cyclesFor(step * won, mount.speed);
      mount.speed = Math.max(Math.min(mount.speed, k.creep), mount.speed - (1 - Math.min(1, won)) * MOUNT_SENSE.drag * (dt / n));
      continue;
    }
    blocked = true;
    mount.speed = 0;
    p.sprinting = false;
    if (mountFootprintForbidden(next, tr.yaw, shapeOf(g))) return 'drop';
    break;
  }
  joltSystem(g, tr.pos, tr.yaw);
  // Wanting to come round, unable to, and unable to go on: against something its swing would hit. It is backed off it.
  mount.jam = wanting && (blocked || mount.speed < 0.3) ? mount.jam + 1 : 0;
  if (mount.jam >= JAM_FRAMES && mount.jam % 2 === 0 && face !== null) {
    const error = wrapAngle(face - tr.yaw);
    if (backOff(g, tr, clamp(error, -0.03, 0.03))) mount.speed = Math.max(mount.speed, k.creep * 0.5);
  }
  if (!k.arcade) stepReins(mount.reins, dt, mount.speed, mount.yawRate, p.sprinting, blocked ? 0 : target); // the motor car has a wheel, not reins; a rig held against something is hauled up on, whatever the stick asks
  return 'rode';
}
