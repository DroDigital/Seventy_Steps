/**
 * How one lives that keeps a round (2027-01-01; data/rounds.ts, world/rounds.ts, docs/FAUNA_REALMS.md): the fox of the university town. It goes from one place it
 * knows to another at a trot, on an errand nobody is told of. At some it stops: a fore paw lifted, it looks; it reads the ground with its nose; it hears something
 * in the grass and comes down on it with both paws; it scratches; it sits a while with its brush about its feet. Whoever comes near it has seen first: it stands
 * and looks at them, and then goes another way. Nearer, and it is off at a canter round the nearest corner, and from the corner it looks back, once. Then it is
 * out of sight, and about its errands again when it is let be. Presentation only: it reads the game. Pure: no Three.js.
 */

import type { V3, XZ } from '../core/geom';
import { ROUND_LIFE as R } from '../data/lifeTuning';
import type { Round } from '../world/rounds';
import { standable, surface } from '../world/terrain';
import { sightClear, wayClear } from '../world/wayClear';
import type { Life } from './critterLife';
import { noticed, ofAll } from './walkers';

/** What one has in mind. */
export interface Rover {
  readonly round: Round;
  /** Where it last was of the places it knows, and where before that. */
  at: number;
  from: number;
  /** The places it is on its way by, the next first. */
  plan: number[];
  /** What it is yet to do before it goes on: clips, and seconds of each (none: as long as the clip is). */
  todo: [act: string, seconds: number][];
  pace: number; // m/s, now
  saw: number; // when it last stood and looked at somebody
  glanced: boolean; // it has looked back, this time...
  back: boolean; // ...and is at it now
  wary: number; // until when it keeps away from whoever it saw
  looked: number; // seconds to when it next asks whether it is out of sight...
  feels: number; // ...and whether its way is still clear
  away?: XZ; // it runs straight off, having come to the end of the ways it knows
}

export const roverOf = (round: Round, rng: () => number): Rover => {
  const at = Math.floor(rng() * round.stops.length);
  return { round, at, from: at, plan: [], todo: [], pace: 0, saw: -Infinity, glanced: false, back: false, wary: -Infinity, looked: 0, feels: 0 };
};

const TAU = Math.PI * 2;
const wrap = (a: number): number => a - TAU * Math.round(a / TAU);
const off = (a: XZ, b: XZ): number => Math.hypot(a.x - b.x, a.z - b.z);
const NARROW = 0.08; // metres to either side it needs, at the least, as it runs
const between = (l: Life, [lo, hi]: readonly [number, number]): number => lo + (hi - lo) * l.rng();

/** Begins what is next on its list; false if there is nothing. */
function doNext(l: Life, r: Rover): boolean {
  const next = r.todo.shift();
  if (!next) return false;
  [l.mode, l.t, l.act, l.wait, l.gait, l.vx, l.vz] = ['rest', 0, next[0], next[1], undefined, 0, 0];
  r.pace = 0;
  return true;
}

/** Goes on its way, to the next place in its plan. */
function goOn(l: Life, flees = false): void {
  [l.mode, l.t, l.act] = [flees ? 'flee' : 'move', 0, undefined];
  l.rover!.back = false;
}

/** What it stops for at a place, or nothing. */
function doings(l: Life): [string, number][] {
  const k = l.rng();
  const s = (span: readonly [number, number]): number => between(l, span);
  if (k < 0.40) return []; // it goes by
  if (k < 0.58) return [['look', s([1.8, 4.5])]];
  if (k < 0.72) return [['stand', s([3, 7])]];
  if (k < 0.86) return l.rng() < 0.7 ? [['listen', s([1.6, 3.6])], ['pounce', R.pounce.takes], ['look', s([1, 2.4])]] : [['listen', s([2, 4])], ['look', s([0.8, 1.6])]];
  if (k < 0.92) return [['down', R.down], ['scratch', s([3.5, 5.8])], ['up', R.up]];
  return [['down', R.down], ['sit', s(R.sits)], ['up', R.up], ['look', s([0.8, 1.6])]];
}

/** Where it goes from where it is: on, not back, by choice; and away from whoever it has just seen. */
function nextStop(l: Life, r: Rover, me: XZ | null): number {
  const { stops } = r.round;
  const ways = stops[r.at]!.ways;
  const worth = (k: number): number => {
    const q = stops[k]!;
    const back = k === r.from ? -2.5 : 0;
    const turn = Math.cos(wrap(Math.atan2(q.x - l.x, q.z - l.z) - l.face));
    return back + turn * 0.8 + l.rng() * 1.6 + (me ? (off(q, me) - off(l, me)) * 0.5 : 0);
  };
  let [best, most] = [ways[0]!, -Infinity];
  for (const k of ways) {
    const w = worth(k);
    if (w > most) [best, most] = [k, w];
  }
  return best;
}

/** The way off: the nearest place out of sight of `from` that can be come to without passing by them; or else the farthest. */
function wayOff(l: Life, r: Rover, from: XZ): number[] {
  const { stops } = r.round;
  const d0 = off(l, from);
  const starts = stops.map((_, k) => k).filter((k) => off(stops[k]!, l) < R.reaches && wayClear(l.x, l.z, stops[k]!.x, stops[k]!.z));
  const cost = new Map<number, number>();
  const by = new Map<number, number>();
  const near = (a: XZ, b: XZ): number => { // how near to them a way from the one to the other passes
    const [dx, dz] = [b.x - a.x, b.z - a.z];
    const t = Math.max(0, Math.min(1, ((from.x - a.x) * dx + (from.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(a.x + dx * t - from.x, a.z + dz * t - from.z);
  };
  const price = (a: XZ, b: XZ): number => off(a, b) + 170 * Math.max(0, 1 - near(a, b) / Math.max(1, d0 * 0.9));
  const open: number[] = [];
  for (const k of starts) {
    cost.set(k, price(l, stops[k]!));
    open.push(k);
  }
  while (open.length) {
    open.sort((a, b) => cost.get(a)! - cost.get(b)!);
    const k = open.shift()!;
    for (const w of stops[k]!.ways) {
      const c = cost.get(k)! + price(stops[k]!, stops[w]!);
      if (c >= (cost.get(w) ?? Infinity) - 1e-9) continue;
      cost.set(w, c);
      by.set(w, k);
      if (!open.includes(w)) open.push(w);
    }
  }
  let [best, least] = [-1, Infinity];
  for (const [k, c] of cost) {
    const s = stops[k]!;
    const hid = !sightClear(from.x, from.z, s.x, s.z);
    const bill = c + (hid ? 0 : 50) - 0.8 * Math.min(40, off(s, from)) + 5 * Math.max(0, R.hides - off(s, from)); // (round a corner, and not just behind it)
    if (bill < least) [best, least] = [k, bill];
  }
  const plan: number[] = [];
  for (let k: number | undefined = best; k !== undefined && k >= 0; k = by.get(k)) plan.unshift(k);
  return plan;
}

/** Straight off from `from` over open ground, as far as a run of it goes, for one that needs `body` metres to either side; none, if it is shut in. */
export function straightOff(l: Life, from: XZ, body = 0.3): XZ | undefined {
  const away = Math.atan2(l.x - from.x, l.z - from.z);
  let [best, most]: [XZ | undefined, number] = [undefined, 0];
  for (const turn of R.straight.turns) {
    const [s, c] = [Math.sin(away + turn), Math.cos(away + turn)];
    let far = 0;
    while (far < R.straight.far && standable(l.x + s * (far + 3), l.z + c * (far + 3)) && wayClear(l.x, l.z, l.x + s * (far + 3), l.z + c * (far + 3), body)) far += 3;
    const worth = far - Math.abs(turn) * 4;
    if (far > 0 && worth > most) [best, most] = [{ x: l.x + s * far, z: l.z + c * far }, worth];
  }
  return best;
}

/** Off, away from `from`, by a way of its own. */
function takesFlight(l: Life, r: Rover, from: XZ, time: number): void {
  r.plan = wayOff(l, r, from);
  if (!r.plan.length) r.plan = [...r.round.stops[r.at]!.ways.slice(0, 1)];
  [r.todo, r.glanced, r.saw, r.wary, r.looked, r.away] = [[], false, time, time + R.wary, 0, undefined];
  goOn(l, true);
}

/** It takes fright at a shot, or a foe, at `from`, now. False if it is off already, or not there. */
export function bolt(l: Life, from: XZ, time: number): boolean {
  const r = l.rover!;
  if (l.mode === 'flee' || l.mode === 'gone') return false;
  if (r.back) { // (2027-01-02: it has only stopped to look back. It goes on by the way it was going, and neither cries nor looks back anew)
    if (l.t > R.glimpse) goOn(l, true);
    return false;
  }
  takesFlight(l, r, from, time);
  return true;
}

/** Turns toward (x, z) and goes, gathering way or losing it. */
function trots(l: Life, r: Rover, to: XZ, want: number, turns: number, gains: number, dt: number): void {
  const turn = wrap(Math.atan2(to.x - l.x, to.z - l.z) - l.face);
  const step = Math.max(-turns * dt, Math.min(turns * dt, turn));
  l.face += step;
  const square = Math.cos(turn - step);
  const pace = want * Math.max(0.32, 0.35 + 0.65 * square);
  r.pace += Math.max(-gains * 1.6 * dt, Math.min(gains * dt, pace - r.pace));
  if (square < 0.98 && !wayClear(l.x, l.z, l.x + Math.sin(l.face) * 0.5, l.z + Math.cos(l.face) * 0.5, 0.1)) r.pace = Math.min(r.pace, 0.15); // (coming round it would go into a corner: it turns where it stands)
  [l.vx, l.vz] = [Math.sin(l.face) * r.pace, Math.cos(l.face) * r.pace];
  [l.x, l.z] = [l.x + l.vx * dt, l.z + l.vz * dt];
  l.y = surface(l.x, l.z);
}

/** Where it shows itself again: a place out of sight of everybody, or far off. */
function comesBack(l: Life, r: Rover, me: XZ, other: XZ | undefined): boolean {
  const { stops } = r.round;
  const k = Math.floor(l.rng() * stops.length);
  const s = stops[k]!;
  if (!ofAll(me, other, (w) => off(s, w) >= R.back[0] && (off(s, w) >= R.back[1] || !sightClear(w.x, w.z, s.x, s.z)))) return false;
  Object.assign(l, { x: s.x, y: s.y, z: s.z, vx: 0, vy: 0, vz: 0, seen: 0, face: l.rng() * TAU });
  [r.at, r.from, r.plan, r.pace, r.away, r.back] = [k, k, [], 0, undefined, false];
  r.todo = [['look', between(l, [1, 3])]];
  doNext(l, r);
  return true;
}

/** One moment of its life; `other`: who else is about. True as it takes fright. */
export function liveOnRound(l: Life, dt: number, time: number, me: V3, pace: number, other?: V3): boolean {
  const r = l.rover!;
  const { def } = l;
  const { stops } = r.round;
  const d = off(l, me);
  if (l.mode === 'gone') {
    if ((l.wait -= dt) <= 0 && !comesBack(l, r, me, other)) l.wait = 1.5;
    return false;
  }
  const loud = noticed(def.habit, pace);
  const glances = l.mode === 'rest' && l.act?.startsWith('glance') === true;
  if (def.startle && d < def.startle * loud && l.mode !== 'flee' && !(glances && l.t < R.glimpse)) return takesFlight(l, r, me, time), true;
  if (l.mode === 'flee') {
    if (!r.plan.length && !r.away) { // it has come to the end of its way, and is yet to be seen: on
      r.away = straightOff(l, me);
      if (!r.away) r.plan = [nextStop(l, r, me)];
    }
    if ((r.feels -= dt) <= 0) { // as it came round it has been carried off its line, and something stands between: another way, from here
      r.feels = 0.07;
      const on = r.away ?? stops[r.plan[0]!]!;
      if (!wayClear(l.x, l.z, on.x, on.z, NARROW)) {
        [r.away, r.plan] = [undefined, wayOff(l, r, me)];
        if (!r.plan.length) r.away = straightOff(l, me);
        if (!r.plan.length && !r.away) r.plan = [nextStop(l, r, me)];
      }
    }
    const to = r.away ?? stops[r.plan[0]!]!;
    trots(l, r, to, def.speed, R.turns.runs, 11, dt);
    l.gait = r.pace > R.gaits.run ? 'run' : 'trot';
    if (r.away) {
      if (off(l, to) < 1) r.away = undefined;
    } else if (off(l, to) < 0.8 || (r.plan.length > 1 && off(l, to) < 1.3 && wayClear(l.x, l.z, stops[r.plan[1]!]!.x, stops[r.plan[1]!]!.z))) [r.from, r.at, r.plan] = [r.at, r.plan[0]!, r.plan.slice(1)];
    if ((r.looked -= dt) <= 0) {
      r.looked = 0.1;
      const [s, c] = [Math.sin(l.face), Math.cos(l.face)];
      const seen = sightClear(me.x, me.z, l.x, l.z);
      const hid = !seen && (!other || !sightClear(other.x, other.z, l.x, l.z));
      if (!r.glanced && seen && l.seen === 1 && l.t > 0.8 && d > R.looksBack && !sightClear(me.x, me.z, l.x + s * R.corner, l.z + c * R.corner)) { // a step from the corner it looks back
        r.glanced = true;
        const side = wrap(Math.atan2(me.x - l.x, me.z - l.z) - l.face) > 0 ? 'L' : 'R';
        r.todo = [[`glance${side}`, between(l, [0.9, 1.7])]];
        doNext(l, r);
        r.back = true;
        return false;
      }
      if (hid && l.t > 0.6 && d > R.hides * 0.6) l.seen = Math.min(l.seen, 0.99); // (round the corner: it is let go, over half a second, by the eye that is behind them)
      else if (l.t > (def.flight ?? 7) && ofAll(me, other, (w) => off(l, w) > R.lost)) l.seen = Math.min(l.seen, 0.99);
    }
    if (l.seen < 1) l.seen -= dt / (sightClear(me.x, me.z, l.x, l.z) ? 1.2 : 0.7);
    if (l.seen <= 0) [l.mode, l.wait, l.seen, l.gait, r.plan] = ['gone', between(l, R.goneFor), 0, undefined, []];
    return false;
  }
  l.seen = Math.min(1, l.seen + dt / 1.2);
  const watch = (def.watch ?? def.startle * 2) * loud;
  if (def.startle && d < watch && time - r.saw > R.again && !(l.act === 'pounce' && l.t < 2.2) && l.act !== 'down') { // it has seen them: it stands, and looks
    const sat = l.mode === 'rest' && (l.act === 'sit' || l.act === 'scratch');
    const at = wrap(Math.atan2(me.x - l.x, me.z - l.z) - l.face);
    r.todo = [...(sat ? ([['up', R.up]] as [string, number][]) : []), [Math.abs(at) > 1.75 && !sat ? `glance${at > 0 ? 'L' : 'R'}` : 'look', between(l, R.stares)]];
    [r.saw, r.wary, r.back, r.plan] = [time, time + R.wary, false, l.mode === 'move' ? r.plan : []];
    doNext(l, r);
    return false;
  }
  if (l.mode === 'rest') {
    if (l.act === 'pounce') { // in the air it is carried on, as far as it leaps
      const { from, to, far } = R.pounce;
      if (l.t > from && l.t <= to + dt) {
        const go = (far * Math.min(dt, l.t - from, to + dt - l.t)) / (to - from);
        [l.x, l.z] = [l.x + Math.sin(l.face) * go, l.z + Math.cos(l.face) * go];
        l.y = surface(l.x, l.z);
      }
    }
    if ((l.wait -= dt) > 0) return false;
    if (l.act === 'listen' && r.todo[0]?.[0] === 'pounce' && !wayClear(l.x, l.z, l.x + Math.sin(l.face) * 1.9, l.z + Math.cos(l.face) * 1.9, 0.25)) r.todo.shift(); // (no room for it)
    if (doNext(l, r)) return false;
    if (glances && r.away) return goOn(l, true), false;
    if (glances && r.plan.length && d < watch * 1.3 && r.glanced) return goOn(l, true), false; // round the corner
    const shy = time < r.wary ? me : null;
    if (shy && !r.glanced) r.plan = []; // (another way than it was going, if that led by them)
    if (!r.plan.length) r.plan = [nearestTo(l, r) === r.at ? nextStop(l, r, shy) : r.at];
    goOn(l);
    return false;
  }
  const to = stops[r.plan[0]!];
  if (!to) {
    r.plan = [nextStop(l, r, time < r.wary ? me : null)];
    return false;
  }
  const left = off(l, to);
  const stops_ = r.todo.length > 0;
  const want = (def.pace ?? 1.8) * (stops_ ? Math.min(1, 0.22 + left / 1.6) : 1);
  trots(l, r, to, want, R.turns.trots, 3.2, dt);
  l.gait = l.gait === 'trot' ? (r.pace > R.gaits.walk ? 'trot' : 'walk') : r.pace > R.gaits.trot ? 'trot' : 'walk';
  if (left < 3 && !stops_ && r.plan.length === 1 && l.mode === 'move' && l.t > 0.5 && r.saw < time - 4 && !l.minded) { // what it will do there, thought of as it comes
    r.todo = doings(l);
    l.minded = true;
  }
  if (left < (r.todo.length ? 0.35 : 0.9)) {
    [r.from, r.at, r.plan, l.minded] = [r.at, r.plan[0]!, r.plan.slice(1), false];
    if (!doNext(l, r) && !r.plan.length) r.plan = [nextStop(l, r, time < r.wary ? me : null)];
  }
  return false;
}

/** Of the places it knows, the one it is at (or came from, if it has been carried off its way). */
function nearestTo(l: Life, r: Rover): number {
  return off(l, r.round.stops[r.at]!) < 2.2 ? r.at : -1;
}
