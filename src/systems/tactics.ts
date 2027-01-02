/**
 * How a creature fights once it hunts (spec §3C; playtest round 8). Only a few close in on the
 * investigator at once (AI.tokens, the nearest; one holding its place keeps it unless another is
 * much nearer): the rest keep off beyond their reach, circling and waiting their turn, so a crowd
 * comes on in waves rather than all together. A hunter keeps its preferred range (approach, back
 * off, circle) and strikes from its attacks when its cooldown allows, and sooner into an opening —
 * the investigator swallowing a dose, recovering from a blow, staggered; a quick one (strafe ≥ 0.8)
 * falls back after its blow. A standard enemy with blows of its own (2026-12-02, foeChoice.ts) never
 * strikes the same blow twice running, and strikes from afar in its turn, even where it waits.
 * Hunters keep apart, and one that pushes without getting anywhere
 * steps aside a moment to get round what blocks it. A boss holds its ring (bossArena.ts): it gives
 * little ground, backs off only from close by, slowly, and circles at its rim.
 */

import type { Entity } from '../core/ecs';
import { distXZ, yawOf, type XZ } from '../core/geom';
import type { BrainDef } from '../data/archetypes';
import { AI, BOSS, RANK, SEA_BOSSES, SIM } from '../data/tuning';
import { ATTACKS } from '../data/attacks';
import { PUNISH, bandOf } from '../data/bossPunish';
import { moveDef, startMove } from './actions';
import { answersDose, outOfPatience } from './bossAnswers';
import { holdFor } from './heldBlows';
import { evade, holdInside, rimGap } from './bossArena';
import { isAbsent, type ArenaCircle, type Brain, type Game, type Mover, type Transform } from './components';
import { seaPartnerBusy, seaStruck } from './seaBosses';
import { chooseAttack, remember, type Situation } from './attackChoice';
import { afarFits, chooseOwn, isAfar, keepsOff } from './foeChoice';
import { mayReach, reaches, takesHold, withoutGrabs } from './grabTurns';
import { hasLineOfSight } from '../world/colliders';
import { isPilot, standingPilots } from './seats';
import { fightDistance, hasMet } from './solid';

export { chooseAttack } from './attackChoice';

/** Whether a blow of its own would reach were it nearer: one falls short from `d` (a follow-up's none: it is only ever chained). */
export const reachesNearer = (def: BrainDef, d: number): boolean => def.attacks.some((a) => a.range[1] > 0 && a.range[1] < d);

export function walk(m: Mover, from: XZ, to: XZ, speed: number, away = false): void {
  const dx = (to.x - from.x) * (away ? -1 : 1);
  const dz = (to.z - from.z) * (away ? -1 : 1);
  const d = Math.hypot(dx, dz);
  if (d < 1e-6) return;
  m.vx = (dx / d) * speed;
  m.vz = (dz / d) * speed;
  if (!away) m.face = yawOf(dx, dz);
}

/** Sidesteps around `to` while facing it. */
export function circle(m: Mover, from: XZ, to: XZ, speed: number, dir: 1 | -1): void {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const d = Math.hypot(dx, dz);
  if (d < 1e-6) return;
  m.vx = (-dz / d) * speed * dir;
  m.vz = (dx / d) * speed * dir;
}

/** Whether the investigator is open to a blow: swallowing a dose, recovering from their own, staggered. */
export function opening(g: Game, who: Entity = g.player.id): boolean {
  const a = g.ecs.c.actor.get(who);
  const def = a && moveDef(a);
  if (!a || !def) return false;
  if (a.move === 'drink' || a.move === 'inject' || a.move === 'stagger' || a.move === 'guardBreak' || a.move === 'parried') return true;
  return (def.hit !== undefined && a.frame >= def.hit.window[1]) || (def.shot !== undefined && a.frame > def.shot.frame);
}

/** Hands the few closing-in places to the investigator's hunters nearest them (and, apart, a companion's: coop.ts); those that work from afar need none. */
export function assignTokens(g: Game): void {
  for (const br of g.ecs.c.brain.values()) [br.held, br.token] = [br.token === true, false];
  for (const who of standingPilots(g)) tokensFor(g, who);
}

function tokensFor(g: Game, who: Entity): void {
  const c = g.ecs.c;
  const pp = c.transform.get(who)?.pos;
  const hunters: { br: Brain; key: number; servant: boolean }[] = [];
  const all: Brain[] = [];
  for (const [id, br] of c.brain) {
    const held = br.held === true;
    const p = br.def.params;
    if (!pp || br.state !== 'engage' || br.target !== who || c.fight.has(id)) continue;
    all.push(br);
    if (!p.mobile || p.range[1] > AI.wait || isAbsent(g, id)) continue;
    hunters.push({ br, key: distXZ(c.transform.get(id)!.pos, pp) - (held ? 1.5 : 0), servant: c.minion.has(id) });
  }
  for (const br of all) br.company = all.length;
  hunters.sort((a, b) => a.key - b.key);
  let servants = 0; // a boss's summons share one place between them (round 46)
  let given = 0;
  for (const h of hunters) {
    if (given >= AI.tokens) break;
    if (h.servant && servants++ >= 1) continue;
    h.br.token = true;
    given++;
  }
}

/** Hunters keep a little room between them: a push away from any too near. */
export function keepApart(g: Game, id: Entity, pos: XZ, m: Mover, speed: number): void {
  const c = g.ecs.c;
  const r = c.body.get(id)?.radius ?? 0.5;
  let [px, pz] = [0, 0];
  for (const o of c.brain.keys()) {
    if (o === id || isAbsent(g, o)) continue;
    const q = c.transform.get(o)!.pos;
    const [dx, dz] = [pos.x - q.x, pos.z - q.z];
    const want = r + (c.body.get(o)?.radius ?? 0.5) + AI.space;
    const d = Math.hypot(dx, dz);
    if (d >= want || d < 1e-4) continue;
    const k = (want - d) / want;
    [px, pz] = [px + (dx / d) * k, pz + (dz / d) * k];
  }
  [m.vx, m.vz] = [m.vx + px * speed, m.vz + pz * speed];
}

/** A hunter pushing without getting anywhere steps aside a moment (a quarter turn from its push), to get round what blocks it. */
export function unstick(g: Game, br: Brain, tr: Transform, m: Mover): void {
  const want = Math.hypot(m.vx, m.vz);
  if (br.detour) {
    const s = Math.sign(br.detour);
    [m.vx, m.vz] = [-m.vz * s, m.vx * s];
    br.detour -= s;
    return;
  }
  const moved = Math.hypot(tr.pos.x - tr.prev.x, tr.pos.z - tr.prev.z) * SIM.hz;
  br.stuck = want > 0.5 && moved < want * 0.25 ? (br.stuck ?? 0) + 1 : 0;
  if (br.stuck < AI.stuck * SIM.hz) return;
  br.stuck = 0;
  br.detour = Math.round(AI.detour * SIM.hz) * (g.rng() < 0.5 ? 1 : -1);
}

/** One step of the hunt for `target` (the creature is free: no move under way). */
/** When the last ranged blow at the investigator by a foe not in an arena is over (the next may begin a breath after): they shoot in turn, never two at once (round 45; a gaze too, 2026-12-11: a pack's gazes overlapped and staggered again and again). */
const volleyFree = new WeakMap<Game, number>();
/** A shot, a standard enemy's own cry (2026-12-02), or an open-world foe's gaze: a horror's decoy or servant gazes as its horror does, unwaiting (2026-12-11: the Black Man's decoys held back their regard, and his fight ran past its band). */
const isRanged = (g: Game, id: Entity, attack: string): boolean => {
  const a = ATTACKS[attack as keyof typeof ATTACKS];
  return a?.kind === 'ranged' || isAfar(attack) || (a !== undefined && 'effect' in a && a.effect === 'gaze' && !g.ecs.c.minion.has(id));
};
function volleyBusy(g: Game, id: Entity): boolean {
  for (const [o, a] of g.ecs.c.actor) if (o !== id && a.move !== null && isRanged(g, o, a.move) && isPilot(g, g.ecs.c.brain.get(o)?.target) && !g.ecs.c.fight.has(o)) return true;
  return g.frame < (volleyFree.get(g) ?? 0);
}

/** Whether a creature has rested from its last blow from afar long enough to loose another (`AI.rangedGap`): its hands need no such rest. */
const loosed = (g: Game, br: Brain): boolean => g.frame >= (br.loosens ?? 0);

/**
 * When the next blow from afar of one that closes in to strike may begin (2026-12-02, Phase 3): a pack that also closes in keeps its own long
 * breath, `RANK.afarGap`, between its blows from afar, apart from the turns every ranged blow takes (`volleyFree`), so that it does not hold
 * back a caster or a mind-thief that works from where it stands.
 */
const packFree = new WeakMap<Game, number>();
const closesIn = (br: Brain): boolean => br.def.params.range[1] <= AI.wait;
const packBusy = (g: Game, br: Brain): boolean => closesIn(br) && g.frame < (packFree.get(g) ?? 0);

/** Whether a standard enemy's blow from afar at the investigator may begin now by every clock it keeps: its own wait, its rest from the last it loosed, the turns all of them take, and its pack's long breath. */
const inTurn = (g: Game, id: Entity, br: Brain): boolean => br.cooldown === 0 && loosed(g, br) && !volleyBusy(g, id) && !packBusy(g, br);

/** A horror's wait between blows in its arena: its band's gap (data/bossPunish.ts), else `BOSS.gap`, never under its own pace. */
const gapFor = (own: readonly [number, number], boss: string | undefined): [number, number] => {
  const gap = (boss && bandOf(boss) && PUNISH[bandOf(boss)!].gap) || BOSS.gap;
  return [Math.max(own[0], gap[0]), Math.max(own[1], gap[1])];
};

/** Whether nothing stands between a creature's chest and its quarry's. */
function clearLine(g: Game, id: Entity, target: Entity): boolean {
  const c = g.ecs.c;
  const [from, to] = [c.transform.get(id)!.pos, c.transform.get(target)!.pos];
  const eye = (p: { x: number; y: number; z: number }, e: Entity) => ({ x: p.x, y: p.y + Math.min(c.body.get(e)?.aimHeight ?? 1.2, 4), z: p.z });
  return hasLineOfSight(g.world, eye(from, id), eye(to, target));
}

/** What a horror in its fight sees as it chooses its blow (round 107, attackChoice.ts). */
function situation(g: Game, id: Entity, br: Brain, target: Entity): Situation {
  const move = g.ecs.c.actor.get(target)?.move;
  return { recent: br.recent ?? [], usedAt: br.usedAt ?? {}, now: g.frame, hidden: !clearLine(g, id, target), healing: move === 'drink' || move === 'inject', learnt: br.learnt };
}

/**
 * The blow of a standard enemy with blows of its own (2026-12-02, foeChoice.ts): one from afar only in its turn (never into an opening, never
 * while another's at the investigator is under way or a breath behind it, nor, for one that closes in, within its pack's long breath) and with a
 * clear line; `apart`: it waits out of reach, and strikes nothing else.
 */
function ownBlow(g: Game, id: Entity, br: Brain, def: BrainDef, target: Entity, d: number, apart: boolean): string | null {
  const shoot = (): boolean => (!isPilot(g, target) || inTurn(g, id, br)) && clearLine(g, id, target);
  return chooseOwn(def, d, g.rng, def.params.mobile, { last: br.recent?.[0], only: apart, spared: def !== br.def, shoot });
}

/**
 * Whether one that keeps its distance has a blow from afar for where it stands, and only the clocks hold it back (2026-12-26: it counted as ready
 * for its hands alone, and walked in at the investigator between one shot and the next). It holds its ring; with something in the way of its shot it
 * does not, but comes on till it has a clear line.
 */
const bidesAfar = (g: Game, id: Entity, br: Brain, target: Entity, d: number): boolean =>
  isPilot(g, target) && keepsOff(br.def) && afarFits(br.def, d) && !inTurn(g, id, br) && clearLine(g, id, target);

export function fight(g: Game, id: Entity, br: Brain, m: Mover, target: Entity, arena: ArenaCircle | undefined): void {
  const c = g.ecs.c;
  const p = br.def.params;
  const tr = c.transform.get(id)!;
  const pos = tr.pos;
  const tp = c.transform.get(target)!.pos;
  const d = arena ? fightDistance(g, id, target) : distXZ(pos, tp); // (2026-12-31: a horror's parts are solid: from its skin, where they keep him further off than its circle)
  const h = c.health.get(id)!;
  const fleeing = h.hp < h.max * p.flee;
  if (evade(g, id, br)) return;
  const waiting = !arena && isPilot(g, target) && !br.token && p.mobile && p.range[1] <= AI.wait;
  const servant = c.minion.has(id);
  const pressed = !servant && c.dread.get(id)?.tier === 'lesser' && (RANK.tempers as readonly string[]).includes(br.def.archetype);
  const many = Math.min(br.company ?? 1, AI.company.length);
  const pace = servant || arena || !isPilot(g, target) || (many === 1 && !pressed) ? 1 : AI.company[many - 1];
  const [lo, hi] = (servant
    ? [Math.max(p.cooldown[0] * 1.4, BOSS.servantGap[0]), Math.max(p.cooldown[1] * 1.4, BOSS.servantGap[1])]
    : pressed
      ? RANK.cooldown
      : arena
        ? gapFor(p.cooldown, c.fight.get(id)?.id)
        : p.cooldown).map((w) => Math.round(w * pace)); // (round 46; a lesser hunter's own wait is RANK)
  const punish = pressed ? RANK.punish : AI.punish;
  const into = (pressed || !arena) && isPilot(g, target) && br.cooldown <= hi * (1 - punish) && opening(g, target);
  const seaWaiting = seaPartnerBusy(g, id, target);
  const answering = !!arena && !servant && (outOfPatience(g, id) || answersDose(g, id, target)); // greed ends a horror's wait (data/bossAnswers.ts)
  const ready = (br.cooldown === 0 || into || answering) && !seaWaiting;
  let [dart, held] = [false, false];
  const apart = waiting && d > p.range[1] + 1; // one waiting its turn strikes only what comes to it...
  const own = !!br.def.own && !arena;
  const def = mayReach(g, br, target) ? br.def : withoutGrabs(br.def); // (2027-01-02: a grab comes seldom, whoever they are: grabTurns.ts)
  if (ready && (!apart || own)) { // ...or, with blows of its own, from afar where it waits (2026-12-02)
    let attack = own ? ownBlow(g, id, br, def, target, d, apart) : chooseAttack(def, d, g.rng, p.mobile, arena && { ...situation(g, id, br, target), answering });
    const shooting = attack !== null && isRanged(g, id, attack) && !arena && isPilot(g, target);
    if (shooting && (br.cooldown > 0 || !loosed(g, br) || volleyBusy(g, id) || (own && packBusy(g, br)))) [attack, held] = [null, true]; // a ranged blow is never struck into an opening, and waits its turn behind another's
    else if (own && !attack) held = bidesAfar(g, id, br, target, d);
    if (attack) {
      startMove(c.actor.get(id)!, attack);
      if (takesHold(attack)) reaches(g, id, target);
      Object.assign(br, remember(br.recent, br.usedAt, attack, g.frame));
      if (arena) seaStruck(g, id);
      const f = c.fight.get(id);
      if (f) {
        f.pressed = 0;
        const actor = c.actor.get(id)!;
        actor.held = holdFor(f.id, actor.moves, attack, g.rng);
      }
      br.cooldown = lo + Math.floor(g.rng() * (hi - lo + 1));
      if (shooting) {
        const a = ATTACKS[attack as keyof typeof ATTACKS];
        const over = g.frame + a.windup + a.active + a.recovery;
        br.loosens = over + AI.rangedGap; // (2026-12-25: it held back every blow, and whoever closed in on one that had just loosed felled it before it might raise a hand)
        volleyFree.set(g, over + AI.volleyGap);
        if (own && closesIn(br)) packFree.set(g, over + RANK.afarGap); // (2026-12-02, Phase 3: the pack's long breath, its own clock)
      }
      if (!arena && p.strafe >= 0.8) br.fallBack = Math.round(AI.fallBack * SIM.hz);
      return;
    }
    // Ready, and its blows reach only nearer than it keeps: it darts in to strike (round 19: a skirmisher
    // whose blows all fell short of the ring it holds, the Innsmouth hybrid or Brown Jenkin, never struck).
    dart = !waiting && !held && !fleeing && reachesNearer(def, d);
  }
  if (!p.mobile) return;
  if (arena) {
    if (seaWaiting) { // the waiting sea god yields a lane instead of body-shoving the investigator into its partner's blow
      const lane = (c.body.get(id)?.radius ?? 0.5) + (c.body.get(target)?.radius ?? 0.4) + SEA_BOSSES.clearance;
      if (d < lane && rimGap(arena, pos) >= BOSS.rim + 2) walk(m, pos, tp, br.speed * 0.6, true);
      else circle(m, pos, tp, br.speed * 0.5, br.strafe);
      holdInside(arena, pos, m, br.speed);
      return;
    }
    if (br.cooldown > hi && !fleeing && d <= p.range[1]) return void holdInside(arena, pos, m, br.speed); // held back longer than its own wait, it holds its ground: an opening to close in and punish
    const [near, far] = fleeing ? [Math.min(p.range[1], 5), p.range[1] + 1] : [Math.min(p.range[0], 4), p.range[1]];
    const cornered = rimGap(arena, pos) < BOSS.rim + 2;
    const close = distXZ(pos, tp) < near; // (by its middle: one that what it holds out before it keeps off already need not draw back from him as well, out of reach of its own blows, 2027-01-02)
    if ((d > far || dart) && !hasMet(g, id)) walk(m, pos, tp, br.speed);
    else if (close && !cornered) walk(m, pos, tp, br.speed * 0.6, true);
    else if (p.strafe > 0 || (close && cornered)) {
      if (g.rng() < 0.01) br.strafe = br.strafe === 1 ? -1 : 1;
      circle(m, pos, tp, br.speed * Math.max(p.strafe, 0.5), br.strafe);
    }
    holdInside(arena, pos, m, br.speed);
    return;
  }
  let [near, far] = fleeing ? [p.range[1], p.range[1] + 4] : [p.range[0], p.range[1]];
  if (waiting) {
    const ring = Math.max(p.range[1] + 2, AI.wait);
    [near, far] = [ring - 1, ring + 1.5];
  }
  if (br.fallBack) {
    br.fallBack--;
    walk(m, pos, tp, br.speed * 0.8, true);
  } else if (d > far || dart) walk(m, pos, tp, br.speed * (waiting ? 0.7 : 1));
  else if (d < near) walk(m, pos, tp, br.speed * (waiting ? 0.6 : 1), true);
  else if (p.strafe > 0 || waiting) {
    if (g.rng() < 0.01) br.strafe = br.strafe === 1 ? -1 : 1;
    circle(m, pos, tp, br.speed * Math.max(p.strafe, 0.45), br.strafe);
  }
  keepApart(g, id, pos, m, br.speed);
  unstick(g, br, tr, m);
}
