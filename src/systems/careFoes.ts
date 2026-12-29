/**
 * Those who come for somebody in the investigator's care (2026-12-29; docs/IN_YOUR_CARE.md 2.3, 2.4; data/careFoes.ts). They are creatures of the
 * roster and fight as those do; what is told them here is who they are after. One at a time wants whoever is in care: he walks up to them, looks at
 * them and not at the investigator, and takes hold of them more than a second after he began to. What his hands do is done to their trouble
 * (careTrouble.ts) and to nothing else: there is no blow in it, so nothing in the fight had to learn an exception. Any blow that lands on him turns him
 * on whoever struck it, for six seconds. All the others want the investigator, and take turns with him as foes always do.
 *
 * Whoever has had enough stops, picks up his hat and goes home; nobody dies here, and there is nothing to be found on anybody. Whoever was beaten off
 * stays away, also when the investigator has fallen meanwhile. How many come, and when, is the scene's (careNight.ts). A brain asks `careMind` before
 * it thinks for itself: while nobody is in care, that is one look at an empty map. Pure: no Three.js, and no dice.
 */

import type { Entity } from '../core/ecs';
import { distXZ, yawOf, type V3, type XZ } from '../core/geom';
import type { MoveDef } from '../data/moves';
import { CARE } from '../data/care';
import { CARE_FOES } from '../data/careFoes';
import { SIM } from '../data/tuning';
import { startMove } from './actions';
import { careInDanger } from './care';
import { isAbsent, type Actor, type Brain, type Game, type Mover, type Transform } from './components';
import { spawnCreature } from './creatures';
import { rouse } from './perception';
import { unseen } from './placeFolk';
import { isPilot, standingPilots } from './seats';
import { walk } from './tactics';

/**
 * What one of them is at. `comes`: on his way from the town, or to them; `takes`: he bends down and takes hold; `rests`: he has let go and stands by for
 * a moment; `hauls`: he has them by the heels; `stands`: he waits, and looks on; `fights`: he is after the investigator, and his own mind has him;
 * `hat`: he has had enough, and picks up his hat; `goes`: home.
 */
export type Does = 'comes' | 'takes' | 'rests' | 'hauls' | 'stands' | 'fights' | 'hat' | 'goes';

export interface Comer {
  readonly e: Entity;
  readonly wave: string;
  readonly n: number; // which of his wave
  readonly home: XZ;
  readonly meek: boolean; // he strikes nobody
  readonly idle: boolean; // he only waits with the others, his hat on, until it is over
  does: Does;
  at: number; // steps he has been at it
  way: XZ[]; // the points he has still to come by
  turned: number; // steps he is still after whoever struck him
  spot?: XZ; // where he stands and waits
  after: number; // steps until he goes, each behind the other
  set?: number; // steps in which he turns to them, before he bends
  held?: { at: XZ; steps: number }; // where he has got no farther, and for how long
}

interface Company {
  comers: Map<Entity, Comer>;
  beaten: Set<string>;
  wants: boolean; // whether anybody may want them now (they sleep, and it is not their minute)
  at: XZ | null; // where whoever wants them stands to take hold
  face: number; // ...and how he is turned there
  near: XZ | null; // where they lie: what those who stand by look at, and keep off
  back: readonly XZ[]; // the way home over the planks
  astray?: (at: V3) => XZ[] | null; // the way back on to it for one who has been knocked off it
}

const companies = new WeakMap<Game, Company>();
const fresh = (): Company => ({ comers: new Map(), beaten: new Set(), wants: false, at: null, face: 0, near: null, back: [] });
const companyOf = (g: Game): Company => companies.get(g) ?? companies.set(g, fresh()).get(g)!;
const EMPTY: ReadonlyMap<Entity, Comer> = new Map();

export const comers = (g: Game): ReadonlyMap<Entity, Comer> => companies.get(g)?.comers ?? EMPTY;
/** Whether one of a wave has been beaten off, or sent home. */
export const isBeaten = (g: Game, wave: string, n: number): boolean => !!companies.get(g)?.beaten.has(`${wave}.${n}`);
/** Those of a wave who are still there for it. */
export const stillThere = (g: Game, wave: string): Comer[] => [...comers(g).values()].filter((x) => x.wave === wave && !x.idle && x.does !== 'hat' && x.does !== 'goes');

/** A new one in care: nobody has come for them yet. */
export function newCompany(g: Game): void {
  dismiss(g, true);
  companies.delete(g);
}

const turnTo = (x: Comer, does: Does): void => void ([x.does, x.at] = [does, 0]);

/** The move of his that a word names; its clip is in his model (render/models/), and there is no blow in it. */
const quiet = (frames: number): MoveDef => ({ frames });

/** One of them is there, `way` before him. */
export function comes(g: Game, id: string, wave: string, n: number, from: XZ, way: readonly XZ[], o: { meek?: boolean; idle?: boolean; spot?: XZ; hp?: number; home?: XZ } = {}): Comer | null {
  const to = way[0] ?? from;
  const e = spawnCreature(g, id, { x: from.x, z: from.z, yaw: yawOf(to.x - from.x, to.z - from.z) });
  if (e === undefined) return null;
  const c = g.ecs.c;
  const h = c.health.get(e)!;
  if (o.hp) [h.hp, h.max] = [o.hp, o.hp];
  h.floor = CARE_FOES.floor;
  c.combatant.get(e)!.bounty = 0;
  const { moves } = c.actor.get(e)!;
  c.actor.get(e)!.moves = { ...moves, [CARE_FOES.takes.move]: quiet(CARE_FOES.takes.frames), [CARE_FOES.hauls.move]: quiet(CARE_FOES.hauls.frames), [CARE_FOES.heaves.move]: quiet(CARE_FOES.heaves.frames), [CARE_FOES.hat.move]: quiet(CARE_FOES.hat.frames) };
  const x: Comer = { e, wave, n, home: { ...(o.home ?? { x: from.x, z: from.z }) }, meek: !!o.meek, idle: !!o.idle, does: 'comes', at: 0, way: way.map((p) => ({ ...p })), turned: 0, after: 0, ...(o.spot && { spot: o.spot }) };
  companyOf(g).comers.set(e, x);
  calm(c.brain.get(e)!);
  return x;
}

/** Where whoever wants them stands to take hold, while they can be wanted at all; null: nobody may now. */
export function wantedAt(g: Game, at: (XZ & { yaw: number }) | null): void {
  const co = companyOf(g);
  [co.at, co.face, co.wants] = [at, at?.yaw ?? 0, at !== null];
}

/** He is after nobody. */
function calm(br: Brain): void {
  Object.assign(br, { state: 'idle', target: null, aware: 0, lost: 0 });
}

/** Everybody goes home, one behind the other, `after` seconds from now; `now`: they are gone at once (nobody is there to see it, or a veil is before it). `hats`: those who had come close put theirs on first. */
export function dismiss(g: Game, now = false, after = 0, hats = false): void {
  let k = 0;
  for (const x of [...comers(g).values()]) {
    if (now) {
      g.ecs.despawn(x.e);
      companies.get(g)!.comers.delete(x.e);
    } else if (x.does !== 'goes' && x.does !== 'hat') {
      calm(g.ecs.c.brain.get(x.e)!);
      turnTo(x, hats && !x.idle ? 'hat' : 'goes');
      x.after = Math.round((after + k++ * CARE_FOES.follows) * SIM.hz);
    }
  }
}

/** One of them has had enough of it, or has been told something that sends him home. */
export function sendHome(g: Game, x: Comer): void {
  if (x.does === 'hat' || x.does === 'goes') return;
  const c = g.ecs.c;
  companyOf(g).beaten.add(`${x.wave}.${x.n}`);
  if (g.care?.wanter === x.e) delete g.care.wanter;
  c.combatant.delete(x.e); // (nobody's foe any more: no blade, no lock and no bar has anything to do with him)
  c.npc.delete(x.e);
  for (const lock of [g.lock, g.coop?.lock]) if (lock?.target === x.e) lock.target = null;
  calm(c.brain.get(x.e)!);
  x.after = 0;
  turnTo(x, 'hat');
}

/** They have hold of them and let go: a hand was held out, or one of them was struck. */
export function letGo(g: Game): void {
  for (const x of comers(g).values()) if (x.does === 'hauls' || x.does === 'takes') turnTo(x, 'rests');
}

/** Those who only waited turn and go home: there is nothing to wait for any more. */
export function othersGo(g: Game): void {
  let k = 0;
  for (const x of comers(g).values()) {
    if (!x.idle || x.does === 'goes') continue;
    turnTo(x, 'goes');
    x.after = Math.round(k++ * CARE_FOES.follows * SIM.hz);
  }
}

/** One who has them by the heels. */
export const hauls = (x: Comer): void => (x.does === 'hauls' ? undefined : turnTo(x, 'hauls'));

/** Listens for the blow that turns one of them (game.ts). */
export function registerCareFoes(g: Game): void {
  g.events.on('Hit', ({ attacker, target, outcome }) => {
    const x = comers(g).get(target);
    if (!x || outcome === 'dodged' || !isPilot(g, attacker)) return;
    if (x.does === 'hat' || x.does === 'goes') return; // (that is his affair, and changes nothing)
    x.turned = Math.round(CARE.drawnOff * SIM.hz);
    if (g.care?.wanter === x.e) delete g.care.wanter;
    if (x.meek || (g.ecs.c.health.get(target)?.hp ?? 0) <= CARE_FOES.floor) return;
    turnTo(x, 'fights');
    rouse(g, target, attacker);
  });
}

const speedOf = (x: Comer): number => (x.meek ? CARE_FOES.meek : CARE_FOES.walks);

/** He walks to `to`, round whoever stands in his way; true once he is there. */
function walksTo(g: Game, x: Comer, m: Mover, tr: Transform, to: XZ, speed: number, near = 0.25): boolean {
  const d = distXZ(tr.pos, to);
  if (d <= near) return true;
  let aim = to;
  for (const [id, b] of g.ecs.c.body) {
    const at = g.ecs.c.transform.get(id)?.pos;
    if (!at || id === x.e || id === g.care?.e || isAbsent(g, id)) continue;
    const [dx, dz] = [at.x - tr.pos.x, at.z - tr.pos.z];
    const [ux, uz] = [(to.x - tr.pos.x) / d, (to.z - tr.pos.z) / d];
    const along = dx * ux + dz * uz;
    const across = dz * ux - dx * uz;
    if (along < 0.05 || along > Math.min(d, CARE_FOES.round) || Math.abs(across) > b.radius + 0.4) continue;
    const side = across > 0 ? -1 : 1; // the side he has more room on
    aim = { x: tr.pos.x + ux * 0.6 - uz * side * CARE_FOES.berth, z: tr.pos.z + uz * 0.6 + ux * side * CARE_FOES.berth };
    break;
  }
  walk(m, tr.pos, aim, Math.min(speed, d / 0.12));
  return false;
}

/** Whether anybody can come between him and home, and see him gone: no. */
const outOfSight = (g: Game, at: V3): boolean => unseen(g, at, 1.8) || standingPilots(g).every((p) => distXZ(g.ecs.c.transform.get(p)!.pos, at) > CARE_FOES.gone);

/**
 * What one of them does now, before his own mind is asked (brain.ts). True: he has been told, and there is nothing left for it to decide.
 * In a talk, a scene or any other pause he stands where he is.
 */
export function careMind(g: Game, id: Entity, br: Brain, a: Actor, m: Mover, tr: Transform): boolean {
  const company = companies.get(g);
  const x = company?.comers.get(id);
  if (!company || !x) return false;
  if (x.does === 'fights') {
    const round = g.frame % 20 === 0 && standingPilots(g).every((p) => distXZ(g.ecs.c.transform.get(p)!.pos, tr.pos) > CARE_FOES.fetch) ? company.astray?.(tr.pos) : null;
    if (!round) return careInDanger(g) || br.state === 'engage' ? false : true;
    calm(br);
    turnTo(x, 'comes');
    x.way = [...round];
  }
  if (g.cutscene || a.frozen || (a.move !== null && a.move !== CARE_FOES.takes.move && a.move !== CARE_FOES.hauls.move && a.move !== CARE_FOES.heaves.move && a.move !== CARE_FOES.hat.move)) return true; // (struck: he reels first)
  x.at++;
  if (x.at % 20 === 0 && x.way.length < 3 && x.does !== 'hauls' && x.does !== 'takes') { // (he has been knocked off the planks, and walks round and up again)
    const round = company.astray?.(tr.pos);
    if (round) x.way = [...round, ...(x.does === 'goes' ? [{ ...x.home }] : [])];
  }
  if (g.care?.wanter !== id && x.does !== 'hauls' && br.state !== 'idle') calm(br); // (the others of his kind call to him in vain)
  if (x.does === 'hat') {
    if (x.at <= x.after) return true;
    if (a.move === null && x.at < x.after + 12) startMove(a, CARE_FOES.hat.move);
    if (x.at > x.after + CARE_FOES.hat.frames + 6) [x.does, x.at, x.after] = ['goes', 0, 0];
    return true;
  }
  if (x.does === 'goes') {
    if (x.at <= x.after) return true;
    const back = [{ x: x.home.x, z: x.home.z }];
    if (!x.way.length || x.at === x.after + 1) x.way = [...company.back.filter((p) => ahead(tr.pos, p, x.home)), ...back];
    if (walksTo(g, x, m, tr, x.way[0]!, CARE_FOES.goes, 0.6) && x.way.length > 1) x.way.shift();
    return true;
  }
  if (!careInDanger(g)) {
    if (a.move !== null) [a.move, a.frame, x.at] = [null, 0, 0]; // (his hands are not on them while nothing moves about them)
    return true;
  }
  if (x.way.length) { // on his way from the town
    getsOn(g, x, tr);
    if (walksTo(g, x, m, tr, x.way[0]!, speedOf(x), 0.5)) x.way.shift();
    return true;
  }
  if (x.idle) {
    if (x.spot && walksTo(g, x, m, tr, x.spot, speedOf(x)) && company.at) m.face = yawOf(company.at.x - tr.pos.x, company.at.z - tr.pos.z);
    x.does = 'stands';
    return true;
  }
  const wants = g.care?.wanter === id;
  if (!wants && x.does !== 'hauls') {
    if (x.meek || g.care!.minute !== null) { // he stands by, and looks on
      if (x.does === 'takes') a.move = null;
      if (x.does !== 'stands') turnTo(x, 'stands');
      stand(company, x, m, tr);
      return true;
    }
    turnTo(x, 'fights');
    rouse(g, id, nearest(g, tr.pos));
    return true;
  }
  br.state = 'engage'; // (a foe like any other to whoever looks for one: the lock, the bots, the way they keep back from it)
  br.target = g.care!.e;
  const at = company.at;
  if (x.does === 'hauls') return true; // (where he stands is the scene's)
  if (!at) {
    stand(company, x, m, tr);
    return true;
  }
  if (x.does === 'takes') {
    m.face = company.face;
    if (x.at >= CARE_FOES.takes.frames) turnTo(x, 'rests');
    return true;
  }
  if (x.does === 'rests' && x.at < CARE_FOES.again * SIM.hz) {
    m.face = company.face;
    return true;
  }
  if (!walksTo(g, x, m, tr, at, speedOf(x), x.set ? 0.45 : 0.12) && !(x.set === undefined && distXZ(tr.pos, at) < 0.4 && x.at % 60 === 59)) {
    if (x.does !== 'comes') turnTo(x, 'comes');
    delete x.set;
    return true;
  }
  m.face = company.face; // (he sets his feet beside them first: his hands go where the body is that they reach for)
  x.set = (x.set ?? 0) + 1;
  if (x.set < CARE_FOES.sets && Math.cos(tr.yaw - company.face) < 0.995) return true;
  delete x.set;
  turnTo(x, 'takes');
  startMove(a, CARE_FOES.takes.move);
  return true;
}

/** A stone, a crate, one of the townspeople: he is held up on his way. When nobody can see it he is past it. */
function getsOn(g: Game, x: Comer, tr: Transform): void {
  if (!x.held || distXZ(x.held.at, tr.pos) > 0.6) x.held = { at: { x: tr.pos.x, z: tr.pos.z }, steps: 0 };
  else if (++x.held.steps >= CARE_FOES.stuck * SIM.hz && x.held.steps % 30 === 0) {
    const next = x.way[0]!;
    const to = { x: next.x, y: g.world.ground(next.x, next.z), z: next.z };
    if (!unseen(g, tr.pos, 1.8) || !unseen(g, to, 1.8)) return;
    [tr.pos, tr.prev] = [to, { ...to }];
    delete x.held;
  }
}

/** Whether a point of the way home still lies before him. */
const ahead = (at: XZ, p: XZ, home: XZ): boolean => distXZ(p, home) < distXZ(at, home) - 0.5;

/** The way home over the planks, for everybody. */
export function wayHome(g: Game, way: readonly XZ[]): void {
  companyOf(g).back = [...way];
}

/** Where somebody who has got off the way (over the edge, on to the sand) has to go to be on it again; null where he is on it. */
export function astray(g: Game, round: (at: V3) => XZ[] | null): void {
  companyOf(g).astray = round;
}

/** He stands off a little, and looks at them. */
function stand(company: Company, x: Comer, m: Mover, tr: Transform): void {
  const at = company.near;
  if (!at) return;
  const d = distXZ(tr.pos, at);
  m.face = yawOf(at.x - tr.pos.x, at.z - tr.pos.z);
  if (d < CARE_FOES.stands - 0.3) {
    walk(m, tr.pos, at, speedOf(x) * 0.45, true); // (a step back, his face to them)
    m.face = yawOf(at.x - tr.pos.x, at.z - tr.pos.z);
  } else if (d > CARE_FOES.stands + 2.5) walk(m, tr.pos, at, speedOf(x));
}

/** Where they lie: what those who stand by look at, and keep off. */
export function lookAt(g: Game, at: XZ | null): void {
  companyOf(g).near = at;
}

/** The pilot nearest to a place. */
function nearest(g: Game, at: XZ): Entity {
  const all = standingPilots(g);
  let best = all[0] ?? g.player.id;
  for (const p of all) if (distXZ(g.ecs.c.transform.get(p)!.pos, at) < distXZ(g.ecs.c.transform.get(best)!.pos, at)) best = p;
  return best;
}

/** Whether his hands close on them at this step: once for every time he bends down. */
export const takesHold = (x: Comer): boolean => x.does === 'takes' && x.at === CARE_FOES.takes.blow;

/** One step of all of them together, after the blows: who has had enough, who is no longer turned, which one wants them, and who is out of sight. */
export function careFoesStep(g: Game): void {
  const company = companies.get(g);
  if (!company?.comers.size) return;
  const c = g.ecs.c;
  const care = g.care;
  for (const x of [...company.comers.values()]) {
    if (!c.transform.has(x.e)) {
      company.comers.delete(x.e);
      continue;
    }
    const at = c.transform.get(x.e)!.pos;
    if (x.does === 'goes' && x.at > x.after) {
      if (g.frame % 15 === 0 && (distXZ(at, x.home) < 1.2 || outOfSight(g, at))) {
        g.ecs.despawn(x.e);
        company.comers.delete(x.e);
      }
      continue;
    }
    if (x.does === 'hat' || x.does === 'goes') continue;
    if (!care?.over && (c.health.get(x.e)?.hp ?? 0) <= CARE_FOES.floor) {
      sendHome(g, x);
      continue;
    }
    if (x.turned > 0 && careInDanger(g)) x.turned--;
    if (x.does === 'fights' && careInDanger(g)) {
      const br = c.brain.get(x.e)!;
      if (g.care!.minute !== null) { // (it has come to that: nobody has anything against him in it)
        calm(br);
        turnTo(x, 'stands');
      } else if (br.state !== 'engage' || br.target === null || !isPilot(g, br.target)) rouse(g, x.e, nearest(g, at));
      br.lost = 0;
    }
  }
  if (!care || care.over || !careInDanger(g) || care.minute !== null) return;
  const now = care.wanter !== undefined ? company.comers.get(care.wanter) : undefined;
  if (now && now.turned <= 0 && now.does !== 'hat' && now.does !== 'goes') return;
  delete care.wanter;
  const near = company.near;
  if (!near) return;
  let next: Comer | undefined;
  for (const x of company.comers.values()) {
    if (x.idle || x.turned > 0 || x.does === 'hat' || x.does === 'goes' || x.way.length) continue;
    if (!next || distXZ(c.transform.get(x.e)!.pos, near) < distXZ(c.transform.get(next.e)!.pos, near)) next = x;
  }
  if (!next || !company.wants) return;
  care.wanter = next.e;
  turnTo(next, 'comes');
}
