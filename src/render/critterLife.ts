/**
 * How the small lives live, moment to moment (playtest round 18; data/fauna.ts). A bird sits on its
 * perch turning its head, and at the investigator's approach (twice as far if they run), a shot or a
 * blow struck near it, takes wing away from them, climbing, until the dark has it. A rat dashes about
 * its haunt and bolts into a crack when come upon; a bat loops about its tree; moths circle their
 * lamp; a firefly drifts and blinks; a cat sits, strolls a little way now and then, and slinks off
 * when come too close (from a wall top, in one leap down to the ground beside it). Gone, a critter comes
 * back to its haunt once the investigator is well away, showing again over a moment. Pure: no Three.js.
 *
 * 2026-12-31, as they were given bodies (render/models/lifeBodies.ts): what goes on legs goes where it faces, turning as it goes,
 * and gets up before it does; no rat or cat runs through a wall (world/wayClear.ts); a cat on a wall leaps off it, where it sank
 * through it, and one on a roof with no way down keeps its place; a bird gathers way as it takes wing. A scene's own (`nest.set`)
 * keep their places.
 *
 * 2027-01-02: and how all of them hold still for the thing in the night sky (`hold`; docs/OUTSIDENESS.md 4.3).
 */

import type { V3 } from '../core/geom';
import { createRng, type Rng } from '../core/rng';
import { CRITTERS, type Critter } from '../data/fauna';
import { FAUNA } from '../data/tuning';
import type { Nest } from '../world/haunts';
import { surface } from '../world/terrain';
import { wayClear } from '../world/wayClear';

export type Mode = 'rest' | 'move' | 'flee' | 'gone';

export interface Life extends V3 {
  nest: Nest;
  def: Critter;
  vx: number; // m/s
  vy: number;
  vz: number;
  mode: Mode;
  t: number; // seconds in this mode (below 0: about to go)
  wait: number; // seconds before its next doing
  to: { x: number; z: number } | null; // where it runs or strolls to
  look: 1 | -1; // which way it faces at rest, on a sprite's sheet...
  face: number; // ...and in the world (radians): what goes on legs goes that way
  fall?: number; // off a wall in a leap: seconds from the top of it to the ground
  seen: number; // 0..1: how much of it shows (a firefly: how brightly it glows)
  phase: number; // its own rhythm
  high: boolean; // sitting up on something (a cat on a wall)
  waiting?: boolean; // not yet carried onto its prop as drawn (render/fauna.ts, render/perches.ts): neither lives nor is drawn
  pass?: number; // crossing the sky (a flock passing over): seconds it takes, and then it is gone for good
  homeless?: boolean; // what it sat on is broken (systems/breakables.ts): once gone it does not come back
  held?: 'stands' | 'turned'; // everything holds still (`hold`): it has stopped, or has turned already...
  gazes?: Way; // ...and looks that way, and at nobody
  dim?: number; // 0..1: how much there is of what is on the wing then, or glows, as it goes out and comes again
  rng: Rng;
}

/** A way to look, of the world's: round from south, and up from the level (radians). */
export interface Way { readonly yaw: number; readonly pitch: number }

const GOLDEN = 0.6180339887;
const GRAVITY = 13; // m/s², of a cat's leap: a little under a stone's, for a body that lets itself down
const SPRING = 1.7; // m/s it goes up as it leaves a wall
const RISE = 0.62; // seconds a cat takes to get up before it strolls
const GATHER = 0.55; // seconds a bird takes to come to its pace
const TURNS = { prowl: 2.6, scurry: 13, flee: 11 } as const; // radians a second what goes on legs turns at: at a stroll, dashing about, bolting
const TRIES = 7; // ways it looks for one that is clear before it stays where it is
/** Everything holds still: between how many seconds after it began one turns to where the thing hangs; how far off its way a cat must be lying for that to go a step toward it, and how long a step; in how many seconds what is on the wing goes out, and is there again. */
const HOLDS = { turns: [0.5, 3.4], past: 0.9, step: 0.9, dims: 1.2, returns: 6 } as const;

export function birth(nest: Nest): Life {
  const rng = createRng(nest.seed);
  const high = nest.y - surface(nest.x, nest.z) > 0.4;
  return { x: nest.x, y: nest.y, z: nest.z, nest, def: CRITTERS[nest.critter], vx: 0, vy: 0, vz: 0, mode: 'rest', t: 0, wait: 1 + rng() * 5, to: null, look: rng() < 0.5 ? 1 : -1, face: nest.yaw ?? ((nest.seed * GOLDEN) % 1) * Math.PI * 2, seen: 1, phase: rng() * 100, high, rng };
}

const between = (rng: Rng, [lo, hi]: readonly [number, number]): number => lo + (hi - lo) * rng();

/** A bird of a flock crossing the sky: from `at`, level, at (vx, vz) m/s, for `seconds`. */
export function passing(nest: Nest, vx: number, vz: number, seconds: number): Life {
  return { ...birth(nest), vx, vz, mode: 'flee', t: -createRng(nest.seed + 1)() * 0.4, seen: 0, pass: seconds };
}

/** Whether it goes round a tree or a lamp, or is a light in the grass. */
const hovers = ({ def, nest }: Life): boolean => def.habit === 'orbit' || def.habit === 'drift' || (def.habit === 'flit' && nest.set?.pose !== 'hang'); // (one that hangs is asleep)

/** There is more of one of those, or less. */
function dims(l: Life, by: number): void {
  l.dim = Math.max(0, Math.min(1, (l.dim ?? 1) + by));
  l.seen = l.def.habit === 'drift' ? l.seen * l.dim : l.dim; // (a firefly has its own glow)
}

/** Turns what goes on legs toward (dx, dz) at `rate` radians a second at the most; how squarely it faces it then (1: straight at it). */
function steer(l: Life, dx: number, dz: number, rate: number, dt: number): number {
  const off = Math.atan2(dx, dz) - l.face;
  const left = Math.atan2(Math.sin(off), Math.cos(off));
  const step = Math.max(-rate * dt, Math.min(rate * dt, left));
  l.face += step;
  return Math.cos(left - step);
}

/** Seconds a cat that leaps off at `y` takes to the ground `down` metres under it. */
const fallOf = (down: number): number => (SPRING + Math.sqrt(SPRING * SPRING + 2 * GRAVITY * Math.max(0, down))) / GRAVITY;

/** The way off, of those that lead away along (ux, uz), that what goes on legs can take: over the ground, or down off what it sits on; none if all are shut. */
function wayOff(l: Life, ux: number, uz: number): { x: number; z: number } | null {
  const run = l.def.speed * (l.high ? fallOf(l.y - surface(l.x, l.z)) : 1);
  for (let i = 0; i < TRIES; i++) {
    const turn = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.45 + (l.rng() - 0.5) * 0.3;
    const [s, c] = [Math.sin(turn), Math.cos(turn)];
    const way = { x: ux * c - uz * s, z: ux * s + uz * c };
    if (wayClear(l.x, l.z, l.x + way.x * run, l.z + way.z * run)) return way;
  }
  return null;
}

/** Sends it off, away from `from`, if it minds such things and is not already going: true if it went. */
export function startle(l: Life, from: V3): boolean {
  if (!l.def.startle || l.mode === 'flee' || l.mode === 'gone' || (l.nest.set?.minds === 'nothing' && !l.homeless)) return false;
  const d = Math.hypot(l.x - from.x, l.z - from.z) || 1;
  const away = { x: (l.x - from.x) / d, z: (l.z - from.z) / d };
  let way = away;
  if (l.def.habit === 'perch') {
    const turn = (l.rng() - 0.5) * 1.1; // not quite straight away
    const [s, c] = [Math.sin(turn), Math.cos(turn)];
    way = { x: away.x * c - away.z * s, z: away.x * s + away.z * c };
    l.vy = 1.6 + l.rng() * 1.4;
  } else {
    const off = wayOff(l, away.x, away.z);
    if (!off && l.high && !l.homeless) return false; // up on a roof with no way down: it looks at whoever is there, and stays
    way = off ?? away;
    l.vy = l.high ? SPRING : 0;
    if (l.high) l.fall = fallOf(l.y - surface(l.x + way.x * l.def.speed * 0.5, l.z + way.z * l.def.speed * 0.5));
  }
  [l.vx, l.vz] = [way.x * l.def.speed, way.z * l.def.speed];
  [l.mode, l.t, l.to] = ['flee', -0.08 - l.rng() * 0.27, null]; // a flock goes a beat apart
  return true;
}

/** Where a looping, circling or drifting critter is at `time`. */
function wander(l: Life, time: number, dt: number): void {
  const [n, R, p, t] = [l.nest, l.def.reach, l.phase, time];
  let [x, y, z] = [n.x, n.y, n.z];
  if (l.def.habit === 'flit') {
    const w = l.def.speed / R;
    x += R * (0.72 * Math.sin(w * t + p) + 0.28 * Math.sin(w * 2.7 * t + p * 1.3));
    z += R * (0.72 * Math.sin(w * 0.8 * t + p * 0.7 + 1.2) + 0.28 * Math.cos(w * 2.2 * t + p));
    y += 0.3 + 1.1 * Math.sin(w * 1.3 * t + p * 0.5);
  } else if (l.def.habit === 'orbit') {
    const [a, r] = [t * (2.4 + (p % 1) * 1.6) + p, R * (0.6 + 0.4 * Math.sin(t * 1.7 + p))];
    x += Math.cos(a) * r + 0.06 * Math.sin(t * 23 + p);
    z += Math.sin(a) * r;
    y += 0.25 * Math.sin(t * 2.3 + p) + 0.05 * Math.sin(t * 31 + p);
  } else {
    x += R * (0.6 * Math.sin(0.23 * t + p) + 0.4 * Math.sin(0.51 * t + 2 * p));
    z += R * (0.6 * Math.cos(0.19 * t + 1.7 * p) + 0.4 * Math.sin(0.43 * t + p));
    y += 0.5 + 0.5 * (1 + Math.sin(0.37 * t + p));
    const on = ((t + p) % (2.2 + (p % 1) * 2)) / 1.3; // it glows a second or so, every few
    l.seen = on < 1 ? Math.sin(on * Math.PI) : 0;
  }
  if (dt > 0) [l.vx, l.vy, l.vz] = [(x - l.x) / dt, (y - l.y) / dt, (z - l.z) / dt];
  [l.x, l.y, l.z, l.mode] = [x, y, z, 'move'];
}

const PASS_FADE = 1.5; // seconds one that goes takes to be lost in the dark

/** Seconds one that takes fright is in sight. */
function sightOf(l: Life): number {
  if (l.pass) return l.pass;
  if (l.def.habit === 'perch') return FAUNA.flight;
  return l.def.habit === 'prowl' ? 1.9 + (l.fall ?? 0) : 1.1;
}

/** On its way out of sight. */
function flee(l: Life, dt: number): void {
  if (l.t < 0) { // about to go: it turns to its way
    if (!l.pass) steer(l, l.vx, l.vz, TURNS.flee, dt);
    return;
  }
  const out = sightOf(l);
  const fade = Math.min(PASS_FADE, out);
  if (l.pass) {
    l.vy = 0.3 * Math.sin(l.t * 1.3 + l.phase); // it rides the air
    [l.x, l.y, l.z] = [l.x + l.vx * dt, l.y + l.vy * dt, l.z + l.vz * dt];
    l.seen = Math.min(1, l.t / fade); // out of the dark...
  } else if (l.def.habit === 'perch') {
    const turn = (l.phase % 1 < 0.5 ? -0.25 : 0.25) * dt; // it banks as it goes
    [l.vx, l.vz] = [l.vx * Math.cos(turn) - l.vz * Math.sin(turn), l.vx * Math.sin(turn) + l.vz * Math.cos(turn)];
    l.vy = Math.max(0.4, l.vy - 0.35 * dt);
    const way = 0.35 + 0.65 * Math.min(1, l.t / GATHER);
    [l.x, l.y, l.z] = [l.x + l.vx * way * dt, l.y + l.vy * (0.6 + 0.4 * way) * dt, l.z + l.vz * way * dt];
    l.face = Math.atan2(l.vx, l.vz);
  } else {
    const [ground, falling] = [surface(l.x, l.z), l.fall !== undefined && l.t < l.fall];
    const square = steer(l, l.vx, l.vz, TURNS.flee, dt);
    const pace = l.def.speed * (falling ? 1 : Math.max(0.3, square) * Math.min(1, 0.4 + l.t * 3));
    [l.x, l.z] = [l.x + Math.sin(l.face) * pace * dt, l.z + Math.cos(l.face) * pace * dt];
    if (falling) {
      l.y += l.vy * dt;
      l.vy -= GRAVITY * dt;
    }
    l.y = falling ? Math.max(l.y, ground) : surface(l.x, l.z);
  }
  l.seen = Math.min(l.seen, 1 - Math.max(0, Math.min(1, (l.t - out + fade) / fade))); // ...and the dark takes it
  if (l.t >= out) [l.mode, l.wait, l.seen, l.fall] = ['gone', between(l.rng, FAUNA.goneFor), 0, undefined];
}

/** Somewhere about its haunt that it can go to, if any it thinks of is to be had. */
function somewhere(l: Life): { x: number; z: number } | null {
  for (let i = 0; i < TRIES; i++) {
    const [a, r] = [l.rng() * Math.PI * 2, l.def.reach * Math.sqrt(l.rng())];
    const to = { x: l.nest.x + Math.sin(a) * r, z: l.nest.z + Math.cos(a) * r };
    if (Math.hypot(to.x - l.x, to.z - l.z) > 0.6 && wayClear(l.x, l.z, to.x, to.z)) return to;
  }
  return null;
}

/** Idling about its haunt: a head turned, a dash, a stroll. */
function idle(l: Life, dt: number): void {
  l.seen = Math.min(1, l.seen + dt / FAUNA.fade);
  const runs = l.def.habit === 'scurry';
  if (l.mode === 'move' && l.to) {
    if (l.t < 0) return; // getting up
    const [dx, dz] = [l.to.x - l.x, l.to.z - l.z];
    const d = Math.hypot(dx, dz);
    if (d < 0.15) [l.mode, l.t, l.to, l.vx, l.vz, l.wait] = ['rest', 0, null, 0, 0, runs ? between(l.rng, [1, 5]) : between(l.rng, [6, 16])];
    else {
      const square = steer(l, dx, dz, runs ? TURNS.scurry : TURNS.prowl, dt);
      const pace = (runs ? l.def.speed * 0.8 : 0.9) * Math.max(0.12, square) * Math.min(1, 0.25 + l.t * (runs ? 5 : 1.6)) * Math.min(1, 0.35 + d * (runs ? 1.4 : 1.1)); // (it gathers way, and slows as it comes there)
      const step = Math.min(d, pace * dt);
      [l.vx, l.vz] = [Math.sin(l.face) * pace, Math.cos(l.face) * pace];
      [l.x, l.z] = [l.x + Math.sin(l.face) * step, l.z + Math.cos(l.face) * step];
      l.y = surface(l.x, l.z);
    }
    return;
  }
  if ((l.wait -= dt) > 0) return;
  const walks = !l.nest.set && (runs || (l.def.habit === 'prowl' && !l.high));
  const to = walks ? somewhere(l) : null;
  if (to) [l.mode, l.t, l.to] = ['move', runs ? 0 : -RISE, to];
  else {
    const turns = l.rng() < 0.4;
    [l.look, l.wait] = [turns ? (-l.look as 1 | -1) : l.look, between(l.rng, [1.5, 5])]; // it looks the other way
    if (turns && l.def.habit === 'perch' && !l.nest.slope) l.face = l.nest.yaw === undefined ? l.face + l.look * (0.6 + l.rng() * 1.5) : l.nest.yaw + l.look * l.rng() * 0.35;
  }
}

/** One moment of its life; `me` where the investigator stands, `pace` how fast they go (m/s). True as it takes fright. */
export function live(l: Life, dt: number, time: number, me: V3, pace: number): boolean {
  l.t += dt;
  if (hovers(l)) {
    wander(l, time, dt);
    if (l.dim !== undefined) dims(l, dt / HOLDS.returns);
    if (l.dim === 1) l.dim = undefined;
    return false;
  }
  if (l.held) [l.held, l.gazes, l.wait] = [undefined, undefined, between(l.rng, [2, 9])]; // (it is over: each goes on when it will)
  if (l.mode === 'gone') {
    if (!l.homeless && (l.wait -= dt) <= 0 && Math.hypot(me.x - l.nest.x, me.z - l.nest.z) > FAUNA.backBeyond) {
      Object.assign(l, { x: l.nest.x, y: l.nest.y, z: l.nest.z, vx: 0, vy: 0, vz: 0, face: l.nest.yaw ?? l.face, mode: 'rest', t: 0, wait: between(l.rng, [2, 6]), to: null, seen: 0 });
    }
    return false;
  }
  if (l.mode === 'flee') return flee(l, dt), false;
  const nerve = l.nest.set ? 0 : l.def.startle * (pace > 4 ? 2 : 1); // (a scene's own keep their places)
  if (nerve > 0 && Math.hypot(l.x - me.x, l.z - me.z) < nerve) return startle(l, me);
  idle(l, dt);
  return false;
}

/**
 * One moment of it while everything holds still for the thing in the night sky (render/claimQuiet.ts `CLAIM_STILL`), for `since` seconds now. What sits goes on sitting, and what ran stops where
 * it is; and then, each in its own time, they turn to where it hangs (`there`): a bird on its perch, a cat with a step toward it, a rat not at all. Nobody minds the investigator. What is on
 * the wing about a tree or a lamp, and every light in the grass, goes out, one after another. Whoever had flown goes on into the dark, and does not come back before it is over.
 */
export function hold(l: Life, dt: number, time: number, there: Way, since: number): void {
  l.t += dt;
  const own = HOLDS.turns[0] + (HOLDS.turns[1] - HOLDS.turns[0]) * ((l.phase * GOLDEN) % 1);
  if (hovers(l)) {
    wander(l, time, dt);
    return dims(l, since > own * 0.4 ? -dt / HOLDS.dims : 0);
  }
  if (l.mode === 'gone') return;
  if (l.mode === 'flee') return flee(l, dt);
  if (!l.held) {
    l.held = 'stands';
    if (l.mode === 'move') Object.assign(l, { mode: 'rest', t: 0, to: null, vx: 0, vz: 0 });
  }
  if (l.held === 'stands' && since >= own) {
    [l.held, l.gazes] = ['turned', there];
    const way = { x: Math.sin(there.yaw), z: Math.cos(there.yaw) };
    const to = { x: l.x + way.x * HOLDS.step, z: l.z + way.z * HOLDS.step };
    if (l.def.habit === 'perch' && l.nest.slope === undefined) l.face = there.yaw + ((l.phase % 1) - 0.5) * 0.5;
    else if (l.def.habit === 'prowl' && !l.high && !l.nest.set && Math.sin(l.face) * way.x + Math.cos(l.face) * way.z < Math.cos(HOLDS.past) && wayClear(l.x, l.z, to.x, to.z)) [l.mode, l.t, l.to] = ['move', -RISE, to];
  }
  if (l.mode === 'move') return idle(l, dt);
  l.seen = Math.min(1, l.seen + dt / FAUNA.fade);
}

/** Which of its frames it shows: on the move (wings beating, legs running) or at rest, and how fast they turn over. */
export function gait(l: Life): { moving: boolean; fps: number } {
  const h = l.def.habit;
  if (h === 'flit' && l.nest.set?.pose !== 'hang') return { moving: true, fps: 12 };
  if (h === 'orbit') return { moving: true, fps: 16 };
  if (l.mode === 'flee' && l.t >= 0) return { moving: true, fps: h === 'perch' ? 9 : 10 };
  if (l.mode === 'move') return { moving: true, fps: h === 'scurry' ? 10 : 5 };
  return { moving: false, fps: h === 'scurry' ? 1.5 : 0.45 };
}
