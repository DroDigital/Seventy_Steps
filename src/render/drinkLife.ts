/**
 * How one lives that comes out of a wood to drink (2027-01-01; data/drinkers.ts, world/drinkPlaces.ts, docs/FAUNA_REALMS.md): the buopoth of the Dreamlands. It comes down its
 * own way, slowly, and stands a while at the last of the trees; it looks about over the water for a long time; it goes down on its knees, the one and then the other, and
 * drinks; it gets up and shakes the water off. Then it goes home. Her young one comes behind her, does all she does a little after her, and is beside her at the
 * water. Whoever comes near has been seen: it stands and looks, as if it were a boulder, and when that does not help it goes back the way it came in haste, all its
 * weight rolling, the young one first. Presentation only: it reads the game. Pure: no Three.js.
 */

import type { V3, XZ } from '../core/geom';
import { DRINK_LIFE as D } from '../data/lifeTuning';
import { besideWay, type Brink, type DrinkPlace } from '../world/drinkPlaces';
import { surface } from '../world/terrain';
import { sightClear } from '../world/wayClear';
import type { Life } from './critterLife';
import { straightOff } from './roundLife';
import { noticed, ofAll } from './walkers';

/** What it is at. */
type At = 'home' | 'comes' | 'eaves' | 'there' | 'peers' | 'kneels' | 'drinks' | 'rises' | 'shakes' | 'turns' | 'goes' | 'caught' | 'flees';

/** What one has in mind. */
export interface Drinker {
  readonly place: DrinkPlace;
  readonly own: Brink; // where it drinks
  /** Her whom it goes with, if it is a young one; or her young one. */
  with?: Life;
  readonly young: boolean;
  at: At;
  along: number; // metres from the water, by its way, as it goes
  pace: number; // m/s, now
  rounds: number; // how often it has yet to go down
  from?: XZ; // whom it has seen
  seen: boolean; // it is going home because it was seen
  side: number; // which way it comes about, as it turns from the water (1: to its left; 0: the shorter)
  away?: XZ; // its way is shut: it goes off straight, to here
  due: number; // seconds to when it does what she has done
  eyes: number; // seconds to when it next asks who is about
}

const STEP = 0.5; // metres between the points of its way
const TAU = Math.PI * 2;
const wrap = (a: number): number => a - TAU * Math.round(a / TAU);
const off = (a: XZ, b: XZ): number => Math.hypot(a.x - b.x, a.z - b.z);
const between = (l: Life, [lo, hi]: readonly [number, number]): number => lo + (hi - lo) * l.rng();
const LEVER = 0.9; // metres from the middle of it to its feet
const KNEELING: ReadonlySet<At> = new Set<At>(['kneels', 'drinks']);
const GOING: ReadonlySet<At> = new Set<At>(['comes', 'there', 'goes', 'flees']);

const drinkerOf = (place: DrinkPlace, mother?: Life): Drinker => ({ place, own: mother ? place.beside! : place.brink, with: mother, young: !!mother, at: 'home', along: 0, pace: 0, rounds: 1, seen: false, side: 0, due: 0, eyes: 0 });

const long = (d: Drinker): number => (d.place.way.length - 1) * STEP;

/** The point of its way so many metres from the water: a young one's runs beside hers at first, by her flank and not through it. */
function wayAt(d: Drinker, along: number): XZ {
  const { way } = d.place;
  const k = Math.max(0, Math.min(way.length - 1, along / STEP));
  const i = Math.min(way.length - 2, Math.floor(k));
  const [a, b] = [way[i]!, way[i + 1]!];
  const aside = d.young ? besideWay(along) : 0;
  return { x: a.x + (b.x - a.x) * (k - i) + (d.own.x - way[0]!.x) * aside, z: a.z + (b.z - a.z) * (k - i) + (d.own.z - way[0]!.z) * aside };
}

/** Stands, at something: `act` its clip, for `seconds`. */
function does(l: Life, d: Drinker, at: At, act: string, seconds: number): void {
  [d.at, l.mode, l.t, l.act, l.wait, l.gait, l.vx, l.vz, d.pace] = [at, 'rest', 0, act, seconds, undefined, 0, 0, 0];
}

function goes(l: Life, d: Drinker, at: At): void {
  [d.at, l.mode, l.t, l.act] = [at, at === 'flees' ? 'flee' : 'move', 0, undefined];
}

/** Puts it somewhere on its way, or at the water. */
function put(l: Life, at: XZ, face: number): void {
  Object.assign(l, { x: at.x, y: surface(at.x, at.z), z: at.z, vx: 0, vy: 0, vz: 0, face });
}

/** Those that come to a place, each given what it has in mind: one alone, or a mother and her young one. */
export function comersTo(place: DrinkPlace, mother: Life, young?: Life): Life[] {
  mother.drinker = drinkerOf(place);
  if (young && place.beside) {
    young.drinker = drinkerOf(place, mother);
    mother.drinker.with = young;
  }
  const all = young?.drinker ? [mother, young] : [mother];
  for (const l of all) {
    l.high = false;
    begin(l, l.drinker!);
  }
  return all;
}

/** Puts all that come to a place at one thing (a photograph, a test): on their way, so many metres from the water; or at it. */
export function setThem(all: readonly Life[], at: 'comes' | 'goes' | 'peers' | 'kneels' | 'drinks' | 'rises', along = 8): void {
  for (const l of all) {
    const d = l.drinker!;
    Object.assign(d, { along: 0, rounds: 1, seen: false, side: 0, away: undefined, due: 0, pace: 0, from: undefined });
    [l.seen, l.minded] = [1, true];
    if (at === 'comes' || at === 'goes') {
      const on = at === 'comes' ? -1 : 1;
      d.along = Math.min(long(d), along - on * (d.young ? D.trails : 0));
      const [p, q] = [wayAt(d, d.along), wayAt(d, d.along + on)];
      put(l, p, Math.atan2(q.x - p.x, q.z - p.z));
      goes(l, d, at);
      continue;
    }
    put(l, d.own, d.own.face);
    if (at === 'peers') does(l, d, at, d.young ? 'stand' : 'peer', 9);
    else if (at === 'kneels') does(l, d, at, 'kneel', D.kneels);
    else if (at === 'drinks') does(l, d, at, 'drink', 14);
    else does(l, d, at, 'rise', D.rises);
  }
}

/** As the investigator first comes near: it is at one thing or another, and not only now setting out. */
function begin(l: Life, d: Drinker): void {
  l.seen = 1;
  const her = d.young ? d.with!.drinker : undefined;
  const k = l.rng();
  const { home, comes, peers } = D.first;
  if (her) {
    if (her.at === 'home') return atHome(l, d, D.waits);
    if (her.at === 'comes') {
      d.along = Math.min(long(d), her.along + D.trails);
      const p = wayAt(d, d.along);
      put(l, p, d.with!.face);
      return goes(l, d, 'comes');
    }
    put(l, d.own, d.own.face);
    return does(l, d, 'peers', 'stand', between(l, [1, 6]));
  }
  d.rounds = l.rng() < D.more ? 2 : 1;
  if (k < home) return atHome(l, d, [2, 12]);
  if (k < home + comes) {
    d.along = long(d) * (0.35 + 0.6 * l.rng());
    const [p, q] = [wayAt(d, d.along), wayAt(d, d.along - 1)];
    put(l, p, Math.atan2(q.x - p.x, q.z - p.z));
    return goes(l, d, 'comes');
  }
  put(l, d.own, d.own.face);
  if (k < home + comes + peers) return does(l, d, 'peers', 'peer', between(l, D.peers));
  does(l, d, 'drinks', 'drink', between(l, D.drinks));
}

function atHome(l: Life, d: Drinker, span: readonly [number, number]): void {
  [d.at, l.mode, l.t, l.wait, l.seen, l.gait, l.act, d.pace, d.away, d.seen, d.from] = ['home', 'gone', 0, between(l, span), 0, undefined, undefined, 0, undefined, false, undefined];
  const end = d.place.way[d.place.way.length - 1]!;
  put(l, end, l.face);
}

/** Turns toward a point and goes, as what weighs two tons does: it gathers its pace, loses it as it turns, and turns on its haunches from a stand. */
function lumbers(l: Life, d: Drinker, to: XZ, want: number, hastes: boolean, dt: number): void {
  const turns = hastes ? D.turns.runs : D.turns.walks;
  let turn = wrap(Math.atan2(to.x - l.x, to.z - l.z) - l.face);
  if (Math.abs(turn) < 1) d.side = 0;
  else if (turn * d.side < 0) turn += TAU * d.side; // (the long way about: whoever drinks beside it is on the other side)
  const step = Math.max(-turns * dt, Math.min(turns * dt, turn));
  l.face += step;
  const square = Math.cos(turn - step);
  const pace = want * (square > 0 ? 0.3 + 0.7 * square * square : 0.3);
  const gains = (hastes ? D.gathers.runs : D.gathers.walks) * dt;
  d.pace += Math.max(-gains * 2, Math.min(gains, pace - d.pace));
  if (square < 0.2) d.pace = Math.min(d.pace, hastes ? 0.7 : 0.2);
  const [s, c] = [Math.sin(l.face), Math.cos(l.face)];
  [l.x, l.z] = [l.x + s * d.pace * dt, l.z + c * d.pace * dt];
  const treads = Math.max(d.pace, dt > 0 ? (Math.abs(step) / dt) * LEVER : 0); // (its feet go as fast as they must to bring it round)
  [l.vx, l.vz] = [s * treads, c * treads];
  l.y = surface(l.x, l.z);
}

/** How far along its way it is, looked for about where it was. */
function findItself(l: Life, d: Drinker): void {
  const { way } = d.place;
  const k0 = Math.round(d.along / STEP);
  let [best, least] = [k0, Infinity];
  for (let k = Math.max(0, k0 - 5); k <= Math.min(way.length - 1, k0 + 5); k++) {
    const far = off(l, wayAt(d, k * STEP));
    if (far < least) [best, least] = [k, far];
  }
  d.along = best * STEP;
}

/** Whether whoever it saw stands by the way it has yet to go. */
function shut(l: Life, d: Drinker, from: XZ): boolean {
  const here = off(l, from);
  for (let a = d.along; a <= long(d); a += 1) {
    const p = wayAt(d, a);
    if (off(p, from) < D.shuts && off(p, from) < here) return true;
  }
  return false;
}

/** It goes home in haste: up first, if it is on its knees. */
function bolts(l: Life, d: Drinker): void {
  d.seen = true;
  if (KNEELING.has(d.at)) {
    const through = d.at === 'kneels' ? Math.max(0, 1 - l.t / D.kneels) : 0; // (it was not yet all the way down)
    return does(l, d, 'rises', 'rise', (D.rises / D.scared) * (1 - 0.6 * through));
  }
  if (d.at === 'rises') return;
  if (!GOING.has(d.at)) turnsFrom(l, d);
  d.away = d.from && shut(l, d, d.from) ? straightOff(l, d.from, 0.7) : undefined;
  goes(l, d, 'flees');
}

/** It takes fright at `from`, now. False if it is off already, or not there. */
export function affright(l: Life, from: XZ): boolean {
  const d = l.drinker!;
  if (d.at === 'flees' || d.at === 'home' || (d.at === 'rises' && d.seen)) return false;
  d.from = { x: from.x, z: from.z };
  bolts(l, d);
  return true;
}

/** Everything a beast does after the last thing is done. */
function next(l: Life, d: Drinker): void {
  switch (d.at) {
    case 'eaves': return goes(l, d, 'comes');
    case 'peers': return d.rounds > 0 ? does(l, d, 'kneels', 'kneel', D.kneels) : leaves(l, d);
    case 'kneels': return does(l, d, 'drinks', 'drink', between(l, D.drinks) * (d.young ? 0.6 : 1));
    case 'drinks': return does(l, d, 'rises', 'rise', D.rises);
    case 'rises':
      d.rounds--;
      d.at = 'shakes'; // (it is on its feet)
      if (d.seen) return bolts(l, d);
      return does(l, d, 'shakes', 'shake', D.shakes);
    case 'shakes': return does(l, d, 'peers', d.young ? 'stand' : 'peer', between(l, D.again));
    case 'caught': return bolts(l, d);
    default: return undefined;
  }
}

/** It has drunk: it turns and goes home. A young one waits till she does. */
function leaves(l: Life, d: Drinker): void {
  const her = d.young ? d.with!.drinker! : undefined;
  const hers = (k: number): boolean => k * STEP > her!.along && k * STEP < 10; // (where she has yet to go by)
  if (her && d.with!.mode !== 'gone' && (her.at !== 'goes' || off(d.with!, l) < D.trails * 1.2 || d.place.way.some((p, k) => hers(k) && off(p, l) < D.trails))) return does(l, d, 'peers', 'stand', 1);
  d.along = 0;
  turnsFrom(l, d);
  goes(l, d, 'goes');
}

/** It comes about with its back to whoever is beside it: its neck is as long as it is broad. */
function turnsFrom(l: Life, d: Drinker): void {
  if (d.with && d.with.mode !== 'gone' && off(d.with, l) < 4) d.side = -Math.sign(wrap(Math.atan2(d.with.x - l.x, d.with.z - l.z) - l.face));
}

/** On its way, to the water or from it. */
function onWay(l: Life, d: Drinker, dt: number, me: XZ, other: XZ | undefined): void {
  const { def } = l;
  const hastes = d.at === 'flees';
  const mate = d.with?.drinker;
  const [walks, runs] = [def.pace ?? 0.8, def.speed];
  const lost = (): boolean => ofAll(me, other, (w) => off(l, w) > D.lost || !sightClear(w.x, w.z, l.x, l.z));
  if (hastes && d.away) { // its way is shut: off, straight
    if (off(l, d.away) < 1.5 || l.t > 9) d.away = straightOff(l, me, 0.7);
    if (d.away) lumbers(l, d, d.away, runs, true, dt);
    l.gait = d.pace > walks * 1.8 ? 'run' : 'walk';
    if (l.t > 2.5 && lost()) l.seen = Math.min(l.seen, 0.99);
    if (!d.away && ofAll(me, other, (w) => off(l, w) > 14)) l.seen = Math.min(l.seen, 0.99);
    if (l.seen < 1 && (l.seen -= dt / 1.3) <= 0) atHome(l, d, D.hides);
    return;
  }
  findItself(l, d);
  if (hastes && (d.eyes -= dt) <= 0) { // whoever it runs from goes about, too
    d.eyes = 0.2;
    if (shut(l, d, me)) {
      d.from = { x: me.x, z: me.z };
      d.away = straightOff(l, me, 0.7);
      if (d.away) return;
    }
  }
  if (d.at === 'there') { // the last steps, to where it drinks
    const [s, c] = [Math.sin(d.own.face), Math.cos(d.own.face)];
    const left = (d.own.x - l.x) * s + (d.own.z - l.z) * c;
    const aim = Math.max(0.5, left);
    lumbers(l, d, { x: d.own.x + s * (1.6 - Math.min(1.6, aim)) * 0.6, z: d.own.z + c * (1.6 - Math.min(1.6, aim)) * 0.6 }, walks * Math.max(0.35, Math.min(1, left / 1.2)), false, dt);
    l.gait = 'walk';
    if (left < 0.06 || l.t > 14) does(l, d, 'peers', d.young ? 'stand' : 'peer', d.young ? between(l, [3, 7]) : between(l, D.peers));
    return;
  }
  const way = d.at === 'comes' ? -1 : 1;
  const ahead = hastes ? D.ahead.runs : D.ahead.walks;
  let want = hastes ? runs * (d.young ? 1.04 : 1) : walks * (d.young ? 1.1 : 1);
  if (mate && GOING.has(mate.at)) { // neither walks into the other: whoever is behind keeps behind
    const gap = Math.abs(d.along - mate.along);
    const behind = d.at === 'comes' ? d.along > mate.along : d.along < mate.along;
    if (behind && mate.at === d.at && gap < D.trails) want *= Math.max(0, (gap - 1.6) / (D.trails - 1.6));
  } else if (mate && d.at === 'comes' && mate.at === 'eaves' && d.along - mate.along < D.trails) want = 0;
  const to = wayAt(d, d.along + way * ahead);
  lumbers(l, d, to, want, hastes, dt);
  l.gait = d.pace > walks * 1.8 ? 'run' : 'walk';
  if (want === 0 && d.pace < 0.02) [l.mode, l.act, l.gait] = ['rest', 'stand', undefined];
  else if (l.mode === 'rest') [l.mode, l.act] = [hastes ? 'flee' : 'move', undefined];
  const eaves = d.place.eaves * STEP;
  if (d.at === 'comes') {
    if (!d.young && eaves > 5 && eaves < long(d) - D.trails && d.along <= eaves && d.along > eaves - 1 && l.minded !== true) {
      l.minded = true;
      return does(l, d, 'eaves', 'peer', between(l, D.eaves));
    }
    if (d.along < (d.young ? 3.4 : 1.6)) {
      l.minded = false;
      goes(l, d, 'there');
    }
    return;
  }
  if (long(d) - d.along < (hastes ? 3 : 1.6) && l.seen === 1) { // it is among its trees: and on, if it is still to be seen there
    if (hastes && !lost()) d.away = straightOff(l, me, 0.7);
    if (d.away) l.t = 2;
    else l.seen = 0.99;
  }
  if (l.seen < 1 && (l.seen -= dt / (hastes ? 0.8 : 1.6)) <= 0) atHome(l, d, d.seen ? D.hides : D.waits);
}

/** What she does, her young one does after her. */
function follows(l: Life, d: Drinker, dt: number): void {
  const her = d.with!.drinker!;
  const late = (span: readonly [number, number]): boolean => {
    if (d.due <= 0) d.due = between(l, span);
    return (d.due -= dt) <= 0;
  };
  if (d.at === 'home') {
    if (her.at !== 'home' && her.at !== 'goes' && her.at !== 'flees' && her.at !== 'caught' && her.along < long(her) - D.trails) setsOut(l, d);
    return;
  }
  if (her.at === 'caught' && !GOING.has(d.at) && d.at !== 'caught' && !KNEELING.has(d.at) && d.at !== 'rises' && late([0.15, 0.4])) return stares(l, d, her.from!);
  if (her.at === 'flees' || (her.at === 'rises' && her.seen)) {
    if (d.at !== 'flees' && !(d.at === 'rises' && d.seen) && late([0.1, 0.35])) {
      d.from = her.from;
      bolts(l, d);
    }
    return;
  }
  if (d.at === 'peers' && her.at === 'goes' && late([0.3, 0.9])) {
    d.rounds = 0;
    leaves(l, d);
  } else if (d.at === 'peers' && her.at === 'drinks' && d.rounds > 0 && late(D.after)) next(l, d);
}

function setsOut(l: Life, d: Drinker): void {
  const end = long(d);
  const [p, q] = [wayAt(d, end), wayAt(d, end - 1)];
  put(l, p, Math.atan2(q.x - p.x, q.z - p.z));
  [d.along, d.rounds, d.seen, l.seen, l.minded] = [end, d.young ? 1 : l.rng() < D.more ? 2 : 1, false, 0, false];
  goes(l, d, 'comes');
}

/** It has seen somebody: it stands, and looks at them. */
function stares(l: Life, d: Drinker, from: XZ): void {
  d.from = { x: from.x, z: from.z };
  does(l, d, 'caught', 'alert', between(l, D.caught));
}

/** One moment of its life; `other`: who else is about. True as it takes fright. */
export function liveAtWater(l: Life, dt: number, me: V3, pace: number, other?: V3): boolean {
  const d = l.drinker!;
  const { def } = l;
  const loud = noticed(def.habit, pace);
  const far = off(l, me);
  if (d.at === 'home') {
    l.wait -= dt;
    if (d.young) return follows(l, d, dt), false;
    if (l.wait > 0 || (d.with && d.with.mode !== 'gone')) return false; // (her young one is not in yet)
    if (d.place.way.some((p, i) => i % 6 === 0 && !ofAll(me, other, (w) => off(p, w) >= D.clear))) l.wait = 3; // (somebody is about)
    else setsOut(l, d);
    return false;
  }
  if (d.at !== 'flees' && !(l.seen < 1 && d.at === 'goes')) l.seen = Math.min(1, l.seen + dt / 1.6);
  const going = d.at === 'flees' || (d.at === 'rises' && d.seen);
  if (!going && def.startle && far < def.startle * loud) {
    d.from = { x: me.x, z: me.z };
    bolts(l, d);
    return true;
  }
  if (!going && d.at !== 'caught' && (d.eyes -= dt) <= 0) {
    d.eyes = 0.15;
    if (far < (def.watch ?? def.startle * 1.5) * loud && sightClear(me.x, me.z, l.x, l.z)) {
      d.from = { x: me.x, z: me.z };
      if (KNEELING.has(d.at)) bolts(l, d); // (it gets its face up, and the rest of it after)
      else if (d.at !== 'rises') stares(l, d, me);
      else d.seen = true;
      return false;
    }
  }
  if (d.at === 'caught') {
    d.from = { x: me.x, z: me.z };
    if (far > (def.watch ?? def.startle * 1.5) * loud * 1.3) { // they have gone off again
      d.rounds = Math.max(1, d.rounds);
      return does(l, d, d.along > 2 ? 'eaves' : 'peers', 'peer', between(l, D.eased)), false;
    }
  }
  if (d.young) follows(l, d, dt);
  if (GOING.has(d.at)) return onWay(l, d, dt, me, other), false;
  if (d.at === 'caught' || d.at === 'eaves') l.vx = l.vz = 0;
  if ((l.wait -= dt) <= 0) {
    const was = d.at;
    next(l, d);
    return was === 'caught' && !d.young;
  }
  return false;
}
