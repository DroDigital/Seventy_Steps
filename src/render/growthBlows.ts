/**
 * The limbs on the investigator as they strike (docs/OUTSIDENESS.md 7.3; the blows: systems/limbs.ts; their frames: data/limbBlows.ts): each frame
 * their ends are asked to be at the next place on a way of their own (playerGrowth.ts `asks`), and the flesh follows as flesh does. Every way begins
 * with a tenth of a second in which nothing of them moves, goes out in a curve that is never twice the same (the blow's own number
 * says how), is where the blow lands on the frames on which it lands, and comes home after him: it drags, it feels about, and only then it hangs.
 * While one of them is at it the others keep quite still. Nothing here is asked before one strikes. Read-only on the simulation.
 */

import * as THREE from 'three';
import { hash2 } from '../core/rng';
import type { V3 } from '../core/geom';
import { LIMB_BLOWS, LIMBS, STILL } from '../data/limbBlows';
import type { Game } from '../systems/components';
import { limbActs, type LimbAct } from '../systems/limbs';
import type { Figure } from './figures';
import { HELD } from './growthLantern';
import type { Growth } from './playerGrowth';

/** One place on a limb's way: the frame it is there, degrees to his right of where he faces, metres out from him and over the ground he stands on, and how much it is held to that (0 to 1). */
export type Place = readonly [at: number, side: number, out: number, high: number, hold: number];

export const LEAD = {
  ahead: 1, // frames its end is asked for before it is to be there: so far the flesh is behind what it is asked
  sudden: 2.6,
  reach: 4.2, // its length at the most, of its own
  girth: { strikes: 1.55, lies: 1 },
  others: 0.75, // how still the rest keep
  second: { late: 4, out: 0.64, high: 0.3, side: -14 }, // the one that goes with it out of the same sleeve: after it, and not so far
  /** Where each of the six comes down about him as they keep time (growthSix.ts), and where the first does where the strong one has the lantern. */
  round: [-38, -88, -146, 162, 24, 98] as const,
  front: -12,
  turn: 27, // degrees they go on round him from one stroke to the next
} as const;

const rad = (deg: number): number => (deg * Math.PI) / 180;
/** -1 to 1, its own for the blow `seed` and the use `k` made of it. */
const own = (seed: number, k: number): number => hash2(seed, k, 73) * 2 - 1;

/** What is struck, seen from him: degrees to his right, metres off, metres up. */
export interface Mark { side: number; far: number; high: number }

/** Across everything before him, from his left, where it comes out, to his right; over what it is meant for at the height of that. */
function handWay(seed: number, mark: Mark | null): Place[] {
  const [from, to] = LIMB_BLOWS.hand.lands[0]!;
  const [side, out] = [LIMBS.sweep, LIMB_BLOWS.hand.reach + 0.35];
  const high = mark ? Math.min(1.8, Math.max(0.35, mark.high)) : LIMBS.high;
  const [a, b, c] = [own(seed, 1), own(seed, 2), own(seed, 3)];
  return [
    [0, -72, 0.5, 0.62, 0], [STILL, -76, 0.5, 0.66, 0.1], [STILL + 5, -118 - 22 * a, 1.05 + 0.25 * b, 0.62 + 0.42 * c, 1], [from - 3, -96 - 8 * a, 2.9, high + 0.35 + 0.5 * c, 1],
    [from, -side, out, high + 0.22 * c, 1], [(from + to) / 2, 0, out + 0.1, high, 1], [to, side, out, high - 0.18 * c, 1], [to + 5, side + 34 + 12 * b, 2.7, 0.7 + 0.35 * a, 1],
    [to + 13, side + 18 * b, 1.9, 0.2, 0.9], [to + 24, 14 + 20 * a, 1.35, 0.1, 0.6], [to + 34, -48, 0.9, 0.3, 0.2], [LIMB_BLOWS.hand.back, -70, 0.6, 0.55, 0],
  ];
}

/** The one that asks nobody: up past his shoulder or round his side, onto what he has struck. */
function ownWay(seed: number, mark: Mark | null): Place[] {
  const [from, to] = LIMB_BLOWS.own.lands[0]!;
  const { side, far, high } = mark ?? { side: 0, far: 1.8, high: 1.1 };
  const [a, b] = [own(seed, 1), own(seed, 2)];
  const over = 0.45 + 0.5 * Math.abs(a); // (now from high above, now flatter)
  return [
    [0, -72, 0.5, 0.62, 0], [STILL - 1, -84, 0.55, 0.8, 0.2], [from - 4, side - 52 - 16 * b, far * 0.72 + 0.3, high + over, 1], [from, side - 5, far, high + 0.1, 1],
    [to, side + 7, far + 0.1, high - 0.2, 1], [to + 5, side + 24 + 14 * b, Math.max(0.8, far * 0.7), high * 0.55, 0.8], [LIMB_BLOWS.own.back - 3, -40, 0.8, 0.45, 0.25], [LIMB_BLOWS.own.back, -66, 0.6, 0.55, 0],
  ];
}

/** As a finger does it, and it is as long as he is: held out, and drawn in, and held out, and drawn in. */
function beckonWay(seed: number, mark: Mark | null): Place[] {
  const at = LIMB_BLOWS.beckon.lands[0]![0];
  const side = (mark?.side ?? 0) - 9 + 6 * own(seed, 1);
  const k = own(seed, 2);
  return [
    [0, -72, 0.5, 0.62, 0], [STILL, -76, 0.5, 0.66, 0.2], [at - 6, side - 26, 0.95, 1.05, 1], [at, side, 1.6, 1.42 + 0.1 * k, 1], [at + 7, side + 4, 0.92, 1.92, 1], [at + 13, side - 5 * k, 1.55, 1.5, 1],
    [at + 20, side + 6, 0.88, 1.86, 1], [at + 28, side - 18, 1.1, 1.0, 0.7], [at + 37, -52, 0.75, 0.6, 0.25], [LIMB_BLOWS.beckon.back, -70, 0.6, 0.55, 0],
  ];
}

/** Up over him with his arm, and down with it: what they mean by it is done elsewhere (growthShadows.ts). */
function raiseWay(seed: number, k: number): Place[] {
  const at = LIMB_BLOWS.shadows.lands[0]![0];
  const [a, b] = [own(seed, k * 5 + 1), own(seed, k * 5 + 2)];
  const side = [-22, -58, -96][k] ?? 0;
  return [
    [0, -72, 0.5, 0.62, 0], [STILL, -78, 0.5, 0.64, 0.2], [at - 16, side - 20, 0.85, 1.5 + 0.2 * a, 1], [at - 8, side, 0.72 + 0.12 * b, 2.72 - 0.22 * k, 1], [at - 4, side + 6 * a, 0.62, 2.8 - 0.22 * k, 1],
    [at, side * 0.7, 1.35, 0.9, 1], [at + 4, side * 0.6, 1.5 + 0.2 * b, 0.06, 1], [at + 40, side * 0.6 + 5 * a, 1.42, 0.05, 1], [at + 52, side, 1.0, 0.3, 0.4], [LIMB_BLOWS.shadows.back, -70, 0.6, 0.55, 0],
  ];
}

/** Reared up about him and brought down, three times, and each time a little further round. */
function rhythmWay(seed: number, k: number, lantern: boolean): Place[] {
  const beats = LIMB_BLOWS.rhythm.lands;
  const at = lantern && k === 0 ? LEAD.front : LEAD.round[k]!;
  const way: Place[] = [[0, at, 0.5, 0.62, 0], [STILL, at, 0.5, 0.64, 0.15], [beats[0]![0] - 18, at - 22, 0.95, 1.1 + 0.2 * own(seed, k), 1]];
  beats.forEach(([from, to], n) => {
    const side = at + LEAD.turn * n + 7 * own(seed, k * 9 + n);
    const late = 0.9 * own(seed, k * 9 + n + 4);
    way.push([from - 8, side - 14, 1.35 + 0.25 * own(seed, k * 9 + n + 2), 2.25 + 0.3 * own(seed, k * 9 + n + 3), 1]);
    way.push([from + late, side, LIMB_BLOWS.rhythm.reach - 0.25, 0.32, 1], [to, side + 2, LIMB_BLOWS.rhythm.reach - 0.3, 0.1, 1]);
  });
  const end = beats.at(-1)![1];
  way.push([end + 12, at + LEAD.turn * 2, 2.2, 0.1, 0.8], [end + 26, at, 1.1, 0.35, 0.3], [LIMB_BLOWS.rhythm.back, at, 0.6, 0.55, 0]);
  return way;
}

/** Where a way is at the frame `at`: [side, out, high, hold], past each place at speed. */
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

/** Which of them a blow is done with. */
function strikers(x: LimbAct, shown: (k: number) => boolean, lantern: boolean): number[] {
  const all = x.kind === 'rhythm' ? [0, 1, 2, 3, 4, 5] : x.kind === 'shadows' ? [0, 1, 2] : x.kind === 'hand' ? [0, 1] : [0];
  return all.filter((k) => shown(k) && !(lantern && k === HELD.limb));
}

function wayOf(x: LimbAct, k: number, mark: Mark | null, lantern: boolean): Place[] {
  if (x.kind === 'own') return ownWay(x.seed, mark);
  if (x.kind === 'hand') return handWay(x.seed, mark);
  if (x.kind === 'beckon') return beckonWay(x.seed, mark);
  return x.kind === 'shadows' ? raiseWay(x.seed, k) : rhythmWay(x.seed, k, lantern);
}

export interface LimbLead {
  /** Asks of each what its blow asks of it, before they are laid; `lantern`: the strong one has it, and keeps it out of this. */
  lead(f: Figure, growth: Growth, floor: number, lantern: boolean, dt: number): void;
}

export function createLimbLead(g: Game): LimbLead {
  const mine = new Map<number, { x: LimbAct; way: Place[] }>(); // by the limb: the blow it is at
  let busy = false;
  let quiet = 0;
  const at: [number, number, number, number] = [0, 0, 0, 0];
  const [was, now] = [new THREE.Vector3(), new THREE.Vector3()];

  /** What a blow is meant for, from where he stands. */
  function markOf(x: LimbAct, from: THREE.Vector3, yaw: number): Mark | null {
    const c = g.ecs.c;
    const [to, body] = x.target === null ? [] : [c.transform.get(x.target)?.pos, c.body.get(x.target)];
    if (!to || !body) return null;
    const [dx, dz] = [to.x - from.x, to.z - from.z];
    const far = Math.hypot(dx, dz);
    let side = yaw - Math.atan2(dx, dz); // (right of him is the way his yaw falls)
    side = Math.atan2(Math.sin(side), Math.cos(side));
    return { side: (side * 180) / Math.PI, far: Math.min(LIMB_BLOWS.own.reach, Math.max(0.9, far - body.radius * 0.35)), high: to.y - from.y + Math.min(1.7, body.aimHeight) };
  }

  const put = (from: THREE.Vector3, yaw: number, floor: number, into: THREE.Vector3): V3 =>
    into.set(from.x + Math.sin(yaw - rad(at[0])) * at[1], floor + at[2], from.z + Math.cos(yaw - rad(at[0])) * at[1]);

  return {
    lead(f, growth, floor, lantern, dt) {
      const acts = limbActs(g);
      if (!acts.length && !busy) return;
      busy = acts.length > 0;
      const { shows, asks } = growth;
      const from = f.root.position;
      const yaw = f.root.rotation.y;
      const ground = floor < -1e5 ? from.y : floor;
      const at0 = new Set<number>();
      for (const x of acts) {
        for (const k of strikers(x, (n) => shows[n]!.on && shows[n]!.out > 0.9, lantern)) {
          let m = mine.get(k);
          if (m?.x !== x) mine.set(k, (m = { x, way: wayOf(x, k, markOf(x, from, yaw), lantern) }));
          if (x.kind === 'own' && x.target !== null && x.at <= LIMB_BLOWS.own.lands[0]![1] + 4) m.way = ownWay(x.seed, markOf(x, from, yaw)); // (it goes after what he struck, wherever that is flung)
          at0.add(k);
          const q = asks[k]!;
          const second = x.kind === 'hand' && k === 1;
          const frame = x.at + LEAD.ahead - (second ? LEAD.second.late : 0);
          placeOn(m.way, frame, at);
          if (second) [at[0], at[1], at[2]] = [at[0] + LEAD.second.side, at[1] * LEAD.second.out, at[2] + LEAD.second.high];
          put(from, yaw, ground, q.aim);
          now.copy(q.aim);
          const hold = at[3];
          placeOn(m.way, frame - 2, at);
          if (second) [at[0], at[1], at[2]] = [at[0] + LEAD.second.side, at[1] * LEAD.second.out, at[2] + LEAD.second.high];
          put(from, yaw, ground, was);
          q.by.subVectors(was, now); // (its end comes the way it goes, and the rest of it is behind that)
          const quick = q.by.length();
          q.by.y += 0.12 + 0.25 * Math.max(0, 0.1 - quick);
          if (x.kind === 'beckon') q.by.set(Math.sin(yaw) * (at[2] - 1.35), -0.6 + Math.max(0, at[2] - 1.5), Math.cos(yaw) * (at[2] - 1.35)); // (from beneath as it is held out; over, as it is drawn in)
          q.by.normalize();
          q.hold = hold;
          q.still = x.at < STILL ? 1 : 0;
          [q.round, q.reach, q.sudden] = [0, LEAD.reach, LEAD.sudden];
          q.girth = LEAD.girth.lies + (LEAD.girth.strikes - LEAD.girth.lies) * Math.min(1, hold * Math.max(0, x.at / STILL - 0.6));
        }
      }
      for (const k of mine.keys()) {
        if (at0.has(k)) continue;
        mine.delete(k); // (called off, or home: it is nobody's again)
        Object.assign(asks[k]!, { hold: 0, still: 0, round: 0, reach: 1, sudden: 1, girth: 1 });
      }
      quiet += ((busy ? LEAD.others : 0) - quiet) * Math.min(1, 9 * dt);
      if (!busy && quiet > 0.01) busy = true;
      shows.forEach((_, k) => {
        if (!at0.has(k) && !(lantern && k === HELD.limb)) asks[k]!.still = quiet > 0.01 ? quiet : 0;
      });
    },
  };
}
