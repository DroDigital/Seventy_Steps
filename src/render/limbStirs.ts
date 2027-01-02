/**
 * The limbs on the investigator as one of them stirs of itself (docs/OUTSIDENESS.md 7.3; what and when: systems/limbs.ts; the frames: data/limbStirs.ts):
 * each frame its end is asked to be at the next place on a way of its own (playerGrowth.ts `asks`), and the flesh follows as flesh does.
 * Every way begins with a tenth of a second in which nothing of it moves, is never twice the same (the stir's own number says how), is where the
 * thing is done on the frame on which it is done, and comes home slower than it went. His shoulder is drawn a little after it and, a beat later, he
 * looks round at it (growthPosture.ts): that is all it asks of him, and nothing of his is held up. Read-only on the simulation.
 */

import * as THREE from 'three';
import { hash2 } from '../core/rng';
import { CLAIM } from '../data/claimScene';
import { COVERS, HIDES, RAPS, STILL, STIR_DEFS } from '../data/limbStirs';
import type { Game } from '../systems/components';
import { stirNow, type Stir } from '../systems/limbs';
import type { Figure } from './figures';
import { HELD } from './growthLantern';
import { faceOf } from './models/fallenFaces';
import type { Growth } from './playerGrowth';

/** One place on a limb's way: the frame it is there, degrees to his left of where he faces, metres out from him and over the ground he stands on, and how much it is held to that (0 to 1). */
export type Place = readonly [at: number, left: number, out: number, high: number, hold: number];

const LEAD = {
  ahead: 1, // frames its end is asked for before it is to be there: so far the flesh is behind what it is asked
  sudden: 2.6, // how hard it goes where it strikes; and where it only feels about...
  soft: 1,
  reach: 4, // its length at the most, of its own
  girth: 1.35, // it swells for a blow, or it would be drawn out to a thread
  after: 22, // frames after it has done a thing at which he has turned his head to it...
  looks: 62, // ...and for how long he looks
  ease: 9, // 1/s, how a limb that is called off lets go
} as const;

const rad = (deg: number): number => (deg * Math.PI) / 180;
const smooth = (x: number): number => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
/** -1 to 1, its own for the stir `seed` and the use `k` made of it. */
const own = (seed: number, k: number): number => hash2(seed, k, 73) * 2 - 1;

/** What it is at, seen from him: degrees to his left, metres off, metres over the ground he stands on. */
export interface Mark { left: number; far: number; high: number }

const HANG: readonly [number, number, number] = [72, 0.5, 0.62]; // where it hangs, by his left hand
const begins = (left = 78, high = 0.68): Place[] => [[0, ...HANG, 0], [STILL, left, 0.5, high, 0]];

/** Up from his side and onto it, now from high above and now flat; and off it again, dragged. */
function strikeWay(x: Stir, m: Mark): Place[] {
  const at = STIR_DEFS.strike.does;
  const [a, b] = [own(x.seed, 1), own(x.seed, 2)];
  const [left, far] = x.errs ? [m.left + 20 * (b < 0 ? -1 : 1), m.far * 0.82] : [m.left, m.far]; // (it goes by, and that is seen)
  const over = 0.35 + 0.5 * Math.abs(a);
  return [
    ...begins(84, 0.8), [at - 11, left + 40 * (b < 0 ? 1 : -1), 0.62 + far * 0.12, m.high * 0.8 + 0.2, 0.9], [at - 5, left + 34 * (b < 0 ? 1 : -1), 0.6 + far * 0.3, m.high + over, 1], [at, left, far, m.high + 0.1, 1], [at + 3, left - 9 * (b < 0 ? 1 : -1), far + 0.12, m.high - 0.13, 1],
    [at + 12, left - 20 * (b < 0 ? 1 : -1), Math.max(0.7, far * 0.62), m.high * 0.5, 0.8], [at + 24, 70, 0.8, 0.34, 0.35], [STIR_DEFS.strike.frames, ...HANG, 0],
  ];
}

/** Up to the flame from behind, slowly; over it, and quite still; and down again as if it had been nowhere. */
function snuffWay(x: Stir, m: Mark): Place[] {
  const [from, to] = COVERS;
  const a = own(x.seed, 1);
  return [
    ...begins(), [16, m.left + 26, m.far + 0.12, m.high + 0.06, 0.8], [from - 8, m.left + 9, m.far + 0.07, m.high + 0.27 + 0.05 * a, 1], [from, m.left, m.far + 0.01, m.high + 0.1, 1],
    [(from + to) / 2, m.left - 2 * a, m.far + 0.02, m.high + 0.085, 1], [to, m.left, m.far + 0.01, m.high + 0.1, 1], [to + 9, m.left + 12, m.far + 0.1, m.high + 0.24, 1], [to + 26, m.left + 22, 0.6, 0.5, 0.5], [STIR_DEFS.snuff.frames, ...HANG, 0],
  ];
}

/** To within a hand of it; there it waits, as a cat does; then one small push; and it is back at his side before the pieces lie. */
function toppleWay(x: Stir, m: Mark): Place[] {
  const at = STIR_DEFS.topple.does;
  const a = own(x.seed, 1);
  return [
    ...begins(74, 0.6), [13, m.left + 10 * a, Math.max(0.45, m.far - 0.24), m.high + 0.08, 1], [at - 4, m.left + 6 * a, Math.max(0.45, m.far - 0.2), m.high + 0.03, 1], [at, m.left, m.far + 0.02, m.high, 1], [at + 4, m.left - 2 * a, m.far + 0.1, m.high - 0.04, 1],
    [at + 10, m.left + 14, 0.86, m.high * 0.6 + 0.42, 1], [at + 22, 84, 0.78, 0.6, 0.6], [STIR_DEFS.topple.frames, ...HANG, 0],
  ];
}

/** Three raps, and it listens. */
function knockWay(x: Stir, m: Mark): Place[] {
  const at = STIR_DEFS.knock.does;
  const high = m.high + 0.12 * own(x.seed, 1);
  const way: Place[] = [...begins(80, 0.9), [at - 12, m.left + 12, m.far - 0.3, high + 0.1, 1]];
  for (const r of RAPS) way.push([at + r - 6, m.left + 7, m.far - 0.32, high + 0.14, 1], [at + r, m.left, m.far - 0.02, high, 1], [at + r + 3, m.left + 1, m.far - 0.1, high + 0.03, 1]);
  const last = at + RAPS.at(-1)!;
  return [...way, [last + 12, m.left + 4, m.far - 0.13, high + 0.02, 1], [last + 34, m.left + 5, m.far - 0.12, high + 0.03, 1], [STIR_DEFS.knock.frames, ...HANG, 0]];
}

/** Down onto it, and into the breast of his coat with it. */
function fetchWay(x: Stir, m: Mark): Place[] {
  const at = STIR_DEFS.fetch.does;
  const a = own(x.seed, 1);
  return [...begins(76, 0.5), [at - 9, m.left + 15 * a, m.far * 0.8, 0.42, 1], [at, m.left, m.far, m.high + 0.05, 1], [at + 4, m.left, m.far - 0.04, m.high + 0.06, 1], [at + 14, 52, 0.66, 0.78, 1], [at + 25, 24, 0.36, 1.2, 1], [at + 34, 22, 0.33, 1.16, 1], [at + 48, 50, 0.62, 0.95, 0.8], [STIR_DEFS.fetch.frames, ...HANG, 0]];
}

/** Round to it in one go, and then as stiff as a dog's nose. */
function warnWay(x: Stir, m: Mark): Place[] {
  const at = STIR_DEFS.warn.does;
  const a = own(x.seed, 1);
  return [...begins(84, 0.8), [at - 6, m.left - 24 * Math.sign(m.left), 0.9, 1.0 + 0.1 * a, 1], [at, m.left, 1.24, 1.3, 1], [at + 24, m.left + 1, 1.3, 1.33, 1], [at + 46, m.left, 1.28, 1.31, 1], [at + 60, m.left - 10, 0.95, 0.9, 0.5], [STIR_DEFS.warn.frames, ...HANG, 0]];
}

/** Over the stones as a blind man's hand goes over a face: up, along, back to something it has found, down; and off. */
function feelWay(x: Stir, m: Mark): Place[] {
  const at = STIR_DEFS.feel.does;
  const way: Place[] = [...begins(82, 0.7), [at - 12, m.left + 8, m.far - 0.16, m.high - 0.3, 1], [at, m.left + 5, m.far - 0.015, m.high - 0.24, 1]];
  let [up, along] = [-0.24, 5];
  for (let k = 0; k < 6; k++) {
    const t = at + 20 + k * 21 + 5 * own(x.seed, k + 2);
    [up, along] = [Math.min(0.5, Math.max(-0.45, up + (k === 3 ? -0.05 : 0.34 * own(x.seed, k + 10) + 0.06))), Math.min(26, Math.max(-22, along + 20 * own(x.seed, k + 20)))];
    way.push([t - 9, m.left + along * 0.6, m.far - (k % 2 ? 0.05 : 0.02), m.high + up * 0.7, 1], [t, m.left + along, (m.far - 0.015) / Math.cos(rad(along)), m.high + up, 1]);
  }
  return [...way, [STIR_DEFS.feel.frames - 22, m.left + 6, m.far - 0.2, 0.7, 0.6], [STIR_DEFS.feel.frames, ...HANG, 0]];
}

/** It rises, and rises, beside him, until all of it is one line, and leans (`LEANS`) to where the place is; holds so; and is let down as if somebody had sighed. */
function pointWay(x: Stir): Place[] {
  const at = STIR_DEFS.point.does;
  const a = own(x.seed, 1);
  return [...begins(80, 0.7), [24, 84 + 6 * a, 0.72, 1.1, 0.9], [at - 12, 86, 0.78, 1.8, 1], [at, 86, 0.74, 2.32, 1], [at + 16, 85, 0.72, 2.56, 1], [at + 50, 84, 0.7, 2.64, 1], [at + 84, 85, 0.71, 2.6, 1], [at + 108, 86, 0.8, 1.6, 0.7], [at + 128, 74, 0.65, 0.66, 0.35], [STIR_DEFS.point.frames, ...HANG, 0]];
}

/** Down to the face, and over the eyes from the brow, first the one and then the other. */
function closeWay(x: Stir, m: Mark): Place[] {
  const at = STIR_DEFS.close.does;
  const a = own(x.seed, 1);
  return [
    ...begins(74, 0.5), [at - 20, m.left + 10 * a, m.far * 0.8, m.high + 0.42, 1], [at - 4, m.left + 5, m.far + 0.1, m.high + 0.1, 1], [at + 9, m.left + 4, m.far - 0.06, m.high + 0.02, 1], [at + 19, m.left + 1, m.far - 0.02, m.high + 0.2, 1], [at + 29, m.left - 5, m.far + 0.1, m.high + 0.09, 1],
    [at + 42, m.left - 5, m.far - 0.06, m.high + 0.02, 1], [at + 54, m.left - 2, m.far - 0.1, m.high + 0.16, 1], [at + 70, m.left + 2, m.far * 0.82, m.high + 0.3, 1], [at + 86, 70, 0.7, 0.56, 0.5], [STIR_DEFS.close.frames, ...HANG, 0],
  ];
}

/** Both their ends beside his shoulder, over the lantern and against the sky, where whoever walks behind him sees it, round each other; the one stops, and is nudged. */
function fidgetWay(x: Stir, k: number): Place[] {
  const long = STIR_DEFS.fidget.frames;
  const [left, far, high] = [116, 0.72, 1.56];
  const way: Place[] = k ? [[0, 120, 0.5, 1.3, 0], [STILL, 120, 0.5, 1.3, 0]] : begins(104, 0.8);
  let turn = k ? Math.PI : 0;
  for (let t = 24; t < long - 54; t += 11) {
    const stops = hash2(x.seed, Math.floor(t / 33), 41) < 0.33;
    turn += stops ? (k ? 0.5 : 0.05) : 0.95 + 0.3 * own(x.seed, t);
    const r = stops && k ? 0.08 : 0.15;
    way.push([t, left + (r / far) * 57 * Math.cos(turn), far + 0.05 * Math.sin(turn * 0.6), high + r * Math.sin(turn), 1]);
  }
  return [...way, [long - 30, k ? 118 : 100, 0.66, k ? 1.35 : 0.95, 0.7], [long - 12, k ? 119 : 84, 0.54, k ? 1.3 : 0.66, 0.3], k ? [long, 120, 0.5, 1.3, 0] : [long, ...HANG, 0]];
}

/** Where a way is at the frame `at`: [left, out, high, hold], past each place at speed. */
export function placeOn(way: readonly Place[], at: number, into: [number, number, number, number]): void {
  let i = 0;
  while (i < way.length - 2 && at >= way[i + 1]![0]) i++;
  const [p, q] = [way[i]!, way[i + 1]!];
  const [o, r] = [way[Math.max(0, i - 1)]!, way[Math.min(way.length - 1, i + 2)]!];
  const long = q[0] - p[0];
  const u = Math.min(1, Math.max(0, (at - p[0]) / long));
  const [u2, u3] = [u * u, u * u * u];
  for (let k = 1; k <= 3; k++) {
    const m0 = ((q[k]! - o[k]!) / Math.max(1e-6, q[0] - o[0])) * long * (i === 0 ? 0 : 1);
    const m1 = ((r[k]! - p[k]!) / Math.max(1e-6, r[0] - p[0])) * long * (i === way.length - 2 ? 0 : 1);
    into[k - 1] = (2 * u3 - 3 * u2 + 1) * p[k]! + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * q[k]! + (u3 - u2) * m1;
  }
  into[3] = p[4] + (q[4] - p[4]) * u;
}

/** Metres its end leans to the place among the stars. */
const LEANS = 0.3;

/** Metres of the loop in which each goes to what is near. */
const BOWS: Partial<Record<Stir['kind'], number>> = { snuff: 0.42, topple: 0.34, knock: 0.36, fetch: 0.3, feel: 0.36, close: 0.34, fidget: 0.3 };

const WAYS: Readonly<Record<Exclude<Stir['kind'], 'hide' | 'fidget'>, (x: Stir, m: Mark) => Place[]>> = { strike: strikeWay, snuff: snuffWay, topple: toppleWay, knock: knockWay, fetch: fetchWay, warn: warnWay, feel: feelWay, point: pointWay, close: closeWay };

/** What he does about it: how far his shoulder is drawn after it and which way; and how much he looks at it, and where it is. */
export interface Noticed { pull: number; way: number; look: number; turn: number; nod: number }

export interface LimbStirs {
  /** Asks of each what it is at, before they are laid. */
  lead(f: Figure, growth: Growth, floor: number, dt: number): void;
  readonly noticed: Noticed;
  /** 0 to 1: they have gone up into his sleeves, and have the coat shut. */
  hides(): number;
}

export function createLimbStirs(g: Game): LimbStirs {
  const noticed: Noticed = { pull: 0, way: 0, look: 0, turn: 0, nod: 0 };
  const at: [number, number, number, number] = [0, 0, 0, 0];
  const [was, now, end] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  let led: number[] = [];

  /** What it is at, from where he stands now. */
  function markOf(x: Stir, f: Figure, yaw: number, ground: number): Mark {
    const from = f.root.position;
    const seen = (px: number, py: number, pz: number): Mark => {
      const left = Math.atan2(px - from.x, pz - from.z) - yaw;
      return { left: (Math.atan2(Math.sin(left), Math.cos(left)) * 180) / Math.PI, far: Math.hypot(px - from.x, pz - from.z), high: py - ground };
    };
    if (x.kind === 'snuff') {
      if (f.lantern) f.lantern.getWorldPosition(end);
      else end.set(from.x, ground + 0.9, from.z);
      return seen(end.x, end.y, end.z);
    }
    if (x.kind === 'close' && x.target !== null) {
      const eyes = faceOf(g, x.target);
      const m = eyes ? seen(eyes.x, eyes.y + 0.05, eyes.z) : null;
      if (m && m.far < 2.6) return { ...m, far: Math.max(0.5, m.far) };
    }
    const c = g.ecs.c;
    const [to, body] = x.target === null || x.kind === 'fetch' || x.kind === 'close' ? [] : [c.transform.get(x.target)?.pos, c.body.get(x.target)];
    if (to && body) {
      const m = seen(to.x, to.y + Math.min(1.45, body.aimHeight), to.z);
      return { ...m, far: Math.min(3.4, Math.max(0.75, m.far - body.radius * 0.7)) };
    }
    return x.spot ? seen(x.spot.x, x.kind === 'close' ? x.spot.y + 0.2 : x.spot.y, x.spot.z) : { left: HANG[0], far: 1, high: 1 };
  }
  const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
  const put = (f: Figure, yaw: number, ground: number, into: THREE.Vector3): THREE.Vector3 =>
    into.set(f.root.position.x + Math.sin(yaw + rad(at[0])) * at[1], ground + at[2], f.root.position.z + Math.cos(yaw + rad(at[0])) * at[1]);

  function ask(x: Stir, k: number, way: Place[], f: Figure, growth: Growth, yaw: number, ground: number): void {
    const q = growth.asks[k]!;
    const lets = x.over < 0 ? 1 : 1 - smooth(x.over / 20);
    placeOn(way, x.at + LEAD.ahead, at);
    const hold = at[3] * lets;
    put(f, yaw, ground, q.aim);
    const leans = x.kind === 'point' ? LEANS * smooth((x.at - 22) / 34) * smooth((STIR_DEFS.point.frames - 30 - x.at) / 40) : 0;
    q.aim.x += leans * Math.sin(CLAIM.bearing);
    q.aim.z += leans * Math.cos(CLAIM.bearing);
    now.copy(q.aim);
    placeOn(way, x.at - 1, at);
    put(f, yaw, ground, was);
    q.by.subVectors(was, now); // (its end comes the way it goes, and the rest of it is behind that)
    const quick = q.by.length();
    q.by.y += x.kind === 'snuff' || x.kind === 'close' ? 0.25 : 0.1 + 0.2 * Math.max(0, 0.1 - quick); // (down onto a flame, and onto a face)
    if (x.way) q.by.x += 0.1 * x.way.x, q.by.z += 0.1 * x.way.z;
    if (x.kind === 'point') q.by.set(-Math.sin(CLAIM.bearing) * 0.3, -1, -Math.cos(CLAIM.bearing) * 0.3);
    if (x.kind === 'warn') q.by.y = 0;
    q.by.normalize();
    const hard = x.kind === 'strike' || (x.kind === 'topple' && x.at > 20 && x.at < 40) || x.kind === 'fetch' || x.kind === 'knock';
    [q.hold, q.round, q.reach] = [hold, 0, x.kind === 'strike' ? LEAD.reach : LEAD.reach * 0.7];
    q.calm = x.at < STILL ? 1 : 0;
    q.still = x.kind === 'point' || x.kind === 'warn' ? 0.8 * hold : 0;
    q.sudden = hard ? LEAD.sudden : LEAD.soft;
    q.bow = BOWS[x.kind] ?? 0;
    if (x.kind === 'snuff') q.round = 0.045; // (its end lies down about the top of it)
    q.girth = x.kind === 'strike' ? 1 + (LEAD.girth - 1) * hold : 1;
  }

  return {
    noticed,
    hides() {
      const x = stirNow(g);
      return x?.kind === 'hide' && x.over < 0 ? smooth((x.at - HIDES[0]) / 30) * smooth((HIDES[1] - x.at) / 30) : 0;
    },
    lead(f, growth, floor, dt) {
      const x = stirNow(g);
      const { shows } = growth;
      const yaw = f.root.rotation.y;
      const ground = floor < -1e5 ? f.root.position.y : floor;
      const mine: number[] = [];
      let [pull, look] = [0, 0];
      if (x && shows[0]!.on && shows[0]!.out > 0.9) {
        if (x.kind === 'fidget') for (const k of [0, 2]) mine.push(k), ask(x, k, fidgetWay(x, k), f, growth, yaw, ground);
        else if (x.kind !== 'hide') mine.push(0), ask(x, 0, WAYS[x.kind](x, markOf(x, f, yaw, ground)), f, growth, yaw, ground);
        const d = STIR_DEFS[x.kind];
        const since = x.at - d.does;
        pull = mine.length && x.over < 0 ? growth.asks[mine[0]!]!.hold * (x.kind === 'strike' ? 1 : x.kind === 'fidget' ? 0.15 : 0.5) : 0;
        look = x.over < 0 ? smooth((since - LEAD.after) / 16) * smooth((LEAD.after + LEAD.looks - since) / 18) : 0;
        if (mine.length) {
          growth.tip(mine[0]!, end);
          noticed.way = wrap(Math.atan2(end.x - f.root.position.x, end.z - f.root.position.z) - yaw);
          noticed.turn += (Math.max(-0.5, Math.min(1.15, noticed.way)) - noticed.turn) * Math.min(1, 8 * dt);
          noticed.nod += (Math.max(-0.45, Math.min(0.5, (1.55 - (end.y - ground)) * 0.5)) - noticed.nod) * Math.min(1, 8 * dt);
        } else [noticed.turn, noticed.nod] = [0.7, 0.4]; // (to his empty sleeve)
      }
      noticed.pull += (pull - noticed.pull) * Math.min(1, LEAD.ease * dt);
      noticed.look += (look - noticed.look) * Math.min(1, LEAD.ease * dt);
      for (const k of led) if (!mine.includes(k) && k !== HELD.limb) Object.assign(growth.asks[k]!, { hold: 0, still: 0, calm: 0, round: 0, reach: 1, sudden: 1, bow: 0, girth: 1 }); // (it is nobody's again)
      led = mine;
    },
  };
}
