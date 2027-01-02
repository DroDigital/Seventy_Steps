/**
 * The dungeons' traps played (2026-11-27; data/dungeonTraps.ts says which, world/trapPlan.ts where, systems/trapHits.ts how a blow lands).
 * Every mechanism shows itself before it strikes (`TrapWarned`: a click, a rattle, a hiss, dust, a rumble, a ring) and then strikes
 * (`TrapSprung`); render/trapViews.ts moves the hardware and audio/trapAudio.ts sounds it. Only the dungeon the investigator is in is
 * played, and only its pieces within `NEAR` of them; nothing wakes while they are sheltered, in a cutscene or down. What its first room
 * is like is said once (`trap:<dungeon>:<n>` in `ow.told`). From the game's own random stream and frame count. Pure: no Three.js.
 */

import type { V3 } from '../core/geom';
import type { Carried } from '../data/afflictions';
import { GAS, TRAP_AFFLICTIONS, TRAP_MATTERS } from '../data/placeAfflictions';
import { SIM, TRAP } from '../data/tuning';
import { raycast, type Collider } from '../world/colliders';
import { trapPlan, type TrapLayout, type TrapPiece } from '../world/trapPlan';
import { worldLayout } from '../world/placements';
import { onBed } from '../world/plateBeds';
import { dungeonRoomAt } from '../world/terrain';
import { load } from './afflictions';
import { shove } from './combat';
import { isSheltered, type Game } from './components';
import { loseSanity } from './sanity';
import { spend } from './stamina';
import { bladeAt, bodiesIn, boulderAt, clearTrapColliders, crusherY, lerpV3, makeTrapCollider, nearSegment, pushBodiesOut, SPIKE_SOLID, syncTrapCollider, trapStrike, unitXZ } from './trapHits';

export { bladeAt, boulderAt, crusherY };

const NEAR = 34; // metres: a piece further than this from the investigator waits

export interface LiveTrap {
  p: TrapPiece;
  state: 'idle' | 'warn' | 'on' | 'rest';
  left: number; // frames left in its state
  t: number; // frames into its state (a volley's, a roll's, a slab's fall)
  mark: V3 | null; // a watcher's: where it will strike
  darts: { pos: V3; left: number }[]; // a volley in flight
  collider?: Collider; // physical hardware collider in g.world.colliders
}

export interface TrapRun {
  plan: TrapLayout;
  live: LiveTrap[];
}

const runs = new WeakMap<Game, TrapRun | null>();
const range = (g: Game, [lo, hi]: readonly [number, number]): number => Math.round(lo + (hi - lo) * g.rng());

/** The traps of the dungeon the investigator is in, or null. */
export function trapRun(g: Game): TrapRun | null {
  return runs.get(g) ?? null;
}

const onTile = (q: V3, c: V3, half: number, body: number): boolean => Math.abs(q.x - c.x) < half + body * 0.5 && Math.abs(q.z - c.z) < half + body * 0.5;
const steppedOn = (g: Game, at: V3, inside: (p: V3, radius: number) => boolean): boolean => bodiesIn(g, at, inside, 1).length > 0;
const onPlate = (p: TrapPiece) => (q: V3, body: number): boolean => onBed(p.bed!, q.x - p.at.x, q.z - p.at.z, body);

/** What its stroke carries: as the mechanism does, or by what this one throws. */
const carriedBy = ({ kind, look }: TrapPiece): Carried | undefined => TRAP_MATTERS[kind]?.[look] ?? TRAP_AFFLICTIONS[kind];

/** A companion who stands in the gas breathes it too (the mind it takes from is the host's, and his own to lose). */
function breathes(g: Game, at: V3, what: Carried): void {
  const seat = g.coop?.seat;
  const body = seat && g.ecs.c.transform.get(seat.id)?.pos;
  if (!body || (g.ecs.c.health.get(seat.id)?.hp ?? 0) <= 0) return;
  if (Math.hypot(body.x - at.x, body.z - at.z) < TRAP.gas.r && Math.abs(body.y - at.y) < 2) load(g, seat.id, seat.id, what, 1 / SIM.hz);
}

function build(g: Game, plan: TrapLayout): TrapRun {
  const live = plan.pieces.map((p): LiveTrap => {
    const rhythm = p.kind === 'flames' ? TRAP.flames.rest : p.kind === 'crusher' ? TRAP.crusher.rest : p.kind === 'gas' ? TRAP.gas.rest : p.kind === 'watcher' ? TRAP.watcher.every : TRAP.tide.every;
    const pressedBy = p.kind === 'spikes' || p.kind === 'darts' || p.kind === 'boulder'; // a plate waits for a foot; the rest keep their rhythm
    const l: LiveTrap = { p, state: pressedBy ? 'idle' : 'rest', left: pressedBy ? 0 : Math.round(range(g, rhythm) * (0.3 + p.phase)), t: 0, mark: null, darts: [], collider: makeTrapCollider(g, p) };
    syncTrapCollider(g, l);
    return l;
  });
  return { plan, live };
}

function warn(g: Game, l: LiveTrap, frames: number, at: V3 = l.p.at, to?: V3): void {
  l.state = 'warn';
  l.left = frames;
  l.t = 0;
  g.events.emit('TrapWarned', { kind: l.p.kind, at: { ...at }, look: l.p.look, frames, ...(to && { to: { ...to } }) });
}

const sprung = (g: Game, l: LiveTrap, at: V3, to?: V3): void => g.events.emit('TrapSprung', { kind: l.p.kind, at: { ...at }, look: l.p.look, ...(to && { to: { ...to } }) });

/** One piece's frame. */
function step(g: Game, l: LiveTrap, me: V3, inRoom: boolean): void {
  const p = l.p;
  l.t++;
  if (p.kind === 'blades') {
    const now = bladeAt(g, p);
    const before = Math.sin((((g.frame - 1) / SIM.hz) / TRAP.blades.period + p.phase) * Math.PI * 2);
    if (Math.sign(before) !== Math.sign(now.swing)) sprung(g, l, now.pos); // its pass through the bottom of its swing: a whoosh
    const hit = trapStrike(g, now.pos, (q, body) => Math.hypot(q.x - now.pos.x, q.z - now.pos.z) < TRAP.blades.width + body, TRAP.blades.damage, { carries: carriedBy(p) });
    syncTrapCollider(g, l);
    if (l.collider) pushBodiesOut(g, l.collider);
    for (const id of hit) shove(g, id, now.pos, 1.3);
    return;
  }
  for (const d of l.darts) {
    const u = unitXZ(p.from!, p.to!);
    const v = TRAP.darts.speed / SIM.hz;
    const prev = d.pos;
    const next = { x: prev.x + u.x * v, y: prev.y, z: prev.z + u.z * v };
    const wall = raycast(g.world, prev, next, (col) => col !== l.collider && !col.fall);
    const end = wall < 1 ? lerpV3(prev, next, wall) : next;
    d.pos = end;
    d.left--;
    if (trapStrike(g, end, (q, body) => nearSegment(q, prev, end, TRAP.darts.reach + body * 0.5), TRAP.darts.damage, { carries: carriedBy(p) }).length || wall < 1) d.left = 0;
  }
  l.darts = l.darts.filter((d) => d.left > 0);
  if (l.state === 'rest' || l.state === 'idle') {
    if (l.left > 0) l.left--;
    if (l.left > 0) return;
    l.state = 'idle';
    switch (p.kind) {
      case 'spikes': if (steppedOn(g, p.at, (q, body) => onTile(q, p.at, TRAP.spikes.half, body))) warn(g, l, TRAP.spikes.warn); return;
      case 'darts': if (steppedOn(g, p.at, onPlate(p))) warn(g, l, TRAP.darts.warn, p.from!, p.to!); return;
      case 'boulder': if (steppedOn(g, p.at, onPlate(p))) warn(g, l, TRAP.boulder.warn, p.from!, p.to!); return;
      case 'flames': return warn(g, l, TRAP.flames.warn, p.from!, p.to!);
      case 'crusher': return warn(g, l, TRAP.crusher.warn);
      case 'gas': return warn(g, l, TRAP.gas.warn);
      case 'tide': if (inRoom) warn(g, l, TRAP.tide.warn, p.rows![0]![0]!); else l.left = 30; return;
      case 'watcher':
        if (!inRoom) { l.left = 30; return; }
        l.mark = { ...me };
        g.events.emit('WardWarned', { at: { ...me }, radius: TRAP.watcher.burst, frames: TRAP.watcher.warn, look: p.look });
        return warn(g, l, TRAP.watcher.warn, me);
    }
    return;
  }
  if (l.state === 'warn') {
    if (--l.left > 0) return;
    l.state = 'on';
    l.t = 0;
    l.left = p.kind === 'spikes' ? TRAP.spikes.up : p.kind === 'flames' ? TRAP.flames.burn : p.kind === 'crusher' ? TRAP.crusher.fall + TRAP.crusher.down + TRAP.crusher.rise
      : p.kind === 'gas' ? TRAP.gas.puff : p.kind === 'darts' ? TRAP.darts.volley * TRAP.darts.gap : p.kind === 'boulder' ? Infinity : p.kind === 'tide' ? p.rows!.length * TRAP.tide.step + 1 : 1;
    if (p.kind === 'spikes' || p.kind === 'flames' || p.kind === 'gas') sprung(g, l, p.kind === 'flames' ? p.from! : p.at, p.to);
    if (p.kind === 'watcher' && l.mark) {
      const m = l.mark;
      trapStrike(g, m, (q, body) => Math.hypot(q.x - m.x, q.z - m.z) < TRAP.watcher.burst + body * 0.5, TRAP.watcher.damage, { carries: carriedBy(p) });
      g.events.emit('WardLanded', { at: m, radius: TRAP.watcher.burst, look: p.look, plain: true });
      sprung(g, l, m);
    }
  }
  if (l.state !== 'on') return;
  switch (p.kind) {
    case 'spikes': {
      const hit = trapStrike(g, p.at, (q, body) => onTile(q, p.at, TRAP.spikes.half, body) || (Math.abs(q.x - p.at.x) < SPIKE_SOLID + body + 0.06 && Math.abs(q.z - p.at.z) < SPIKE_SOLID + body + 0.06), TRAP.spikes.damage, { carries: carriedBy(p) });
      syncTrapCollider(g, l);
      if (l.collider) pushBodiesOut(g, l.collider);
      for (const id of hit) shove(g, id, p.at, 0.7);
      break;
    }
    case 'flames': {
      const stop = raycast(g.world, p.from!, p.to!, (col) => col !== l.collider && !col.fall);
      const end = stop < 1 ? lerpV3(p.from!, p.to!, stop) : p.to!;
      trapStrike(g, p.from!, (q, body) => nearSegment(q, p.from!, end, TRAP.flames.width / 2 + body * 0.5), TRAP.flames.damage, { carries: carriedBy(p) });
      break;
    }
    case 'crusher':
      if (l.t === TRAP.crusher.fall) {
        const hit = trapStrike(g, p.at, (q, body) => onTile(q, p.at, TRAP.crusher.half, body), TRAP.crusher.damage);
        sprung(g, l, p.at);
        syncTrapCollider(g, l);
        if (l.collider) pushBodiesOut(g, l.collider);
        for (const id of hit) shove(g, id, p.at, 1.4);
      } else {
        syncTrapCollider(g, l);
        if (l.t > TRAP.crusher.fall && l.t <= TRAP.crusher.fall + TRAP.crusher.down && l.collider) pushBodiesOut(g, l.collider);
      }
      break;
    case 'gas':
      if (Math.hypot(me.x - p.at.x, me.z - p.at.z) < TRAP.gas.r && Math.abs(me.y - p.at.y) < 2 && !isSheltered(g)) {
        if (p.of === 'sanity') loseSanity(g, TRAP.gas.sanity / SIM.hz);
        else {
          const s = g.ecs.c.stamina.get(g.player.id);
          if (s) spend(s, (TRAP.gas.stamina / SIM.hz) * 10);
        }
        load(g, g.player.id, g.player.id, GAS[p.of === 'sanity' ? 'sanity' : 'stamina'], 1 / SIM.hz);
      }
      breathes(g, p.at, GAS[p.of === 'sanity' ? 'sanity' : 'stamina']);
      trapStrike(g, p.at, (q, body) => Math.hypot(q.x - p.at.x, q.z - p.at.z) < TRAP.gas.r + body * 0.5, TRAP.gas.damage, { foesOnly: true, lingering: true, poise: 15, carries: GAS[p.of === 'sanity' ? 'sanity' : 'stamina'] });
      break;
    case 'darts':
      if ((l.t - 1) % TRAP.darts.gap === 0 && l.t <= TRAP.darts.volley * TRAP.darts.gap) {
        const run = Math.hypot(p.to!.x - p.from!.x, p.to!.z - p.from!.z);
        l.darts.push({ pos: { ...p.from! }, left: Math.round((run / TRAP.darts.speed) * SIM.hz) });
        sprung(g, l, p.from!, p.to);
      }
      break;
    case 'boulder': {
      const prev = boulderAt(l, Math.max(0, l.t - 1));
      const b = boulderAt(l);
      const u = unitXZ(p.from!, p.to!);
      const hit = trapStrike(g, b, (q, body) => nearSegment(q, prev, b, TRAP.boulder.radius + body + 0.08), TRAP.boulder.damage);
      syncTrapCollider(g, l);
      if (l.collider) pushBodiesOut(g, l.collider, { x: u.z, z: -u.x });
      for (const id of hit) shove(g, id, b, 2);
      if (Math.hypot(b.x - p.to!.x, b.z - p.to!.z) < 0.05) {
        sprung(g, l, b);
        g.events.emit('WardLanded', { at: { ...b, y: p.at.y }, radius: 1.6, look: p.look, plain: true });
        l.left = 0;
      }
      break;
    }
    case 'tide': {
      const k = (l.t - 1) / TRAP.tide.step;
      const row = Number.isInteger(k) ? p.rows![k] : undefined;
      for (const at of row ?? []) {
        trapStrike(g, at, (q, body) => Math.hypot(q.x - at.x, q.z - at.z) < TRAP.tide.burst + body * 0.5, TRAP.tide.damage, { carries: carriedBy(p) });
        g.events.emit('WardLanded', { at, radius: TRAP.tide.burst, look: p.look, hush: at !== row![0], plain: true }); // (the row is heard once; what is seen of it is render/traps/tides.ts)
      }
      break;
    }
  }
  if (--l.left > 0) return;
  l.state = 'rest';
  l.t = 0;
  l.left = p.kind === 'spikes' ? TRAP.spikes.rest : p.kind === 'darts' ? TRAP.darts.rest : p.kind === 'boulder' ? TRAP.boulder.rest
    : range(g, p.kind === 'flames' ? TRAP.flames.rest : p.kind === 'crusher' ? TRAP.crusher.rest : p.kind === 'gas' ? TRAP.gas.rest : p.kind === 'watcher' ? TRAP.watcher.every : TRAP.tide.every);
  syncTrapCollider(g, l);
}

export function dungeonTrapSystem(g: Game): void {
  const ow = g.overworld;
  const me = g.ecs.c.transform.get(g.player.id)?.pos;
  if (!ow || !me || g.cutscene || (g.ecs.c.health.get(g.player.id)?.hp ?? 0) <= 0) return;
  const here = dungeonRoomAt(me.x, me.z, me.y);
  let run = runs.get(g) ?? null;
  if (here && run?.plan.dungeon !== here.layout.def.id) {
    if (run) clearTrapColliders(g, run.live);
    const d = worldLayout().dungeons.find((x) => x.layout === here.layout);
    const plan = d ? trapPlan(d) : null;
    runs.set(g, (run = plan ? build(g, plan) : null));
  } else if (!here && run && !run.live.some((l) => Math.hypot(l.p.at.x - me.x, l.p.at.z - me.z) < NEAR)) {
    clearTrapColliders(g, run.live);
    runs.set(g, (run = null));
  }
  if (!run) return;
  const room = here?.room.index ?? -1;
  for (const r of run.plan.rooms) {
    const key = `trap:${run.plan.dungeon}:${r.trap}`;
    if (r.room === room && !ow.told.has(key)) {
      ow.told.add(key);
      g.events.emit('WayOmen', { words: run.plan.defs[r.trap]!.words, shake: 0, pitch: 1 });
    }
  }
  if (isSheltered(g)) {
    for (const l of run.live) if (l.p.kind === 'blades') syncTrapCollider(g, l);
    return; // (the peace of an arrival, a talk: the mechanisms wait)
  }
  for (const l of run.live) if (Math.hypot(l.p.at.x - me.x, l.p.at.z - me.z) < NEAR || l.darts.length || l.state === 'on') step(g, l, me, l.p.room === room);
}
