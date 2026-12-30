/**
 * Somebody in the investigator's care (2026-12-29; docs/IN_YOUR_CARE.md 2; data/careFolk/, data/care.ts). `g.care` is whoever it is, taken over
 * from wherever they stand, and it begins with a held answer (`Reply.cares`, systems/answers.ts) and with nothing else: while it is unset not a
 * line of this runs. One at a time.
 *
 * The author's rule stands over all of it: nobody is lost somewhere in the background. So there is one question, `careAwake`, and everybody
 * asks it before anything about them moves: their trouble, what comes for them, their own feet. It is no in a talk, a menu, a scene, the saddle,
 * a fall, a horror's fight, while he lies dead and wherever he is of no use to them; then they stand where they are and go on by themselves as
 * soon as it is over. And they are asleep once he is forty metres off, in another land, up from a fall or just loaded: then nothing wakes them
 * but a word or a hand (`wakeCare`), and never his coming near alone. Asleep is a pause and never a sentence: an hour or a week changes nothing.
 *
 * Which halt was reached is kept (data/outsideKeys.ts `careKey`), and no more: a load has them sit there, well. How they walk is
 * systems/careWalk.ts, what is written of them systems/careLedger.ts, and their trouble comes from whoever builds it: this file only sets it to
 * rights at a halt. Pure: no Three.js, and no dice.
 */

import type { Entity } from '../core/ecs';
import { distXZ, type V3, type XZ } from '../core/geom';
import { story, t } from '../core/i18n';
import type { Place } from '../data/arena';
import { CARE } from '../data/care';
import { careOf, CARES } from '../data/careFolk';
import type { Care, CareId, LostHow } from '../data/careFolk/types';
import { CARE_WALK } from '../data/careWalk';
import { npcDef } from '../data/npcs';
import { careKey } from '../data/outsideKeys';
import { engagedFights } from './bossFight';
import { careFoe, clearWay, newGait, setCare, spotAt, stepCare, type Stand } from './careWalk';
import { careAsked, careOpen } from './careKept';
import { closeCare, haltReached, openCare } from './careLedger';
import { interactable } from './checkpoints';
import { isSheltered, type CareState, type Game } from './components';
import type { CareChange } from './gameEvents';
import { npcEntity, npcPlace } from './npcs';
import { hushed } from './careHush';
import { bringFolk, seatAgain, unseen } from './placeFolk';
import { asSeat, standingPilots } from './seats';
import type { FightAction } from './signatures';

export { careOpen, spotAt };

/** What only this file has to remember of the game's own hour with them; none of it is kept in a save. */
interface Side {
  heard: XZ | null; // where he fell, if they heard it
  fell: boolean; // he has got up again after it, and they have not said so yet
  calls: number; // times they have called on this stretch
  called: boolean; // they have, since he went
  behind: boolean; // they have said that they are coming, since he ran ahead
  sat: number; // seconds they have sat at this halt
  seat: Stand | null; // where they are to sit
  stay: boolean; // they are on their way to their last halt by themselves: there, as soon as nobody can see them go or come
  rose: boolean; // they get up of themselves when he goes on
  point: number; // one who leads: the next point of his way
  waits: boolean; // ...and whether he stands and waits for whoever has fallen behind
}

const sides = new WeakMap<Game, Side>();
const fresh = (): Side => ({ heard: null, fell: false, calls: 0, called: false, behind: false, sat: 0, seat: null, stay: false, rose: true, point: 0, waits: false });
const sideOf = (g: Game): Side => sides.get(g) ?? sides.set(g, fresh()).get(g)!;

const defOf = (care: CareState): Care => careOf(care.id)!;
const host = (g: Game): Entity => g.coop?.host.id ?? g.player.id;
const posOf = (g: Game, e: Entity): V3 => g.ecs.c.transform.get(e)!.pos;

/** Whether `e` is in the investigator's care now, and so moved by nobody but this. */
export const inCare = (g: Game, e: Entity): boolean => g.care?.e === e;

/** How far the nearer of the two at the screen is from them. */
export function careFar(g: Game): number {
  const care = g.care;
  if (!care || !g.ecs.c.transform.has(care.e)) return Infinity;
  const at = posOf(g, care.e);
  const one = distXZ(posOf(g, host(g)), at);
  const mate = g.coop && g.coop.downed <= 0 && g.coop.away <= 0 && !g.coop.aboard ? distXZ(posOf(g, g.coop.seat.id), at) : Infinity;
  return Math.min(one, mate);
}

/** How far he may go before it is a pause: one who leads may be farther before him. */
const sleepsAt = (def: Care): number => (def.mode === 'leads' ? CARE.ahead : CARE.sleeps);

export type Still = 'over' | 'asleep' | 'far' | 'dead' | 'ending' | 'scene' | 'talk' | 'saddle' | 'fall' | 'gate' | 'door' | 'stolen' | 'horror';

/** Why nothing about them moves now, in a word; null when they are awake, or when there is nobody. */
export function careStill(g: Game): Still | null {
  const care = g.care;
  if (!care) return null;
  if (care.over) return 'over';
  const p = g.coop?.host ?? g.player;
  if ((g.ecs.c.health.get(p.id)?.hp ?? 0) <= 0 || g.ecs.c.actor.get(p.id)?.move === 'death' || p.rising) return 'dead';
  if (g.overworld?.ending) return 'ending';
  if (care.asleep) return 'asleep';
  if (g.cutscene) return 'scene';
  if (g.sheltered || p.listening !== null) return 'talk';
  if (p.mount.active) return 'saddle';
  if (p.falling) return 'fall';
  if (p.gatePass || p.fogPass) return 'gate';
  if (p.knock) return 'door';
  if (g.reality.stolen > 0) return 'stolen';
  if (engagedFights(g).length) return 'horror';
  return careFar(g) > sleepsAt(defOf(care)) ? 'far' : null;
}

/**
 * The one question before anything about them moves: whether somebody is in his care, and he is there, awake, on his own feet and free to do
 * something for them. (A page, the map, the journal and the pause stop the whole simulation, and so this with it.)
 */
export const careAwake = (g: Game): boolean => !!g.care && careStill(g) === null;

/** Whether their trouble may grow now, and what comes for them may move: awake, and not in the peace of the moment after he has come or risen, in which he himself cannot be touched. */
export const careInDanger = (g: Game): boolean => careAwake(g) && !isSheltered(g);

function say(g: Game, change: CareChange, halt?: string): void {
  const care = g.care!;
  g.events.emit('Care', { id: care.id, change, at: { ...posOf(g, care.e) }, ...(halt && { halt }) });
}

const haltSpot = (care: CareState): Stand | undefined => spotAt(defOf(care).halts[care.halt]!.at);

/** They are well again. */
function well(g: Game, care: CareState): void {
  Object.assign(care, { trouble: 0, minute: null, spent: 0, hand: 0, how: 'near' as LostHow, turned: 0 });
  delete care.wanter;
  delete care.drawn;
  Object.assign(sideOf(g), { calls: 0, called: false, behind: false });
}

/** They sit at their last halt, at once, and nothing is the matter with them there: for whatever happens behind a veil, or far off. (How many minutes they have had on the stretch is not forgotten by it.) */
function atHalt(g: Game, care: CareState): void {
  const spot = haltSpot(care);
  const side = sideOf(g);
  [side.stay, side.sat, side.seat] = [false, 0, spot ?? null];
  if (spot) setCare(g, care.e, spot);
  Object.assign(care, { doing: 'sits', trouble: 0, minute: null, hand: 0 });
  delete care.drawn;
}

/** Whoever it is, taken from where they stand: a body of their own, with nothing else about them that anybody else would move. */
function bodyFor(g: Game, who: string): Entity | undefined {
  return npcDef(who) ? npcEntity(g, who) : bringFolk(g, who);
}

function take(g: Game, id: CareId, halt: number): CareState | null {
  const def = careOf(id);
  const e = def && bodyFor(g, def.who);
  if (!def || e === undefined) return null;
  if (g.care) release(g, true);
  g.ecs.c.npc.delete(e); // a press beside them is a word on the way now, not a talk; they have it back when it is over
  newGait(g);
  sides.set(g, fresh());
  g.care = {
    id, e, halt, doing: def.mode === 'stays' ? 'sits' : def.mode === 'leads' ? 'leads' : def.mode === 'carried' ? 'waits' : 'follows',
    asleep: false, trouble: 0, minute: null, spent: 0, hand: 0, falls: 0, how: 'near', turned: 0, said: new Set(),
  };
  return g.care;
}

/** The held answer has been given: they are in his care from this moment. False where somebody else is already, or it is over with them, or there is nobody of that name. */
export function beginCare(g: Game, id: CareId): boolean {
  if (!g.overworld || !careOf(id)) return false;
  const open = careOpen(g);
  if (open !== null && open !== id) return false;
  if (g.care?.id === id && !g.care.over) return true;
  if (open !== id && !openCare(g, id)) return false;
  const care = take(g, id, 0);
  if (!care) return false;
  const spot = haltSpot(care);
  if (careOf(id)!.mode === 'stays' && spot && distXZ(spot, posOf(g, care.e)) > CARE_WALK.away) { // (he said where he would be, and goes there by himself, out of sight; a word there wakes it)
    care.asleep = true;
    sideOf(g).stay = true;
  }
  say(g, 'begun');
  return true;
}

/** The farthest halt that is written of them. */
function reached(g: Game, def: Care): number {
  let n = 0;
  def.halts.forEach((h, i) => {
    if (g.overworld!.told.has(careKey(def.id, h.id))) n = i;
  });
  return n;
}

/** After a load: whoever was in his care sits at the last halt reached, well, and waits for a word. */
export function resumeCare(g: Game): void {
  const id = g.overworld ? careOpen(g) : null;
  const def = id && careOf(id);
  if (!def) return;
  const care = take(g, id, reached(g, def));
  if (!care) return;
  care.asleep = true;
  atHalt(g, care);
}

/** It is over with them: kept, lost or given up. What is written of it, the deed, the pay and the quest are the ledger's (systems/careLedger.ts). They stay where they are until nobody can see them go home. */
export function endCare(g: Game, how: 'kept' | 'lost' | 'gave', by?: LostHow): void {
  const care = g.care;
  if (!care || care.over) return;
  care.over = how;
  delete care.drawn;
  delete care.passing;
  delete care.wanter;
  closeCare(g, care.id, how, by);
  say(g, how);
}

/** An answer has given them up (`Reply.yields`, systems/answers.ts). */
export const giveUp = (g: Game, id: CareId): void => void (g.care?.id === id && !g.care.over ? endCare(g, 'gave') : closeCare(g, id, 'gave'));

/** Lets go of them: they are anybody's to speak with again, and at home as soon as that is not seen (at once, if `now`). */
function release(g: Game, now = false): void {
  const care = g.care!;
  const def = defOf(care);
  const c = g.ecs.c;
  const tr = c.transform.get(care.e);
  if (care.holds && !now) return;
  if (tr) {
    const sign = npcDef(def.who);
    const home = sign && npcPlace(sign);
    if (home) {
      if (!now && !(unseen(g, tr.pos, 1.8) && unseen(g, { x: home.x, y: g.world.ground(home.x, home.z), z: home.z }, 1.8))) return;
      setCare(g, care.e, home);
      c.npc.set(care.e, def.who);
    } else {
      if (!now && !unseen(g, tr.pos, 1.8)) return;
      seatAgain(g, def.who);
    }
  }
  delete g.care;
}

/** A word or a hand: they are awake, and come (or go on, or go on lying there, each as it is with them). */
export function wakeCare(g: Game): void {
  const care = g.care;
  if (!care || care.over) return;
  const def = defOf(care);
  const slept = care.asleep;
  care.asleep = false;
  const side = sideOf(g);
  [side.stay, side.called, side.behind] = [false, false, false];
  const goes = def.mode === 'follows' ? 'follows' : def.mode === 'leads' ? 'leads' : care.doing;
  if (care.minute === null) care.doing = goes; // (in their minute they are helped up first)
  if (slept) say(g, 'wakes');
  else if (goes !== 'sits') say(g, 'comes');
}

/** They have something to ask on the way, or have asked it (piece by piece: whoever builds their minutes): while they have, a press beside them is a talk like any other, in which everything stands still. */
export function letSpeak(g: Game, speaks: boolean): void {
  const care = g.care;
  if (!care || care.over) return;
  if (speaks) g.ecs.c.npc.set(care.e, defOf(care).who);
  else g.ecs.c.npc.delete(care.e);
}

/** One press: they stay where they are until he fetches them. */
function waitHere(g: Game): void {
  g.care!.doing = 'waits';
  say(g, 'waits');
}

/** Asleep: nothing about them moves until a word or a hand. In their minute they stay as he left them, and told to wait, where they were told; left on the way they get back into cover, which is their last halt. */
function sleep(g: Game, atTheHalt: boolean): void {
  const care = g.care!;
  if (care.over || care.asleep) return;
  care.asleep = true;
  delete care.passing;
  delete care.wanter;
  if (atTheHalt && care.minute === null) atHalt(g, care);
  else if (care.minute === null && (care.doing === 'follows' || care.doing === 'leads')) {
    care.doing = 'waits';
    sideOf(g).stay = true;
  }
  say(g, 'sleeps');
}

/** What E offers beside them: one press has them wait, one has them come. Nothing while there is something else for his hand and he does not look straight at them. */
export function careAction(g: Game): FightAction | null {
  const care = g.care;
  if (!care || care.over) return null;
  const still = careStill(g);
  if ((still !== null && still !== 'asleep') || (sideOf(g).stay && defOf(care).mode === 'stays')) return null; // (nor is there a word for one who is on his way to where he said he would be)
  const def = defOf(care);
  const me = g.ecs.c.transform.get(g.player.id)!;
  if (care.doing === 'carried') {
    if (interactable(g)) return null;
    return { label: def.reads.setDown ? story(def.reads.setDown) : t('act.setDown'), run: () => setDown(g) };
  }
  const at = posOf(g, care.e);
  const d = distXZ(at, me.pos);
  if (d > CARE_WALK.press || Math.abs(at.y - me.pos.y) > 2) return null;
  const faces = d < 0.3 ? 1 : ((at.x - me.pos.x) * Math.sin(me.yaw) + (at.z - me.pos.z) * Math.cos(me.yaw)) / d;
  if (faces < CARE_WALK.faces) return null;
  if (care.minute !== null || care.trouble > 0) return null; // the hand comes first (careTrouble.ts)
  if (!care.asleep && g.ecs.c.npc.has(care.e)) return null; // (they have something to say: `letSpeak`)
  const other = interactable(g);
  if (other && (faces < 0.95 || (!care.asleep && care.doing === 'follows'))) return null;
  const waiting = care.asleep || care.doing === 'waits' || (care.doing === 'sits' && def.mode !== 'stays');
  if (def.mode === 'carried') return { label: def.reads.takeUp ? story(def.reads.takeUp) : t('act.takeUp'), run: () => takeUp(g) };
  if (def.mode === 'stays') return care.asleep ? { label: t('act.backAgain'), run: () => wakeCare(g) } : null;
  if (waiting) return { label: t(def.mode === 'leads' ? 'act.goOn' : 'act.come'), run: () => wakeCare(g) };
  return { label: t('act.waitHere'), run: () => waitHere(g) };
}

/** On his back. */
function takeUp(g: Game): void {
  const care = g.care!;
  const slept = care.asleep;
  care.asleep = false;
  care.doing = 'carried';
  say(g, slept ? 'wakes' : 'comes');
}

/** Set down before him, where there is room for it. */
export function setDown(g: Game): void {
  const care = g.care;
  if (care?.doing !== 'carried') return;
  const me = g.ecs.c.transform.get(host(g))!;
  const to = { x: me.pos.x + Math.sin(me.yaw) * 0.9, z: me.pos.z + Math.cos(me.yaw) * 0.9 };
  setCare(g, care.e, { ...(clearWay(g, me.pos, to) ? to : { x: me.pos.x, z: me.pos.z }), yaw: me.yaw });
  care.doing = 'waits';
  care.passing = true; // (his own feet are clear of it first)
  say(g, 'waits');
}

/** Why he cannot ride now, if it is because of what is on his back: nobody rides along. */
export const careBar = (g: Game): string | null => (g.care?.doing === 'carried' ? t('n.careCarried') : null);

/** Where the tracker points: to them, while they wait for him or he has lost them; else to the next halt, or to the end of the way. */
export function careLead(g: Game): (XZ & { of: 'them' | 'halt' | 'end'; line?: string }) | null {
  const care = g.care;
  if (!care || care.over) return null;
  if (care.points) return { ...care.points, of: 'them' };
  const def = defOf(care);
  const at = posOf(g, care.e);
  const line = def.halts[care.halt]!.lead;
  const cover = sideOf(g).stay ? haltSpot(care) : undefined; // (where they will be by the time he comes)
  if (cover) return { x: cover.x, z: cover.z, of: 'them' };
  if (care.asleep || care.doing === 'waits' || def.mode === 'stays' || careFar(g) > CARE.calls) return { x: at.x, z: at.z, of: 'them' };
  const next = def.halts[care.halt + 1];
  const to = spotAt(next ? next.at : def.end);
  return to ? { x: to.x, z: to.z, of: next ? 'halt' : 'end', ...(line && { line }) } : null;
}

/** How many foes the fewer there are on this stretch: one, once he has fallen on it three times, and nobody mentions it. */
export const careFewer = (g: Game): 0 | 1 => ((g.care?.falls ?? 0) >= CARE_WALK.falls ? 1 : 0);

/** The small lights that burn at the halts he has reached with anybody, for good: a light, and no more. */
export function careCandles(g: Game): Stand[] {
  const out: Stand[] = [];
  for (const c of CARES) {
    if (!careAsked(g, c.id)) continue;
    c.halts.forEach((h, i) => {
      const at = h.candle && (i === 0 || g.overworld!.told.has(careKey(c.id, h.id))) && spotAt(h.at);
      if (at) out.push(at);
    });
  }
  return out;
}

/** Where he gets up, if he has fallen after a halt with somebody in his care: beside them. Offered beside the Elder Sign, and first (death.ts). */
export function careRise(g: Game): Place | null {
  const care = g.care;
  if (!care || care.over || !sideOf(g).heard) return null;
  const at = spotAt(defOf(care).halts[care.halt]!.rise);
  return at ? { x: at.x, z: at.z, yaw: at.yaw } : null;
}

/** He is up again. They have crept back to the last halt, well, whether he got up beside them or at the sign, and have brought what he let fall. */
function risen(g: Game): void {
  const care = g.care;
  if (!care || care.over) return;
  const side = sideOf(g);
  const { heard } = side;
  side.heard = null;
  if (!heard) return;
  care.falls++;
  well(g, care);
  atHalt(g, care);
  care.asleep = true;
  side.fell = true;
  const at = posOf(g, care.e);
  const rise = spotAt(defOf(care).halts[care.halt]!.rise);
  for (const id of g.ecs.query('drop')) {
    const tr = g.ecs.c.transform.get(id)!;
    if (distXZ(tr.pos, heard) > 12) continue; // (an older one lies where it lay)
    const to = rise ? { x: at.x + (rise.x - at.x) * 0.45, z: at.z + (rise.z - at.z) * 0.45 } : { x: at.x, z: at.z };
    tr.pos = { x: to.x, y: g.world.ground(to.x, to.z), z: to.z };
    tr.prev = { ...tr.pos };
  }
}

/** Listens for his rising, and for every journey (game.ts). Nothing while there is nobody. */
export function registerCare(g: Game): void {
  g.events.on('Respawned', ({ entity }) => void (g.care && entity === host(g) && risen(g)));
  g.events.on('Travelled', () => void (g.care && sleep(g, true)));
}

/** They have come to halt `n`: all is well again, and it is written. */
function halt(g: Game, n: number): void {
  const care = g.care!;
  const def = defOf(care);
  const h = def.halts[n]!;
  care.halt = n;
  care.falls = 0;
  care.said.clear(); // (what was said on the stretch is behind them: a fall on it has nothing said again)
  well(g, care);
  haltReached(g, def.id, h.id);
  const side = sideOf(g);
  [side.sat, side.seat, side.rose, side.fell] = [0, spotAt(h.at) ?? null, true, false];
  if (care.doing !== 'carried') care.doing = 'sits';
  say(g, 'halt', h.id);
}

/** Whether they, and he with them, have come within `reach` of a spot of their way. */
function came(g: Game, care: CareState, spot: Stand | undefined, reach: number): boolean {
  if (!spot) return false;
  const [at, me] = [posOf(g, care.e), posOf(g, host(g))];
  if (Math.abs(g.world.ground(spot.x, spot.z) - at.y) > 2.5 || distXZ(at, me) > CARE_WALK.with) return false;
  return distXZ(at, spot) <= reach || (distXZ(me, spot) <= reach - 1 && distXZ(at, spot) <= reach + 2.5);
}

/** Halts, the end of the way, and getting up again. */
function onTheWay(g: Game, care: CareState, dt: number): void {
  const def = defOf(care);
  const side = sideOf(g);
  if (def.mode === 'stays') return;
  if (care.doing === 'sits') {
    side.sat += dt;
    if (side.rose && side.sat >= (def.mode === 'leads' ? CARE_WALK.sitsAhead : CARE_WALK.sits) && (def.mode === 'leads' || careFar(g) > CARE_WALK.gets)) {
      care.doing = def.mode === 'leads' ? 'leads' : 'follows';
      side.seat = null;
    }
  }
  for (let n = def.halts.length - 1; n > care.halt; n--) {
    if (!came(g, care, spotAt(def.halts[n]!.at), CARE_WALK.reach)) continue;
    halt(g, n);
    return;
  }
  if (care.minute === null && came(g, care, spotAt(def.end), CARE_WALK.arrives)) endCare(g, 'kept');
}

/** What they say of his going and coming back: a call at twenty-five metres, a word when he runs ahead, each once until he has come back. */
function distances(g: Game, care: CareState): void {
  const def = defOf(care);
  const side = sideOf(g);
  const d = careFar(g);
  if (d > sleepsAt(def)) {
    sleep(g, false);
    return;
  }
  if (d < CARE_WALK.callAgain) side.called = false;
  if (d < CARE_WALK.behindAt * 0.6) side.behind = false;
  const from = def.mode === 'leads' ? CARE.ahead - 15 : CARE.calls;
  if (d > from && !side.called && side.calls < CARE_WALK.calls) {
    side.called = true;
    side.calls++;
    say(g, 'calls');
  }
  if (care.doing === 'follows' && !side.behind && d > CARE_WALK.behindAt && !careFoe(g)) {
    side.behind = true;
    say(g, 'behind');
  }
}

/** The points of the way of one who leads, in order: the halts to come, and its end. */
function leadsTo(g: Game, care: CareState): Stand | null {
  const def = defOf(care);
  const side = sideOf(g);
  const way = def.way ?? [...def.halts.slice(1).map((h) => h.at), def.end];
  const at = posOf(g, care.e);
  for (; side.point < way.length; side.point++) {
    const to = spotAt(way[side.point]!);
    if (to && distXZ(to, at) > 0.6) return to;
  }
  return null;
}

/** Where they walk to on their own now: their seat at a halt, or the next point of a way they lead. */
function ownWay(g: Game, care: CareState): Stand | null {
  if (care.drawn) return care.drawn;
  if (care.minute !== null) return null; // (where it has come to that, there they stay)
  if (care.doing === 'sits') return sideOf(g).seat;
  if (care.doing !== 'leads') return null;
  const far = careFar(g);
  const side = sideOf(g);
  side.waits = side.waits ? far > CARE_WALK.goesOn : far > CARE_WALK.waits; // (not at every step he falls behind)
  return side.waits || careFoe(g) ? null : leadsTo(g, care);
}

/** One step of their feet, after everybody's minds and before anybody is moved (game.ts). */
export function careWalkSystem(g: Game, dt: number): void {
  const care = g.care;
  if (!care || !g.ecs.c.transform.has(care.e)) return;
  if (g.coop?.input.pressed.interact && standingPilots(g).includes(g.coop.seat.id)) asSeat(g, g.coop.seat.id, () => careAction(g)?.run()); // (a second at the screen gives the word as well: it is all that its hand does with that button)
  stepCare(g, care, careAwake(g), ownWay(g, care), dt);
}

/** One step of all else: before deaths are told (game.ts). */
export function careSystem(g: Game, dt: number): void {
  const care = g.care;
  if (!care) return;
  if (!g.ecs.c.transform.has(care.e)) { // (their body has been taken out of the world: nobody does that but a test)
    delete g.care;
    return;
  }
  const side = sideOf(g);
  if (care.over) {
    if (g.frame % 15 === 0) release(g);
    return;
  }
  const still = careStill(g);
  if (still === 'dead') {
    const me = posOf(g, host(g));
    if (!side.heard && (!care.asleep || distXZ(me, posOf(g, care.e)) <= CARE_WALK.hears)) side.heard = { x: me.x, z: me.z };
    return;
  }
  side.heard = null;
  if (g.frame % 15 === 0) {
    hushed(g);
    const spot = side.stay && haltSpot(care);
    if (spot && unseen(g, posOf(g, care.e), 1.8) && unseen(g, { x: spot.x, y: g.world.ground(spot.x, spot.z), z: spot.z }, 1.8)) atHalt(g, care);
  }
  if (still === 'far') distances(g, care);
  if (side.fell && careFar(g) < 7 && !g.sheltered && g.player.listening === null) {
    side.fell = false;
    say(g, 'fell');
  }
  if (still !== null) return;
  distances(g, care);
  if (!care.asleep) onTheWay(g, care, dt);
}
