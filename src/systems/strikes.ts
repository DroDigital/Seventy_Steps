/**
 * The dodging game (spec §3E): attacks read by where they will land, not by the body that makes
 * them. Marked ground bursts spot by spot (the eruption); a ring races out along the ground (the
 * quake); a beam sweeps across an arc (the sweeping beam); bolts pour out in a turning pattern (the
 * barrage); the vortex draws its prey in before it bursts. A roll's i-frames slip each of them; a
 * guard holds a quake's ring, never marked ground or a beam. A dead boss's marks fizzle. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { distXZ, type V3, type XZ } from '../core/geom';
import type { BarrageDef, Carrying, MarkLook, MarkPattern, MarksDef, PoolDef, SweepDef, WaveDef } from '../data/moves';
import { SIM } from '../data/tuning';
import { raycast } from '../world/colliders';
import { inWindow, moveDef } from './actions';
import { capsuleGap2, hostiles, shove, strike, targetsOf, type Blow } from './combat';
import { rise } from './clouds';
import { spawnPool } from './hazards';
import { courtSpots } from './courtPlans';
import { postsIn } from './courtPosts';
import { planSpots } from './strikePlans';
import { live } from './targets';
import { onGround } from './hurtParts';
import { hasStance } from './stance';
import { isAbsent, type Actor, type Game, type Mark, type Wave } from './components';
import { loose } from './projectiles';
import { foeDamage } from './cycles';
import { groundNear, targetOf } from './specials';

const DEG = Math.PI / 180;
const BEAM_HEIGHT = 1; // metres above the ground a swept beam runs

const blow = (damage: number, poise: number, guarded: boolean, of?: Carrying): Blow => ({ damage, poise, guard: Math.round(damage * 1.2), hitstop: 3, parryable: false, interrupts: false, unblockable: !guarded, ...(of?.carries && { carries: of.carries }) });

function spawnAt(g: Game, at: XZ): { e: Entity; pos: V3 } {
  const e = g.ecs.spawn();
  const pos = { x: at.x, y: g.world.ground(at.x, at.z), z: at.z };
  g.ecs.c.transform.set(e, { pos, prev: { ...pos }, yaw: 0, prevYaw: 0 });
  return { e, pos };
}

/** What lies on a spot of marked ground: how big, when it bursts, what it does, and what it leaves. */
export interface MarkSpec extends Carrying {
  radius: number;
  delay: number; // frames to its burst
  damage: number;
  poise: number;
  look?: MarkLook;
  leaves?: PoolDef;
  seek?: Mark['seek'];
  move?: string; // the blow it came of, where that is not what its owner is doing (azathoth.ts: an answer to a noise)
}

/** One spot of marked ground at `at`, kept out of walls and inside its owner's arena; `first` says the call has begun (its sound, its picture). */
export function layMark(g: Game, owner: Entity, at: XZ, m: MarkSpec, first = true): Entity {
  const c = g.ecs.c;
  const { e, pos } = spawnAt(g, groundNear(g, at, [0, 0], 0.3, c.fight.get(owner)?.arena));
  c.mark.set(e, { owner, faction: c.combatant.get(owner)?.faction ?? 'enemy', radius: m.radius, delay: m.delay, total: m.delay, damage: m.damage, poise: m.poise, ...(m.look && { look: m.look }), ...(m.leaves && { leaves: m.leaves }), ...(m.seek && { seek: m.seek }), ...(m.carries && { carries: m.carries }), move: m.move ?? c.actor.get(owner)?.move ?? undefined });
  if (first) g.events.emit('Marked', { at: { ...pos }, by: owner, ...(m.look && { look: m.look }) });
  return e;
}

/** The patterns laid about the attacker, whoever stands where (a line of flame, and a blind horror's rings, spiral and boils): none is heaped against the wall. */
const ABOUT_THE_ATTACKER: readonly (MarkPattern | undefined)[] = ['spokes', 'beats', 'spiral', 'scatter', 'rows', 'wedges', 'rim'];

/**
 * How far out `id` is broad for what goes out from it over the ground: to its rim, or only to whoever it is after where he stands within that, in a hollow between its limbs (solid.ts). Its
 * rings and its beats set out beyond him, and among Azathoth's tentacles nothing of them reached him (2027-01-02). Beneath a colossus it is another matter (stance.ts).
 */
function rimOf(g: Game, id: Entity): number {
  const c = g.ecs.c;
  const b = c.body.get(id);
  const rim = b?.radius ?? 0.5;
  const to = targetOf(g, id);
  if (!b?.solid || to === id || hasStance(g, id)) return rim;
  const [at, from] = [c.transform.get(to)?.pos, c.transform.get(id)!.pos];
  return at ? Math.min(rim, Math.max(0.5, distXZ(at, from) - (c.body.get(to)?.radius ?? 0.4))) : rim;
}

/** Marks the ground: the first spot under the target, the rest laid by the call's pattern (planSpots), each bursting in turn. */
function mark(g: Game, id: Entity, m: MarksDef): void {
  const c = g.ecs.c;
  const tr = c.transform.get(id)!;
  const quarry = targetOf(g, id);
  const tp = quarry !== id ? c.transform.get(quarry)?.pos : undefined;
  const centre = tp ?? { x: tr.pos.x + Math.sin(tr.yaw) * 5, z: tr.pos.z + Math.cos(tr.yaw) * 5 };
  const arena = c.fight.get(id)?.arena;
  const wall = arena && ABOUT_THE_ATTACKER.includes(m.pattern) ? arena : undefined; // it stops at the wall; it does not heap against it
  const reach = wall ? Math.max(0, wall.radius - Math.hypot(tr.pos.x - wall.x, tr.pos.z - wall.z) - m.radius - 0.5) : undefined;
  let first = true;
  const body = rimOf(g, id);
  const court = arena ?? { x: tr.pos.x, z: tr.pos.z, radius: m.ring[1] + body }; // round 107: the court a court pattern is laid over
  const spots = courtSpots(m, centre, tr.pos, body, g.rng, court, m.pattern === 'pillars' ? postsIn(g.world, court) : [])
    ?? planSpots(m.pattern === 'pillars' ? { ...m, pattern: 'rain', count: m.count * 3 } : m, centre, tr.pos, body, g.rng, reach); // no pillar stands: the stone falls about the target
  spots.forEach(({ at, order }) => {
    if (wall && Math.hypot(at.x - wall.x, at.z - wall.z) > wall.radius - m.radius - 0.5) return;
    layMark(g, id, at, { radius: m.radius, delay: m.delay + order * m.stagger, damage: m.damage, poise: m.poise, look: m.look, leaves: m.leaves, carries: m.carries, ...(m.seek && m.pattern === 'seek' && quarry !== id && { seek: { ...m.seek, target: quarry } }) }, first);
    first = false;
  });
}

/** Ground that seeks creeps after its target, slower than a sprint, and holds still once its last breath has begun. */
function creep(g: Game, e: Entity, mk: Mark): void {
  const s = mk.seek;
  const to = s && g.ecs.c.transform.get(s.target)?.pos;
  const tr = g.ecs.c.transform.get(e);
  if (!s || !to || !tr || mk.delay <= s.lock) return;
  const d = distXZ(tr.pos, to);
  if (d < 0.05) return;
  const step = Math.min(s.speed / SIM.hz, d);
  tr.prev = { ...tr.pos };
  tr.pos.x += ((to.x - tr.pos.x) / d) * step;
  tr.pos.z += ((to.z - tr.pos.z) / d) * step;
  tr.pos.y = g.world.ground(tr.pos.x, tr.pos.z);
}

function burst(g: Game, e: Entity, mk: Mark): void {
  const c = g.ecs.c;
  const at = c.transform.get(e)!.pos;
  const alive = c.transform.has(mk.owner) && !c.dead.has(mk.owner) && (c.health.get(mk.owner)?.hp ?? 0) > 0;
  if (alive) {
    for (const t of live(g, hostiles(g, mk.faction, false, false))) {
      if (!onGround(g, t, at, mk.radius, 2)) continue; // (where its parts stand over the mark, for a body that has them: hurtParts.ts)
      strike(g, mk.owner, t, { ...blow(mk.damage, mk.poise, false, mk), move: mk.move }, at);
    }
    g.events.emit('Erupted', { at: { ...at }, radius: mk.radius, by: mk.owner, ...(mk.look && { look: mk.look }) });
    if (mk.leaves) spawnPool(g, mk.owner, mk.faction, at, mk.leaves, undefined, undefined, mk.move);
  }
  g.ecs.despawn(e);
}

function quake(g: Game, id: Entity, w: WaveDef): void {
  const c = g.ecs.c;
  const from = c.transform.get(id)!.pos;
  const { e, pos } = spawnAt(g, from);
  const rim = c.body.get(id)?.radius ?? 0.5;
  const r = hasStance(g, id) ? Math.min(rim, w.width) : rimOf(g, id); // (one may stand beneath a colossus that keeps others off its legs only: its wave runs from its middle, not its rim)
  let lane: Wave['lane'];
  if (w.lane) { // the tidal surge: a wall toward the target, along the line from the horror to it
    const to = c.transform.get(targetOf(g, id))?.pos;
    const yaw = to ? Math.atan2(to.x - from.x, to.z - from.z) : c.transform.get(id)!.yaw;
    lane = { dx: Math.sin(yaw), dz: Math.cos(yaw), half: w.lane.half, push: w.lane.push, ...(w.lane.look && { look: w.lane.look }) };
  }
  const faction = c.combatant.get(id)?.faction ?? 'enemy';
  c.wave.set(e, { owner: id, faction, enemyScale: faction === 'enemy' ? (c.phantom.has(id) ? 0 : foeDamage(g, id)) : undefined, r, speed: w.speed / SIM.hz, width: w.width, reach: w.reach + (hasStance(g, id) ? r : rim), damage: w.damage, poise: w.poise, struck: [], ...(lane && { lane }), ...(w.carries && { carries: w.carries }), move: c.actor.get(id)?.move ?? undefined });
  g.events.emit('Quaked', { at: { ...pos }, by: id, ...(lane && { lane: lane.look ?? 'water' }) });
}

/** The ring runs on a step; whatever its band passes over is struck once (a wall, whatever stands in its breadth). */
function spread(g: Game, e: Entity, w: Wave): void {
  const c = g.ecs.c;
  const at = c.transform.get(e)!.pos;
  w.r += w.speed;
  for (const t of live(g, hostiles(g, w.faction, false, false))) {
    if (w.struck.includes(t)) continue;
    const p = c.transform.get(t)!.pos;
    const br = c.body.get(t)?.radius ?? 0.4;
    const l = w.lane;
    if (l) {
      const [rx, rz] = [p.x - at.x, p.z - at.z];
      const [along, side] = [rx * l.dx + rz * l.dz, Math.abs(rx * l.dz - rz * l.dx)];
      if (side - br > l.half || along - br > w.r || along + br < w.r - w.width || Math.abs(p.y - g.world.ground(p.x, p.z)) > 1.5) continue;
      w.struck.push(t);
      strike(g, w.owner, t, { ...blow(w.damage, w.poise, false, w), enemyScale: w.enemyScale, move: w.move }, { x: at.x, y: p.y, z: at.z });
      shove(g, t, { x: p.x - l.dx, y: p.y, z: p.z - l.dz }, l.push);
      continue;
    }
    const d = distXZ(p, at);
    if (d - br > w.r || d + br < w.r - w.width || Math.abs(p.y - at.y) > 1.5) continue;
    w.struck.push(t);
    strike(g, w.owner, t, { ...blow(w.damage, w.poise, true, w), enemyScale: w.enemyScale, move: w.move }, { x: at.x, y: p.y, z: at.z });
  }
  if (w.r >= w.reach) g.ecs.despawn(e);
}

/** Metres over the ground a beam stands that rises at the heart of a fight: clear of the rim of a well there (world/arenaPlace.ts: 0.9 m). */
const HEART_HEIGHT = 1.1;

/**
 * Where a blow is done from (2026-12-06): the body, or, for one that stands at the `heart` of its horror's fight (the Colour's shaft
 * out of the well's mouth, its drawing toward the well), the middle of the arena it holds; the body still, where it holds none.
 */
export function blowOrigin(g: Game, id: Entity, heart?: boolean): V3 {
  const at = g.ecs.c.transform.get(id)!.pos;
  const arena = heart ? g.ecs.c.fight.get(id)?.arena : undefined;
  return arena ? { x: arena.x, y: g.world.ground(arena.x, arena.z), z: arena.z } : at;
}

/** Where a swept beam runs on this frame of its move: from the body (or the fight's heart) out along its turning line, cut short by walls. */
export function beamLine(g: Game, id: Entity, sw: SweepDef, frame: number, arm = 0): { from: V3; to: V3 } {
  const tr = g.ecs.c.transform.get(id)!;
  const t = (frame - sw.window[0] + 0.5) / (sw.window[1] - sw.window[0]);
  const yaw = tr.yaw + arm * Math.PI * 2 / (sw.arms ?? 1) - (sw.arc[0] + (sw.arc[1] - sw.arc[0]) * Math.min(1, Math.max(0, t))) * DEG;
  const at = blowOrigin(g, id, sw.heart);
  const from = { x: at.x, y: at.y + (at === tr.pos ? BEAM_HEIGHT : HEART_HEIGHT), z: at.z };
  const far = { x: from.x + Math.sin(yaw) * sw.length, y: from.y, z: from.z + Math.cos(yaw) * sw.length };
  const k = raycast(g.world, from, far);
  return { from, to: { x: from.x + (far.x - from.x) * k, y: from.y, z: from.z + (far.z - from.z) * k } };
}

function sweep(g: Game, id: Entity, a: Actor, sw: SweepDef): void {
  for (let arm = 0; arm < (sw.arms ?? 1); arm++) {
    const { from, to } = beamLine(g, id, sw, a.frame, arm);
    for (const t of live(g, targetsOf(g, id))) {
      if (a.hits.has(t)) continue;
      const { gap2, radius } = capsuleGap2(g, t, from, to, sw.width);
      if (gap2 > (sw.width + radius) ** 2) continue;
      a.hits.add(t);
      strike(g, id, t, blow(sw.damage, sw.poise, false, sw), from);
    }
  }
}

/** One burst of the barrage: a bolt along each arm, the arms turned on from the last burst. */
function barrage(g: Game, id: Entity, a: Actor, b: BarrageDef): void {
  const tr = g.ecs.c.transform.get(id)!;
  const n = (a.frame - b.window[0]) / b.every;
  const out = (g.ecs.c.body.get(id)?.radius ?? 0.5) + 0.2;
  for (let i = 0; i < b.arms; i++) {
    const yaw = tr.yaw + (i / b.arms) * Math.PI * 2 + n * b.spin * DEG;
    const [sx, sz] = [Math.sin(yaw), Math.cos(yaw)];
    const from = { x: tr.pos.x + sx * out, y: tr.pos.y + 1.1, z: tr.pos.z + sz * out };
    loose(g, id, from, { x: sx * b.speed, y: 0, z: sz * b.speed }, { ...b, lob: false });
  }
}

/** The vortex draws in whatever stands in its reach (not what is already at its heart), toward the body or toward the heart of its fight. */
function pull(g: Game, id: Entity, p: { speed: number; range: number; heart?: boolean; rim?: number }): void {
  const c = g.ecs.c;
  const at = blowOrigin(g, id, p.heart);
  const heart = p.rim ?? (c.body.get(id)?.radius ?? 0.5) + 0.8; // (a pull toward a well lets go at its rim: drawn on, its prey would be held against the stones)
  for (const t of targetsOf(g, id)) {
    const tp = c.transform.get(t)!.pos;
    const d = distXZ(tp, at);
    if (d > p.range || d < heart || c.body.get(t)?.fixed) continue;
    const step = p.speed / SIM.hz;
    c.shove.set(t, { x: ((at.x - tp.x) / d) * step, z: ((at.z - tp.z) / d) * step, frames: 1 });
  }
}

export function strikeSystem(g: Game): void {
  const c = g.ecs.c;
  for (const [id, a] of c.actor) {
    const def = moveDef(a);
    if (!def || a.frozen || isAbsent(g, id)) continue;
    if (def.marks && a.frame === def.marks.frame) mark(g, id, def.marks);
    if (def.wave && a.frame === def.wave.frame) quake(g, id, def.wave);
    if (def.cloud && a.frame === def.cloud.frame) rise(g, id, def.cloud);
    if (def.sweep && inWindow(def.sweep.window, a.frame)) {
      if (a.frame === def.sweep.window[0]) g.events.emit('Swept', { by: id });
      sweep(g, id, a, def.sweep);
    }
    const b = def.barrage;
    if (b && inWindow(b.window, a.frame) && (a.frame - b.window[0]) % b.every === 0) barrage(g, id, a, b);
    if (def.pull && inWindow(def.pull.window, a.frame)) pull(g, id, def.pull);
  }
  for (const [e, mk] of c.mark) {
    if (mk.seek) creep(g, e, mk);
    if (--mk.delay <= 0) burst(g, e, mk);
  }
  for (const [e, w] of c.wave) spread(g, e, w);
}

/** Clears every mark and ring (the investigator rose again). */
export function clearStrikes(g: Game): void {
  for (const e of [...g.ecs.c.mark.keys(), ...g.ecs.c.wave.keys()]) g.ecs.despawn(e);
}
