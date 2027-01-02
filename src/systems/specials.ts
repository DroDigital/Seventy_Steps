/**
 * The attack library's special effects (spec §3E), on the frames their moves name: a teleport
 * lands near the target, a summon calls up one of its summoner's servants (a boss's phase decides
 * which; never more than BOSS.minions of one summoner at once, nor BOSS.summonCap in a boss fight), a gaze in sight builds up on the investigator until
 * the mind reels, darkness snuffs the light for a while, and the pool attack spreads a pool under
 * its target. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { yawOf, type V3, type XZ } from '../core/geom';
import type { MoveDef } from '../data/moves';
import { BOSS, STOREY } from '../data/tuning';
import { hasLineOfSight, resolveCapsule } from '../world/colliders';
import { apartInHeight, planGap } from '../world/storeys';
import { inWindow, moveDef, startMove } from './actions';
import { isAbsent, type Game } from './components';
import { defOf, spawnCreature } from './creatures';
import { spawnPool } from './hazards';
import { playerEye } from './lockOn';
import { cried, loseSanity } from './sanity';

/** Who the creature is after: its brain's target, else the investigator. */
export const targetOf = (g: Game, id: Entity): Entity => g.ecs.c.brain.get(id)?.target ?? g.player.id;

/** The bearings tried, one after another, where the first point lies on another floor than `around` does: fixed, so that no die is thrown for them. */
const ELSEWHERE = [0.7, -0.7, 1.4, -1.4, 2.2, -2.2, Math.PI];

/**
 * A point on the ground `[lo, hi]` metres from `around`, out of walls and inside `arena` (when given). Where floors lie over floors it is on the floor of
 * `around`, when that says its height: a point past a gallery's edge or under another floor is no place beside them.
 */
export function groundNear(g: Game, around: XZ, [lo, hi]: readonly [number, number], r: number, arena?: { x: number; z: number; radius: number }, toward?: number): V3 {
  const yaw = toward === undefined ? g.rng() * Math.PI * 2 : toward + (g.rng() - 0.5) * AHEAD_SPREAD;
  const d = lo + (hi - lo) * g.rng();
  const spot = (bearing: number, out: number): V3 => {
    const p = { x: around.x + Math.sin(bearing) * out, y: 0, z: around.z + Math.cos(bearing) * out };
    if (arena) {
      const [dx, dz] = [p.x - arena.x, p.z - arena.z];
      const far = Math.hypot(dx, dz);
      const max = Math.max(0, arena.radius - r - 0.5);
      if (far > max) [p.x, p.z] = [arena.x + (dx / far) * max, arena.z + (dz / far) * max];
    }
    p.y = g.world.ground(p.x, p.z, around.y);
    resolveCapsule(g.world, p, r, 2);
    return p;
  };
  const p = spot(yaw, d);
  const y = around.y;
  if (hi === 0 || y === undefined || !apartInHeight(g.world, { x: around.x, y, z: around.z }, p)) return p;
  const beside = (q: V3): boolean => Math.abs(q.y - y) <= STOREY.apart;
  for (const out of [d, lo]) {
    for (const turn of ELSEWHERE) {
      const q = spot(yaw + turn, out);
      if (beside(q)) return q;
    }
  }
  return { x: around.x, y, z: around.z };
}

/** How far either side of a target's way a teleport `ahead` of it may land (radians). */
const AHEAD_SPREAD = 0.8;

/** Where a target is going: the way it moved last, else the way it faces (yaw 0 faces +z). */
function headingOf(g: Game, target: Entity): number | undefined {
  const t = g.ecs.c.transform.get(target);
  if (!t) return undefined;
  const [dx, dz] = [t.pos.x - t.prev.x, t.pos.z - t.prev.z];
  return Math.hypot(dx, dz) > 1e-3 ? Math.atan2(dx, dz) : t.yaw;
}

/** Moves a creature to a spot near its target (ahead of it, where it is going, when `ahead`), facing it, with no in-between frame. */
export function teleport(g: Game, id: Entity, range: readonly [number, number] = BOSS.teleport, ahead = false): void {
  const tr = g.ecs.c.transform.get(id)!;
  const tp = g.ecs.c.transform.get(targetOf(g, id))?.pos;
  if (!tp) return;
  const r = g.ecs.c.body.get(id)?.radius ?? 0.5;
  const to = groundNear(g, tp, range, r, g.ecs.c.fight.get(id)?.arena, ahead ? headingOf(g, targetOf(g, id)) : undefined);
  const from = { ...tr.pos };
  tr.pos = { x: to.x, y: g.world.ground(to.x, to.z, to.y), z: to.z };
  tr.prev = { ...tr.pos };
  tr.yaw = tr.prevYaw = yawOf(tp.x - to.x, tp.z - to.z);
  g.events.emit('Teleported', { entity: id, from, to: { ...tr.pos } });
}

/**
 * (2026-12-05) Where a teleport lands: within reach of the blow it runs into, as each one's tip has it ("beside you", "ahead of you"). It
 * landed `BOSS.teleport` off, 3.5 to 8 m, from which a grab or a cut after it could never reach (2026-12-25: every horror's; until the
 * rebalance only those recalibrated as they were modelled). One that runs into no blow of its own reach lands where a teleport does.
 */
export function landing(def: MoveDef, moves: Readonly<Record<string, MoveDef>>, r: number): readonly [number, number] {
  const next = def.then ? moves[def.then] : undefined;
  const h = next?.hit;
  if (!h) return BOSS.teleport;
  const far = h.reach + h.radius * 0.5 + (next.motion && next.motion.dir !== 'back' ? next.motion.distance : 0);
  return [Math.max(r + 0.6, far - 0.8), Math.max(r + 0.8, far)];
}

/** What a summoner calls up: its boss phase's summons (or its first phase with any), else its own list. */
export function summonsOf(g: Game, id: Entity): readonly string[] {
  const f = g.ecs.c.fight.get(id);
  const phases = f?.script.phases ?? [];
  return phases[f?.phase ?? 0]?.summons ?? phases.find((p) => p.summons)?.summons ?? defOf(g, id)?.behavior.summons ?? [];
}

/** The summoner's servants still standing. */
export const minionsOf = (g: Game, id: Entity): Entity[] =>
  [...g.ecs.c.minion].filter(([m, by]) => by === id && (g.ecs.c.health.get(m)?.hp ?? 0) > 0).map(([m]) => m);

/** The summons a boss fight has standing: its servants, not its decoys, which are illusions (round 100). */
export const summonsAlive = (g: Game, id: Entity): number => minionsOf(g, id).filter((m) => !g.ecs.c.phantom.get(m)?.decoy).length;

/** Calls up `what` beside its summoner (or `near`), already on the summoner's quarry. Undefined at the cap. */
export function summon(g: Game, by: Entity, what: string, near?: XZ, cap: number = BOSS.minions): Entity | undefined {
  if (minionsOf(g, by).length >= cap) return undefined;
  if (g.ecs.c.fight.has(by) && summonsAlive(g, by) >= BOSS.summonCap) return undefined; // a boss fight holds this many at most, from every source (round 100)
  const c = g.ecs.c;
  const at = near ?? c.transform.get(by)!.pos;
  const p = groundNear(g, at, BOSS.summonRing, 0.6, c.fight.get(by)?.arena);
  const quarry = targetOf(g, by);
  const qp = c.transform.get(quarry)?.pos ?? at;
  const e = spawnCreature(g, what, { ...p, yaw: yawOf(qp.x - p.x, qp.z - p.z) }, undefined, by);
  if (e === undefined) return undefined;
  c.minion.set(e, by);
  c.home.delete(e); // it does not go home: it goes with its summoner
  c.fight.delete(e); // a summoned boss fights as a servant, not a fight of its own
  c.combatant.get(e)!.bounty = 0;
  if (c.combatant.get(by)?.showcase) c.combatant.get(e)!.showcase = true;
  const br = c.brain.get(e);
  if (br && quarry !== by) Object.assign(br, { state: 'engage', target: quarry });
  c.fight.get(by)?.minions.push(e);
  g.events.emit('Summoned', { entity: e, by });
  return e;
}

function summonOne(g: Game, id: Entity): void {
  const list = summonsOf(g, id);
  const sig = g.ecs.c.fight.get(id)?.sig;
  if (!list.length || (sig && g.frame < (sig.calledAt ?? -Infinity) + BOSS.summonEvery)) return;
  if (summon(g, id, list[Math.floor(g.rng() * list.length)]) && sig) sig.calledAt = g.frame;
}

/** Whether a gaze reaches the investigator this frame: in range and in sight. */
function gazes(g: Game, id: Entity, range: number): boolean {
  if (g.cutscene || g.player.steady > 0) return false;
  const c = g.ecs.c;
  const me = c.transform.get(id)!.pos;
  const pp = c.transform.get(g.player.id)!.pos;
  if (planGap(g.world, me, pp) > range || c.actor.get(g.player.id)!.move === 'death') return false;
  const eye = { x: me.x, y: me.y + (c.body.get(id)?.aimHeight ?? 1.5), z: me.z };
  return hasLineOfSight(g.world, eye, playerEye(g));
}

/**
 * One frame of gazing: the buildup grows by one gaze's rate however many gaze at once (2026-12-11: a
 * pack of Yekubians each added its own and filled it in a breath); full, the mind reels and the
 * investigator staggers, but not within a stagger's respite, which a gaze's stagger gives like a blow's.
 */
function gazeBuild(g: Game, by: Entity): void {
  const r = g.reality;
  r.gaze = Math.min(1, r.gaze + BOSS.gazeRate);
  if (r.gaze < 1) return;
  r.gaze = 0;
  cried(g, g.ecs.c.actor.get(by)?.move, BOSS.gazeSanity);
  loseSanity(g, BOSS.gazeSanity);
  const a = g.ecs.c.actor.get(g.player.id)!;
  const po = g.ecs.c.poise.get(g.player.id);
  if (a.move !== 'death' && !((po?.grace ?? 0) > 0)) {
    startMove(a, 'stagger');
    if (po) po.grace = po.respite;
  }
  g.events.emit('GazeBurst', { sanity: BOSS.gazeSanity, by });
}

function poolUnder(g: Game, id: Entity, def: MoveDef): void {
  const pool = def.pool!;
  const tr = g.ecs.c.transform.get(id)!;
  const tp = g.ecs.c.transform.get(targetOf(g, id))?.pos;
  const ahead = { x: tr.pos.x + Math.sin(tr.yaw) * 4, y: tr.pos.y, z: tr.pos.z + Math.cos(tr.yaw) * 4 };
  const at = tp && planGap(g.world, tp, tr.pos) <= 14 ? tp : ahead;
  spawnPool(g, id, g.ecs.c.combatant.get(id)?.faction ?? 'enemy', at, pool);
}

export function specialSystem(g: Game): void {
  let gazer: Entity | null = null;
  for (const [id, a] of g.ecs.c.actor) {
    const def = moveDef(a);
    if (!def || a.frozen || isAbsent(g, id)) continue;
    const ef = def.effect;
    if (ef && a.frame === ef.window[0]) {
      if (ef.kind === 'teleport') {
        teleport(g, id, landing(def, a.moves, g.ecs.c.body.get(id)?.radius ?? 0.5), !!ef.ahead);
      }
      else if (ef.kind === 'summon') summonOne(g, id);
      else if (ef.kind === 'darkness') {
        g.reality.dark = BOSS.darkFrames;
        g.events.emit('Darkened', { by: id });
      }
    }
    if (ef?.kind === 'gaze' && gazer === null && inWindow(ef.window, a.frame) && id !== g.player.id && gazes(g, id, ef.range)) gazer = id;
    if (def.pool && a.frame === def.pool.frame) poolUnder(g, id, def);
  }
  if (gazer !== null) gazeBuild(g, gazer);
  else g.reality.gaze = Math.max(0, g.reality.gaze - BOSS.gazeDecay);
  if (g.reality.dark > 0) g.reality.dark--;
}
