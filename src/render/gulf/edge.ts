/**
 * The world's edge (2027-01-02; docs/SLUMBER.md; `Celephaïs`): behind and over the head of the stair the land ends, "the precipice and the abyss where all the village and all the world fell abruptly into the
 * unechoing emptiness of infinity". The village stands along it and leans out, very old, "eaten away at the edge like the moon which had commenced to wane", its peaked roofs hiding the night, and "the window-
 * panes on either side ... either broken or filmily staring". The seventy steps begin in the front of the priests' temple, that is let into the rock of it. The windows go out one after another as one climbs
 * down. Render only: geometry, in the world's frame.
 */

import * as THREE from 'three';
import { fbm } from '../../core/noise';
import { hash2 } from '../../core/rng';
import { GULF } from '../../data/gulf';
import { DUNGEON } from '../../data/tuning';
import type { Rgb } from '../palette';
import { dot, firelight, Stone, unit, type P3 } from './stone';
import type { GulfPlan } from './places';

const SEED = 4711;
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, x: number): number => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const noise = (x: number, y: number, o = 4): number => fbm(x + 300, y + 300, SEED, o) - 0.5;

const ROCK: Rgb = [0.34, 0.33, 0.36], EARTH: Rgb = [0.2, 0.17, 0.15], SAND: Rgb = [0.52, 0.45, 0.36];
const WALLS: readonly Rgb[] = [[0.2, 0.18, 0.18], [0.24, 0.21, 0.19], [0.17, 0.17, 0.19], [0.22, 0.19, 0.16]];
const ROOFS: readonly Rgb[] = [[0.13, 0.12, 0.14], [0.16, 0.12, 0.11], [0.11, 0.12, 0.13]];
const PANES: readonly Rgb[] = [[0.62, 0.6, 0.5], [0.5, 0.55, 0.58], [0.7, 0.58, 0.38]];

/** How far back from the front of the temple the edge has been eaten at `u` metres aside from it, and how high it stands there over the head of the steps. */
export function lipAt(u: number): { back: number; top: number } {
  const near = smooth(7, 20, Math.abs(u));
  const bites = Math.max(0, noise(u * 0.045, 1.5, 3) * 2.6) * 15 + Math.max(0, noise(u * 0.13, 9, 3) * 2) * 5;
  return { back: 2.5 + near * (bites - 3 + 2 * noise(u * 0.3, 4)), top: GULF.edge.top + near * (noise(u * 0.03, 20, 2) * 9) + noise(u * 0.24, 30) * 2.2 };
}

/**
 * How many metres under the head of the steps the torn land ends at `u` metres aside: it was one thing with the rest of the world, and hangs in points and ragged spurs where it came away from it, deepest about the
 * stair. (It went down a hundred and more metres everywhere, and from the lower flights was a black board across the sky, its foot ruled straight; 2027-01-02.)
 */
export function footAt(u: number): number {
  const ridge = (f: number, o: number): number => 1 - Math.min(1, Math.abs(noise(u * f, o, 3)) * 5);
  return (20 + 30 * ridge(0.023, 61) ** 2 + 17 * ridge(0.075, 67) ** 2 + 7 * ridge(0.23, 71) + 34 * Math.exp(-((u / 17) ** 2))) * (GULF.edge.deep / 110) * (1 - 0.45 * smooth(60, GULF.edge.wide, Math.abs(u)));
}

/** The world's edge and what stands on it, and the front of the temple. */
export function* edgeGeometry(plan: GulfPlan): Generator<void, THREE.BufferGeometry> {
  const { head } = plan;
  const moon = unit(GULF.moon.at);
  const [m0, m1, m2] = GULF.moon.colour;
  const fires: P3[] = [-1, 1].map((s): P3 => [head.x + s * 3.1, head.y + 3.1, head.z + 1.4]); // (the two pylons' at the head of the steps: render/stairNewels.ts)
  const light = (at: P3, n: P3): Rgb => {
    const k = Math.max(0, dot(n, moon)) * 0.46 * smooth(head.y - 46, head.y + 12, at[1]) + 0.045 * smooth(head.y - 70, head.y + 14, at[1]);
    const c: [number, number, number] = [m0 * k, m1 * k, m2 * k];
    for (const f of fires) firelight(f, [1.5, 0.72, 0.26], 24, at, n).forEach((v, i) => void (c[i] = c[i]! + v));
    return c;
  };
  const s = new Stone(light);

  // the precipice, from its broken lip down to where nothing is to be seen of it
  const { wide } = GULF.edge;
  const [rows, cols] = [74, 168];
  const room = { x: DUNGEON.cell / 2 + 0.5, low: head.y - 0.35, high: head.y + DUNGEON.height + 0.55 };
  const cliff = (r: number, c: number): P3 => {
    const t = (c / cols) * 2 - 1;
    const u = wide * Math.sign(t) * Math.abs(t) ** 1.35;
    const lip = lipAt(u);
    const v = r / rows;
    const y = head.y + lip.top - (footAt(u) + lip.top) * v ** 1.15;
    const under = head.y + lip.top - y; // metres under the lip
    const beds = noise(u * 0.02, y * 0.35, 2) * 2.6 + Math.sign(noise(u * 0.015, y * 0.16, 2)) * 0.55; // it lies in beds, the harder standing out of the softer
    const buttress = noise(u * 0.055, y * 0.012, 3) * 15 + noise(u * 0.17, y * 0.05) * 4.5;
    const hollow = 5 * Math.exp(-(((under - 9) / 7) ** 2)); // under the lip it is hollowed out, and the lip overhangs
    let z = head.z - 4 - lip.back + (under < 1.5 ? 1.6 : 0) - hollow * smooth(6, 14, Math.abs(u)) + (buttress + beds) * smooth(0, 9, under) - 0.1 * under;
    const foot = Math.exp(-((u / 12) ** 2)) * smooth(head.y + 2, head.y - 3, y) * (1 - smooth(head.y - 8, head.y - 44, y)); // what the temple stands on
    z = mix(z, head.z - 0.6 + noise(u * 0.3, y * 0.2) * 1.4, foot * 0.95);
    if (Math.abs(u) < 7.5) z = Math.min(z, head.z - 0.25); // (the steps go down there)
    else if (Math.abs(u) < room.x + 4 && y > head.y - 1) z = Math.min(z, head.z - 1);
    return [head.x + u, y, Math.min(z, head.z + 9)];
  };
  const within = (p: P3): boolean => Math.abs(p[0] - head.x) < room.x && p[1] > room.low && p[1] < room.high && p[2] > head.z - DUNGEON.cell - 1;
  s.sheet(rows, cols, cliff, (r, c) => {
    const v = r / rows, k = 0.8 + 0.5 * hash2(r, c, 3);
    const t = smooth(0.012, 0.05, v);
    return [mix(EARTH[0], ROCK[0], t) * k, mix(EARTH[1], ROCK[1], t) * k, mix(EARTH[2], ROCK[2], t) * k];
  }, (p) => p.some(within));
  yield;
  // what it was torn from: its under side, that goes back and up into the dark behind it, in spurs
  const backs = 10;
  s.sheet(backs, cols, (r, c) => {
    const from = cliff(rows, c), t = r / backs, u = from[0] - head.x;
    const hangs = Math.max(0, noise(u * 0.06, r * 0.5 + 80, 3)) * 22 * Math.sin(t * Math.PI);
    return [from[0] + noise(r * 0.9, u * 0.1) * 3 * t, mix(from[1], head.y - 9, t ** 0.7) - hangs, from[2] - 58 * t];
  }, (r, c) => { const k = 0.55 + 0.4 * hash2(r, c, 6); return [EARTH[0] * k, EARTH[1] * k, EARTH[2] * k]; });
  yield;
  // the land it was the edge of, its street and its yards
  s.sheet(7, cols, (r, c) => {
    const front = cliff(0, c), b = (1 - r / 7) * 52;
    return [front[0], front[1] + (r === 7 ? 0 : noise(front[0] * 0.07, b * 0.1) * 1.2), front[2] - b];
  }, () => EARTH);
  yield;

  // the village
  const house = (u: number, back: number, w: number, d: number, h: number, roof: number, k: number): void => {
    const lip = lipAt(u);
    const over = clamp01(1 - back / 9); // those at the very edge hang over it
    const [cx, cy, cz] = [head.x + u, head.y + lip.top - 0.8 - over * 1.4, head.z - 4 - lip.back - back - d / 2 + over * 2.2];
    const turn = (hash2(k, 1, SEED) - 0.5) * 0.7, [lean, aside] = [over * (0.1 + 0.16 * hash2(k, 2, SEED)) + 0.03, (hash2(k, 3, SEED) - 0.5) * 0.16];
    const [ct, st] = [Math.cos(turn), Math.sin(turn)];
    const put = (x: number, y: number, z: number): P3 => { // the house's own frame, leaning out over the edge and a little to one side
      const [lx, lz] = [x + aside * y, z + lean * y * (1 + 0.03 * y)];
      return [cx + lx * ct + lz * st, cy + y - lean * z * 0.6, cz - lx * st + lz * ct];
    };
    const [wall, tile] = [WALLS[k % WALLS.length]!, ROOFS[k % ROOFS.length]!];
    const [x, z, eave] = [w / 2, d / 2, 0.45];
    s.block((a, b, c) => put(a * x, b > 0 ? h : -4, c * z), wall, ['-y', '+y']);
    for (const c of [1, -1]) { // its gables look out over the edge
      const g: P3[] = [put(-x, h, c * z), put(x, h, c * z), put(0, h + roof, c * z)];
      s.face(c > 0 ? g : [g[1]!, g[0]!, g[2]!], wall);
    }
    const [sag, t] = [0.06 * roof, 0.22]; // the ridge has sunk
    for (const a of [1, -1]) {
      const [e0, e1] = [put(a * (x + eave), h - eave * (roof / x), z + eave), put(a * (x + eave), h - eave * (roof / x), -z - eave)];
      const [r0, rm, r1] = [put(0, h + roof + t, z + eave), put(0, h + roof + t - sag, 0), put(0, h + roof + t, -z - eave)];
      const em = put(a * (x + eave), h - eave * (roof / x), 0);
      for (const q of [[e0, em, rm, r0], [em, e1, r1, rm]] as P3[][]) s.face(a > 0 ? q : [...q].reverse(), tile);
      const q = [put(a * (x + eave), h - eave * (roof / x) - t, z + eave), e0, r0, put(0, h + roof - t, z + eave)];
      s.face(a > 0 ? q : [...q].reverse(), tile);
    }
    const sx = (hash2(k, 4, SEED) > 0.5 ? 1 : -1) * x * 0.45; // its stack
    s.block((a, b, c) => put(sx + a * 0.42, b > 0 ? h + roof + 1.2 : h, -z * 0.3 + c * 0.42), [0.14, 0.11, 0.11], ['-y']);
    // its windows: some broken, some staring
    const storeys = Math.max(1, Math.round(h / 3.1));
    for (let f = 0; f <= storeys; f++) for (let i = 0; i < (f === storeys ? 1 : w > 6.4 ? 3 : 2); i++) {
      if (hash2(k * 31 + f, i, SEED + 5) < 0.34) continue;
      const wx = f === storeys ? 0 : ((i + 0.5) / (w > 6.4 ? 3 : 2) - 0.5) * w * 0.8;
      const wy = f === storeys ? h + roof * 0.3 : (f + 0.58) * (h / storeys);
      const [hw, hh] = f === storeys ? [0.36, 0.5] : [0.46, 0.72];
      const k2 = hash2(k, f * 7 + i, SEED + 9);
      const glow = PANES[Math.floor(k2 * 2.99)]!, dim = 0.4 + 0.5 * hash2(k, f * 5 + i, SEED + 11);
      const [o0, o1] = GULF.edge.out;
      const out = mix(o0, o1, hash2(k, f * 3 + i, SEED + 13));
      for (const [px, py] of [[-1, -1], [0, -1], [-1, 0], [0, 0]] as const) { // four panes to each, and a bar between
        const [x0, y0] = [wx + px * hw + 0.03, wy + py * hh + 0.03];
        s.pane([put(x0, y0, z + 0.05), put(x0 + hw - 0.06, y0, z + 0.05), put(x0 + hw - 0.06, y0 + hh - 0.06, z + 0.05), put(x0, y0 + hh - 0.06, z + 0.05)], [glow[0] * dim, glow[1] * dim, glow[2] * dim], out);
      }
    }
  };
  let laid = 0;
  for (let k = 0; laid < GULF.edge.houses && k < 200; k++) {
    const t = ((k * 0.6180339) % 1) * 2 - 1;
    const u = Math.sign(t) * (4 + (wide * 0.8 - 4) * Math.abs(t) ** 1.15);
    const back = k < 20 ? 1.2 + 4 * hash2(k, 40, SEED) : 9 + 17 * hash2(k, 41, SEED);
    if (Math.abs(u + 40) < 7 && back < 16) continue; // (the church stands there)
    house(u, back, 5 + 3.2 * hash2(k, 42, SEED), 5.5 + 3 * hash2(k, 43, SEED), 4.6 + 5.2 * hash2(k, 44, SEED), 4 + 3.4 * hash2(k, 45, SEED), k);
    laid++;
    if (laid % 8 === 0) yield;
  }
  house(-40, 3, 9, 15, 8.5, 7, 301); // its church, and the steeple
  {
    const u = -40, lip = lipAt(u);
    const [cx, cy, cz] = [head.x + u + 0.6, head.y + lip.top - 2, head.z - 4 - lip.back - 2.6];
    const put = (x: number, y: number, z: number): P3 => [cx + x + 0.07 * y, cy + y, cz + z + 0.06 * y];
    s.block((a, b, c) => put(a * 2, b > 0 ? 19 : -6, c * 2), WALLS[2]!, ['-y', '+y']);
    for (const [a, b] of [[[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]], [[-1, 1], [1, 1]]] as const) s.face([put(a[0] * 2.3, 19, a[1] * 2.3), put(b[0] * 2.3, 19, b[1] * 2.3), put(0, 36, 0)], ROOFS[0]!);
    s.pane([put(-0.5, 12.6, 2.05), put(0.5, 12.6, 2.05), put(0.5, 15.2, 2.05), put(-0.5, 15.2, 2.05)], [0.4, 0.42, 0.4], 0.17);
  }
  yield;

  // The front of the priests' temple: two battered towers, and the hollow cornice over the way out on to the steps, the winged disc on it.
  const front = head.z + 0.02;
  for (const a of [-1, 1]) {
    const tower = (x: number, y: number, z: number): P3 => {
      const t = (y + 1) / 2, k = mix(1, 0.8, t);
      return [head.x + a * mix(8.9, 8.5, t) + x * 3.3 * k, mix(head.y - 5, head.y + 12.5, t), front - 2 + z * 2.9 * k];
    };
    s.block(tower, SAND, ['-y']);
    for (const [y0, y1, out] of [[12.5, 13.1, 0.1], [13.1, 14.2, 0.55]] as const) s.block((x, y, z) => [head.x + a * 8.5 + x * (2.64 + (y > 0 ? out : 0.1)), head.y + (y > 0 ? y1 : y0), front - 2 + z * (2.32 + (y > 0 ? out : 0.1))], SAND);
    for (let k = 0; k < 9; k++) { // its courses, cut in
      const y = head.y - 3 + k * 1.7;
      const t = (y - head.y + 5) / 17.5, hw = 3.3 * mix(1, 0.8, t) + 0.04;
      s.block((x, yy, z) => [head.x + a * mix(8.9, 8.5, t) + x * hw, y + yy * 0.07, front - 2 + z * (2.9 * mix(1, 0.8, t) + 0.04)], [0.3, 0.26, 0.22]);
    }
  }
  s.block((x, y, z) => [head.x + x * 6.1, head.y + (y > 0 ? 8.7 : 6.35), front - 0.9 + z * 1.1], SAND);
  s.block((x, y, z) => [head.x + x * (6.1 + (y > 0 ? 0.5 : 0)), head.y + (y > 0 ? 9.9 : 8.7), front - 0.9 + z * (1.1 + (y > 0 ? 0.55 : 0))], SAND);
  const wing = (a: number): P3[] => [[head.x + a * 0.5, head.y + 7.95, front + 0.26], [head.x + a * 4.9, head.y + 8.35, front + 0.26], [head.x + a * 4.6, head.y + 7.65, front + 0.26], [head.x + a * 3.1, head.y + 7.2, front + 0.26], [head.x + a * 0.5, head.y + 7.2, front + 0.26]];
  for (const a of [1, -1]) s.face(a < 0 ? wing(a) : wing(a).reverse(), [0.72, 0.6, 0.4]);
  s.face(Array.from({ length: 20 }, (_, i): P3 => [head.x + Math.cos((i / 20) * Math.PI * 2) * 0.62, head.y + 7.6 + Math.sin((i / 20) * Math.PI * 2) * 0.62, front + 0.32]), [0.9, 0.62, 0.3]);
  return s.geometry();
}
