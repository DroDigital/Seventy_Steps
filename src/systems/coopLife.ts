/**
 * The companion's life and where it stands (2026-11-30, local co-op; coop.ts is its hand). Struck down, it lies where it fell and bleeds
 * out over COOP.bleed seconds, and the host kneeling beside it (holding the interact button) raises it; bled out, it is gone for
 * COOP.back seconds (longer while a horror's fight is held) and comes back beside the host, whole. Resting at an Elder Sign or the
 * host's rising brings it back at once, whole and refilled. It rides aboard the host's rig, follows them through every gate, fog and
 * journey (set down beside them wherever they arrive), and is never left outside a horror's fight the host is in. Pure: no Three.js.
 */

import { distXZ } from '../core/geom';
import type { InputFrame } from '../core/input';
import { COOP, GUN, SIM } from '../data/tuning';
import type { ArenaCircle, Game } from './components';
import { floorGap } from './bossArena';
import { besideHost, companionDoses, faceToward, syncSeat } from './coop';
import { restore } from './death';
import { roundsCarry } from './keepsakes';
import { createBuffer } from './inputBuffer';
import { onLevel, planGap } from '../world/storeys';

const registered = new WeakSet<Game>();

/** The companion whole again, beside the host, its Reagent and cylinder filled (a rest, a rising). */
function refill(g: Game): void {
  const c = g.coop;
  if (!c) return;
  c.seat.reagentMax = companionDoses(c.host);
  c.seat.reagent = c.seat.reagentMax;
  c.seat.ammo = GUN.chamber;
  c.seat.rounds = Math.min(roundsCarry(g), Math.max(c.seat.rounds, COOP.rounds)); // (what it has found is kept)
  bringBack(g, 'returned');
}

/** Sets the companion down beside the host, whole, standing. */
function bringBack(g: Game, change: 'returned' | null): void {
  const c = g.coop!;
  const id = c.seat.id;
  restore(g, id, besideHost(g));
  faceToward(g, id, g.ecs.c.transform.get(c.host.id)!.pos);
  Object.assign(c, { downed: 0, away: 0, reviving: 0, aboard: false });
  Object.assign(c.seat, { buffer: createBuffer(), dodgeHeld: -1, sprinting: false, blockHeld: false, blockRaised: false, mended: 0, escape: 0 });
  c.lock.target = null;
  if (change) g.events.emit('Companion', { entity: id, change });
}

/** Listens for the host's rest and rising (nothing while no companion is called). Once per game: game.ts. */
export function registerCoop(g: Game): void {
  if (registered.has(g)) return;
  registered.add(g);
  g.events.on('Rested', () => refill(g));
  g.events.on('Respawned', ({ entity }) => void (g.coop && entity === g.coop.host.id && refill(g)));
}

/** Whether the host can kneel to raise the companion now: it is down, they stand beside it, and nothing else holds them. */
export function canRaise(g: Game): boolean {
  const c = g.coop;
  if (!c || c.downed <= 0) return false;
  const p = c.host;
  const a = g.ecs.c.actor.get(p.id);
  if (!a || a.move !== null || p.mount.active || p.falling || p.fogPass || p.gatePass || g.cutscene) return false;
  return planGap(g.world, g.ecs.c.transform.get(p.id)!.pos, g.ecs.c.transform.get(c.seat.id)!.pos) <= COOP.reviveReach;
}

/**
 * The host's interact button held beside a companion struck down: they kneel to it, and the button is spent on that (no sign, door or
 * person behind takes it). Returns the input the rest of the step reads.
 */
export function raiseStep(g: Game, input: InputFrame): InputFrame {
  const c = g.coop;
  if (!c) return input;
  if (!canRaise(g) || !input.held.interact) {
    if (c.reviving > 0 && c.host.kneeling) c.host.kneeling = null;
    c.reviving = 0;
    return input;
  }
  const at = g.ecs.c.transform.get(c.seat.id)!.pos;
  c.host.kneeling = { x: at.x, z: at.z }; // (they face it and kneel: playerControl.ts, render/actorViews.ts)
  const mover = g.ecs.c.mover.get(c.host.id);
  if (mover) [mover.vx, mover.vz] = [0, 0];
  if (++c.reviving >= Math.round(COOP.revive * SIM.hz)) raise(g);
  return { ...input, pressed: { ...input.pressed, interact: false }, held: { ...input.held, interact: false } };
}

function raise(g: Game): void {
  const c = g.coop!;
  const id = c.seat.id;
  const h = g.ecs.c.health.get(id)!;
  h.hp = Math.max(1, Math.round(h.max * COOP.raised));
  const a = g.ecs.c.actor.get(id)!;
  Object.assign(a, { move: null, frame: 0, hitstop: 0, last: null, idle: 0 });
  [c.downed, c.reviving] = [0, 0];
  c.host.kneeling = null;
  g.events.emit('Companion', { entity: id, change: 'raised' });
}

/** A horror's fight held about where the host stands. */
function heldFight(g: Game): ArenaCircle | null {
  const hp = g.ecs.c.transform.get(g.coop!.host.id)!.pos;
  for (const f of g.ecs.c.fight.values()) if (f.engaged && floorGap(f.arena, hp) <= 2 && onLevel(g.world, f.arena, hp)) return f.arena;
  return null;
}

/** One step of the companion's life and place, after the blows and before the dead are counted (game.ts). */
export function coopSystem(g: Game): void {
  const c = g.coop;
  if (!c) return;
  syncSeat(g);
  const id = c.seat.id;
  const { health, dead, transform } = g.ecs.c;
  const host = transform.get(c.host.id)!;
  if (c.away > 0) {
    if (--c.away <= 0) bringBack(g, 'returned');
    else Object.assign(transform.get(id)!, { pos: { ...host.pos }, prev: { ...host.pos } }); // (kept by the host while away, so the camera and the streaming never lose it)
    return;
  }
  const h = health.get(id)!;
  if (c.downed > 0) {
    if (--c.downed <= 0) {
      c.away = Math.round((heldFight(g) ? COOP.backInFight : COOP.back) * SIM.hz);
      c.reviving = 0;
      dead.set(id, true); // gone from the dream a while (not drawn, not reached)
      g.events.emit('Companion', { entity: id, change: 'bledOut' });
    }
    return;
  }
  if (h.hp <= 0) {
    c.downed = Math.round(COOP.bleed * SIM.hz);
    c.lock.target = null;
    c.seat.sprinting = false;
    g.events.emit('Companion', { entity: id, change: 'downed' });
    return;
  }
  if (c.host.mount.active) {
    if (!c.aboard) dead.set(id, true);
    c.aboard = true;
    Object.assign(transform.get(id)!, { pos: { ...host.pos }, prev: { ...host.pos } });
    return;
  }
  if (c.aboard) return bringBack(g, null); // down from the rig, beside it
  const me = transform.get(id)!.pos;
  const fight = heldFight(g);
  const shut = fight && (floorGap(fight, me) > 1 || !onLevel(g.world, fight, me)); // the host is in a horror's fight and the companion is not
  if (shut || distXZ(me, host.pos) > COOP.warp || Math.abs(me.y - host.pos.y) > 8) setBeside(g);
}

/** Set down beside the host where it stands (a warp): its move, health and lock kept. */
function setBeside(g: Game): void {
  const c = g.coop!;
  const tr = g.ecs.c.transform.get(c.seat.id)!;
  const at = besideHost(g);
  tr.pos = { x: at.x, y: g.world.ground(at.x, at.z, at.y), z: at.z };
  tr.prev = { ...tr.pos };
  faceToward(g, c.seat.id, g.ecs.c.transform.get(c.host.id)!.pos);
  g.ecs.c.shove.delete(c.seat.id);
}
