/**
 * The Alert in Cthulhu's last phase ("The Call of Cthulhu", III): she steams in out of the fog and lies to; the investigator climbs to her wheel
 * and has her: engine, rudder, the brass gun in her bows, her stem. Head on and with way enough she goes into him, and he bursts
 * (signatures/cthulhu.ts); slow or askew she only shoulders him and is thrown back. No blow touches the one at her helm, but her hull takes it:
 * stove four times, she is driven off into the fog and comes in again. How she handles is systems/boat.ts. Pure: no Three.js.
 */

import type { Entity } from '../../core/ecs';
import { distXZ, wrapAngle, yawOf, type V3, type XZ } from '../../core/geom';
import { ALERT } from '../../data/alertTuning';
import { CTHULHU, REALITY, SIM } from '../../data/tuning';
import { startMove } from '../actions';
import { ahead, alongside, createBoat, deckPoint, rock, steer, type Boat, type HelmHand } from '../boat';
import { strike, type Blow } from '../combat';
import type { Fight, Game } from '../components';
import { loose } from '../projectiles';

const IDLE: HelmHand = { wheel: 0, engine: 0, gun: false, leap: false };

export const shipOf = (g: Game, f: Fight): Entity | undefined => f.props.find((p) => g.ecs.c.prop.get(p)?.kind === 'ship');
const boatOf = (g: Game, id: Entity | undefined): Boat | undefined => (id === undefined ? undefined : g.ecs.c.prop.get(id)?.boat);

/** The Alert of a fight with her hands aboard, for whoever draws, films or tells of her. */
export function alertOf(g: Game, f: Fight): { id: Entity; boat: Boat } | null {
  const id = shipOf(g, f);
  const boat = boatOf(g, id);
  return boat ? { id: id!, boat } : null;
}

/** The height of the sea in his court. */
const water = (g: Game, f: Fight): number => g.world.ground(f.arena.x, f.arena.z, f.arena.y) + (g.reality.floodAt ? REALITY.floodDepth * g.reality.flood : 0);

/** The bulk of him her stem and her side meet, not the feelers that trail far out over the water. */
const bulk = (g: Game, e: Entity): number => (g.ecs.c.body.get(e)?.radius ?? 0) * ALERT.flesh;

/** Where she lies to: on the far side of the court from him with water enough between them to get way on, and the fog beyond it she comes out of. */
export function berthOf(g: Game, e: Entity, f: Fight): { berth: XZ; from: XZ } {
  const at = g.ecs.c.transform.get(e)!.pos;
  const me = g.ecs.c.transform.get(g.player.id)?.pos ?? at;
  const [dx, dz] = distXZ(f.arena, at) > 1 ? [f.arena.x - at.x, f.arena.z - at.z] : [me.x - f.arena.x, me.z - f.arena.z];
  const out = ahead(Math.atan2(dx, dz));
  const room = ALERT.run + ALERT.stem + bulk(g, e) - distXZ(f.arena, at);
  const r = Math.max(f.arena.radius * CTHULHU.shipShare, Math.min(room, f.arena.radius + ALERT.stem - ALERT.over));
  const along = (d: number): XZ => ({ x: f.arena.x + out.x * d, z: f.arena.z + out.z * d });
  return { berth: along(r), from: along(r + ALERT.from) };
}

export const launch = (g: Game, e: Entity, f: Fight): Boat => {
  const { berth, from } = berthOf(g, e, f);
  return createBoat(berth, from);
};

const tell = (g: Game, id: Entity, deed: 'comes' | 'boarded' | 'gun' | 'struck' | 'shoulders' | 'driven', at: V3, power = 1): void => g.events.emit('Alert', { deed, ship: id, at: { ...at }, power });

const seat = (g: Game, f: Fight, id: Entity, b: Boat): V3 => {
  const st = g.ecs.c.transform.get(id)!;
  return deckPoint(st.pos, water(g, f), st.yaw, b.lie, { x: 0, y: ALERT.wheel[0], z: ALERT.wheel[1] - ALERT.stand });
};

/** Stands the investigator somewhere of hers this step, carried smoothly from where they stood the last. */
function carry(g: Game, b: Boat, to: V3, yaw: number): void {
  const t = g.ecs.c.transform.get(g.player.id)!;
  t.prev = { ...(b.stood ?? t.pos) };
  t.pos = { ...to };
  t.yaw = yaw;
  b.stood = { ...to };
}

/** Whether she can be boarded, and the investigator is by her side. */
export function canBoard(g: Game, f: Fight): boolean {
  const a = alertOf(g, f);
  if (!a || !(a.boat.way === 'moored' || (a.boat.way === 'coming' && a.boat.speed < ALERT.slow))) return false; // (she need not have stopped dead)
  const st = g.ecs.c.transform.get(a.id)!;
  return alongside(st.pos, st.yaw, g.ecs.c.transform.get(g.player.id)!.pos).gap <= ALERT.board;
}

/** Up her side to the wheel. */
export function boardAlert(g: Game, f: Fight): void {
  const a = alertOf(g, f)!;
  const me = g.ecs.c.transform.get(g.player.id)!;
  Object.assign(a.boat, { way: 'boarding', clock: 0, stood: { ...me.pos }, start: { ...me.pos }, touched: false, engine: 'ahead', reload: 0 } satisfies Partial<Boat>);
  g.player.helm = { ...IDLE };
  startMove(g.ecs.c.actor.get(g.player.id)!, 'helm');
  tell(g, a.id, 'boarded', g.ecs.c.transform.get(a.id)!.pos);
}

/** Sets the investigator down in the water at her side, on the side away from him, and gives them back their hands. */
export function setDown(g: Game, f: Fight, foe: XZ): void {
  const a = alertOf(g, f);
  const actor = g.ecs.c.actor.get(g.player.id)!;
  g.player.helm = undefined;
  if (actor.move === 'helm') Object.assign(actor, { move: null, frame: 0 });
  if (!a?.boat.stood) return;
  const st = g.ecs.c.transform.get(a.id)!;
  const me = g.ecs.c.transform.get(g.player.id)!;
  const f0 = ahead(st.yaw);
  const port = { x: f0.z, z: -f0.x };
  const side = (foe.x - st.pos.x) * port.x + (foe.z - st.pos.z) * port.z > 0 ? -1 : 1;
  const off = ALERT.beam + 1.1;
  const p = { x: st.pos.x + f0.x * ALERT.wheel[1] + port.x * side * off, z: st.pos.z + f0.z * ALERT.wheel[1] + port.z * side * off };
  const d = distXZ(p, f.arena);
  const most = f.arena.radius - 1.5; // never outside the court
  if (d > most) [p.x, p.z] = [f.arena.x + ((p.x - f.arena.x) * most) / d, f.arena.z + ((p.z - f.arena.z) * most) / d];
  me.pos = { x: p.x, y: g.world.ground(p.x, p.z, me.pos.y), z: p.z };
  me.prev = { ...me.pos }; // (a leap of a few metres: the splash covers it)
  a.boat.stood = undefined;
}

const RAMMED: Omit<Blow, 'damage'> = { poise: 90, guard: 80, hitstop: 5, parryable: false, interrupts: true, ranged: true };

/** Her side and her stem against him: true as she goes into him head on. */
function meet(g: Game, e: Entity, f: Fight, id: Entity, b: Boat): boolean {
  const c = g.ecs.c;
  const st = c.transform.get(id)!;
  const him = c.transform.get(e)!.pos;
  const by = alongside(st.pos, st.yaw, him);
  const f0 = ahead(st.yaw);
  const round = bulk(g, e);
  const stem = distXZ({ x: st.pos.x + f0.x * ALERT.stem, z: st.pos.z + f0.z * ALERT.stem }, him) - round;
  const side = by.gap - round;
  const bows = b.speed > 0 && stem <= ALERT.touch;
  if (!bows && side > 0) return false;
  const off = Math.abs(wrapAngle(yawOf(him.x - st.pos.x, him.z - st.pos.z) - st.yaw)) * (180 / Math.PI);
  if (bows && off <= ALERT.square && b.speed >= ALERT.way) return true;
  const hard = Math.abs(b.speed) / ALERT.top;
  if (bows && b.speed > 2.5 && b.knock <= 0) { // too slow, or askew: a shoulder in his flank, and she is thrown back off him
    strike(g, g.player.id, e, { ...RAMMED, damage: Math.round(ALERT.shoulder * hard) }, st.pos);
    tell(g, id, 'shoulders', deckPoint(st.pos, water(g, f), st.yaw, b.lie, { x: 0, y: 1, z: ALERT.stem }), hard);
    b.knock = 45;
    b.speed *= -ALERT.rebound;
    b.jolt.pitch += 0.6 * hard;
    b.backing = ALERT.backs;
  }
  const under = Math.min(0.12, Math.max(0, -Math.min(side, stem))); // and she never stands in him
  st.pos = { ...st.pos, x: st.pos.x - by.out.x * under, z: st.pos.z - by.out.z * under };
  if (!bows) b.speed *= 0.97; // rubbing along him
  return false;
}

/** What lies under her forefoot is run down; what stands at her side is put aside. */
function clearWater(g: Game, f: Fight, id: Entity, b: Boat): void {
  const c = g.ecs.c;
  const st = c.transform.get(id)!;
  const run = Math.abs(b.speed);
  for (const m of f.minions) {
    const t = c.transform.get(m);
    if (!t || c.dead.has(m) || !c.actor.has(m)) continue;
    const by = alongside(st.pos, st.yaw, t.pos);
    if (by.gap > (c.body.get(m)?.radius ?? 0.5)) continue;
    if (run < 3 || (b.crushed.get(m) ?? -Infinity) > g.frame - ALERT.crushEvery) continue;
    b.crushed.set(m, g.frame);
    strike(g, g.player.id, m, { ...RAMMED, damage: Math.round((ALERT.crush * run) / ALERT.top) }, st.pos);
    b.jolt.pitch += 0.15;
  }
  if (b.stood) return;
  const me = c.transform.get(g.player.id)!;
  const by = alongside(st.pos, st.yaw, me.pos);
  const inside = (c.body.get(g.player.id)?.radius ?? 0.4) - by.gap;
  if (inside > 0) me.pos = { ...me.pos, x: me.pos.x + by.out.x * Math.min(inside, 0.12), z: me.pos.z + by.out.z * Math.min(inside, 0.12) }; // (no wall of the world: she moves)
}

/** The brass gun in her bows, trained on what lies ahead of her. */
function fire(g: Game, e: Entity, f: Fight, id: Entity, b: Boat): void {
  if (b.reload > 0) return;
  const c = g.ecs.c;
  const st = c.transform.get(id)!;
  const from = deckPoint(st.pos, water(g, f), st.yaw, b.lie, { x: 0, y: ALERT.gun[0] + 0.1, z: ALERT.gun[1] + 1.4 });
  const aim = trained(g, e, f, id);
  const flat = Math.cos(aim.lift) * ALERT.shot.speed;
  const f0 = ahead(st.yaw + aim.train);
  loose(g, g.player.id, from, { x: f0.x * flat, y: Math.sin(aim.lift) * ALERT.shot.speed, z: f0.z * flat }, ALERT.shot);
  b.reload = ALERT.reload;
  b.jolt.pitch += 0.12;
  tell(g, id, 'gun', from);
}

/** How the bow gun lies: turned toward him (or a lesser thing the lock holds) as far as her rail lets it, and raised to his breast. */
export function trained(g: Game, e: Entity, f: Fight, id: Entity): { train: number; lift: number } {
  const c = g.ecs.c;
  const st = c.transform.get(id)!;
  const lock = g.lock.target;
  const target = lock !== null && f.minions.includes(lock) && c.transform.has(lock) ? lock : e;
  const at = c.transform.get(target)!.pos;
  const f0 = ahead(st.yaw);
  const gun = { x: st.pos.x + f0.x * ALERT.gun[1], z: st.pos.z + f0.z * ALERT.gun[1] };
  const most = (ALERT.arc * Math.PI) / 180;
  const off = wrapAngle(yawOf(at.x - gun.x, at.z - gun.z) - st.yaw);
  if (Math.abs(off) > most) return { train: 0, lift: 0.03 };
  const breast = at.y + Math.min(9, (c.body.get(target)?.height ?? 2) * 0.55);
  return { train: off, lift: Math.atan2(breast - water(g, f) - ALERT.gun[0], Math.max(4, distXZ(at, gun))) };
}

/** A blow that would have struck the one at the helm, or that bursts under her: her hull has it. */
function stove(g: Game, e: Entity, f: Fight, id: Entity, b: Boat, at: V3): void {
  if (b.way !== 'steered' || b.grace > 0 || f.sig.burst) return;
  b.hull--;
  b.grace = ALERT.grace;
  b.speed *= ALERT.slowed;
  b.steam = Math.max(ALERT.fires, b.steam * 0.6);
  b.jolt.roll += 0.5 * (g.frame % 2 ? 1 : -1);
  b.jolt.heave -= 0.6;
  tell(g, id, 'struck', at, b.hull);
  if (b.hull > 0) return;
  tell(g, id, 'driven', at);
  setDown(g, f, g.ecs.c.transform.get(e)!.pos);
  f.sig.sailing = 0;
  Object.assign(b, { way: 'adrift', clock: 0 } satisfies Partial<Boat>);
}

/** Listens for the blows her hull takes. */
export function registerAlert(g: Game): void {
  const each = (run: (e: Entity, f: Fight, id: Entity, b: Boat) => void): void => {
    for (const [e, f] of g.ecs.c.fight) {
      const a = f.sig.sailing ? alertOf(g, f) : null;
      if (a) run(e, f, a.id, a.boat);
    }
  };
  g.events.on('Hit', ({ target, attacker, outcome, lingering }) => {
    if (target !== g.player.id || attacker === target || outcome !== 'dodged' || lingering) return;
    each((e, f, id, b) => stove(g, e, f, id, b, g.ecs.c.transform.get(target)!.pos));
  });
  g.events.on('Erupted', ({ at, radius, by }) => {
    if (g.ecs.c.combatant.get(by)?.faction === 'player') return;
    each((e, f, id, b) => {
      const st = g.ecs.c.transform.get(id)!;
      if (alongside(st.pos, st.yaw, at).gap < radius) stove(g, e, f, id, b, at);
    });
  });
}

/** What she does of herself: steaming in, lying to, driven off and gone. */
function unmanned(g: Game, e: Entity, f: Fight, id: Entity, b: Boat): void {
  const st = g.ecs.c.transform.get(id)!;
  if (b.way === 'coming') {
    if (b.clock === 1) tell(g, id, 'comes', st.pos);
    const k = Math.min(1, b.clock / ALERT.arrive);
    const eased = 1 - (1 - k) ** 2;
    b.speed = (2 * (1 - k) * ALERT.from * SIM.hz) / ALERT.arrive;
    st.pos = { ...st.pos, x: b.from.x + (b.berth.x - b.from.x) * eased, z: b.from.z + (b.berth.z - b.from.z) * eased };
    st.yaw = yawOf(f.arena.x - b.berth.x, f.arena.z - b.berth.z);
    if (k >= 1) Object.assign(b, { way: 'moored', clock: 0, speed: 0 } satisfies Partial<Boat>);
  } else if (b.way === 'adrift') { // stern first into the fog, from wherever she was struck
    const out = ahead(yawOf(st.pos.x - f.arena.x, st.pos.z - f.arena.z));
    b.speed = -ALERT.astern;
    st.pos = { ...st.pos, x: st.pos.x + (out.x * ALERT.astern * 1.6) / SIM.hz, z: st.pos.z + (out.z * ALERT.astern * 1.6) / SIM.hz };
    if (distXZ(st.pos, f.arena) > f.arena.radius + ALERT.from) Object.assign(b, { way: 'gone', speed: 0 } satisfies Partial<Boat>);
  } else if (b.way === 'gone' && b.clock >= ALERT.away) {
    Object.assign(b, { ...launch(g, e, f) });
    st.pos = { ...st.pos, ...b.from };
    st.prev = { ...st.pos };
  }
}

/** One step under the hand at her wheel; true as she goes into him. */
function manned(g: Game, e: Entity, f: Fight, id: Entity, b: Boat): boolean {
  const c = g.ecs.c;
  const st = c.transform.get(id)!;
  const actor = c.actor.get(g.player.id)!;
  if (b.way === 'boarding') {
    const k = Math.min(1, b.clock / ALERT.hop);
    const [a, to] = [b.start!, seat(g, f, id, b)];
    const s = k * k * (3 - 2 * k);
    carry(g, b, { x: a.x + (to.x - a.x) * s, y: a.y + (to.y - a.y) * Math.min(1, k * 1.5) + 0.7 * Math.sin(Math.PI * k), z: a.z + (to.z - a.z) * s }, st.yaw);
    if (k >= 1) Object.assign(b, { way: 'steered', clock: 0 } satisfies Partial<Boat>);
    return false;
  }
  const through = (f.sig.burst ?? 0) > 0;
  const hand = through ? { ...(g.player.helm ?? IDLE), engine: 1, gun: false } : { ...(g.player.helm ?? IDLE) };
  if (b.backing > 0 && !through) { // thrown back, she goes astern for sea room of herself, unless the hand has its own mind
    if (Math.abs(hand.engine) > 0.35) b.backing = 0;
    else hand.engine = b.backing > 1 ? -1 : 1;
  }
  const next = steer(b, st.pos, st.yaw, hand, through ? null : c.transform.get(e)!.pos);
  if (through) b.speed = Math.max(ALERT.top * ALERT.through * 0.6, Math.min(b.speed, ALERT.top * ALERT.through)); // ploughing on through what he was
  st.pos = { ...st.pos, x: next.at.x, z: next.at.z };
  st.yaw = next.yaw;
  const d = distXZ(st.pos, f.arena);
  const most = Math.max(f.arena.radius - ALERT.margin, distXZ(b.berth, f.arena));
  if (d > most) { // the fog's edge: she is not to be taken out of his court
    st.pos = { ...st.pos, x: f.arena.x + ((st.pos.x - f.arena.x) * most) / d, z: f.arena.z + ((st.pos.z - f.arena.z) * most) / d };
    b.speed *= 0.985;
  }
  const br = c.brain.get(e);
  if (br) br.lost = 0; // he never loses a lit ship, however far out over the ring's edge her wheel is
  if (actor.move !== 'helm') startMove(actor, 'helm');
  else if (actor.frame >= 540) actor.frame = 60; // (the clip runs round between these two)
  if (hand.gun) fire(g, e, f, id, b);
  if (through) return false;
  if (hand.leap) {
    setDown(g, f, c.transform.get(e)!.pos);
    f.sig.sailing = 0;
    Object.assign(b, { way: 'moored', clock: 0, engine: 'stopped' } satisfies Partial<Boat>);
    return false;
  }
  return meet(g, e, f, id, b);
}

/** One step of hers. True as her bows go into him. */
export function stepAlert(g: Game, e: Entity, f: Fight): boolean {
  const a = alertOf(g, f);
  if (!a) return false;
  const { id, boat: b } = a;
  const st = g.ecs.c.transform.get(id)!;
  st.prev = { ...st.pos };
  st.prevYaw = st.yaw;
  b.clock++;
  for (const k of ['grace', 'reload', 'knock', 'backing'] as const) if (b[k] > 0) b[k]--;
  const rams = b.stood ? manned(g, e, f, id, b) : (unmanned(g, e, f, id, b), false);
  if (!g.ecs.c.transform.has(id)) return false; // he fell to her shoulder, and she is gone with his fight
  if (b.way === 'moored' && Math.abs(b.speed) > 0) { // left to herself she loses her way
    const on = steer(b, st.pos, st.yaw, IDLE, null);
    if (distXZ(on.at, f.arena) < f.arena.radius) st.pos = { ...st.pos, x: on.at.x, z: on.at.z };
  }
  rock(b, g.frame);
  st.pos.y = water(g, f) + b.lie.heave;
  clearWater(g, f, id, b);
  if (b.stood && b.way === 'steered') carry(g, b, seat(g, f, id, b), st.yaw);
  return rams;
}
