/**
 * The crypt's floor, planned (2026-12-22; data/yaddithGho.ts): the burst trap-door at its middle, plates of black crust with fire in their
 * seams; the ring of its kerb and a collar of great flags; then flags of every shape out to the walls, and the cracks that run out from the
 * door between them and along the walls' feet. Metres from the hall's middle, the door toward -z. Pure.
 */

import { createRng, type Rng } from '../../core/rng';
import { CRYPT } from '../../data/yaddithGho';
import { cellOf, type XZ } from './voronoi';

export type FlagKind = 'crust' | 'kerb' | 'flag';

export interface Flag {
  kind: FlagKind;
  at: XZ;
  poly: XZ[];
  /** The heat of the joint along each edge, from a corner to the next. */
  heat: number[];
}

/** A joint: where it runs, how wide it is open and how hot it burns at each end. */
export interface Seam {
  a: XZ;
  b: XZ;
  wide: number;
  heat: readonly [number, number];
}

export interface FloorPlan {
  flags: Flag[];
  seams: Seam[];
}

const { floor, door, cracks } = CRYPT;
const TAU = Math.PI * 2;
const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
const turned = (a: number): number => a - TAU * Math.round(a / TAU);

/** A crack out from the door: where it points at each distance, and how far it goes. */
interface Crack {
  from: number;
  bend: readonly [number, number, number];
  length: number;
  main: boolean;
}

const pointing = (c: Crack, r: number): number => {
  const k = (r - door.kerb) / 10;
  return c.from + cracks.wander * (c.bend[0] * Math.sin(k * 2.1) + c.bend[1] * Math.sin(k * 4.7 + 1) * 0.5 + c.bend[2] * k * 0.4);
};

function cracksOf(rng: Rng): Crack[] {
  const bend = (): [number, number, number] => [rng() * 2 - 1, rng() * 2 - 1, rng() * 2 - 1];
  const out: Crack[] = [];
  for (let k = 0; k < cracks.count; k++) out.push({ from: Math.PI + (k * TAU) / cracks.count, bend: k ? bend() : [0.25, 0.3, 0], length: k ? lerp(...cracks.length, rng()) : cracks.length[1], main: true }); // the first to the door, straight enough to be walked along
  for (let k = 0; k < cracks.small; k++) out.push({ from: 0.42 + (k * TAU) / cracks.small + rng() * 0.5, bend: bend(), length: lerp(...cracks.smallLength, rng()), main: false });
  return out;
}

/** How far a point is round the hall's walls, 0..1, and how near them (its greater coordinate). */
const round = ([x, z]: XZ): [number, number] => {
  const m = Math.max(Math.abs(x), Math.abs(z), 1e-6);
  const [u, v] = [x / m, z / m];
  return [(v >= 1 ? 1 + u : u >= 1 ? 3 - v : v <= -1 ? 5 - u : 7 + v) / 8, m];
};

/** Sites no nearer one another than `gap`, by throwing darts in a disc or a square and letting them settle. */
function scatter(rng: Rng, gap: number, tries: number, pick: () => XZ, keep: (p: XZ) => boolean, about: readonly XZ[]): XZ[] {
  const out: XZ[] = [];
  for (let n = 0; n < tries; n++) {
    const p = pick();
    if (!keep(p)) continue;
    const near = (q: XZ): boolean => (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 < gap * gap * (0.72 + 0.56 * rng());
    if (!out.some(near) && !about.some(near)) out.push(p);
  }
  return out;
}

/** The floor of a hall whose walls' faces stand `half` metres from its middle, a few flags at a time. */
export function* planFloor(half: number, seed: number): Generator<void, FloorPlan> {
  const rng = createRng(seed);
  const ways = cracksOf(rng);
  const kinds: FlagKind[] = [];
  const sites: XZ[] = [];
  const add = (list: readonly XZ[], kind: FlagKind): void => list.forEach((p) => (sites.push(p), kinds.push(kind)));
  const ring = (r: number, n: number, turn = 0, loose = 0): XZ[] =>
    Array.from({ length: n }, (_, k) => {
      const a = ((k + turn) / n) * TAU;
      const d = r + (rng() - 0.5) * loose;
      return [Math.sin(a) * d, Math.cos(a) * d];
    });
  const kerbAt = (door.crust + door.kerb) / 2;
  const kerb = ring(kerbAt, door.stones, 0.5);
  const collar = ring(2 * door.kerb - kerbAt, door.stones, 0.5); // (as far beyond the kerb's edge as the kerb's own middle is within it: the edge between them is the door's round)
  const row = half - floor.wallRow / 2;
  const along = Math.round((row * 2) / 2.1);
  const wall: XZ[] = [0, 1, 2, 3].flatMap((s) =>
    Array.from({ length: along }, (_, k): XZ => {
      const t = -row + ((k + 0.5 + (rng() - 0.5) * 0.5) * 2 * row) / along;
      return s === 0 ? [t, row] : s === 1 ? [row, -t] : s === 2 ? [-t, -row] : [-row, t];
    }),
  );
  const inner = scatter(rng, door.plate, 900, () => {
    const [a, r] = [rng() * TAU, Math.sqrt(rng()) * (door.crust - 0.25)];
    return [Math.sin(a) * r, Math.cos(a) * r];
  }, () => true, kerb);
  const open = scatter(rng, floor.flag, 5200, () => [(rng() * 2 - 1) * (half - 1.9), (rng() * 2 - 1) * (half - 1.9)], ([x, z]) => Math.hypot(x, z) > door.collar + 0.6, [...collar, ...wall]);
  add(inner, 'crust');
  add(kerb, 'kerb');
  add([...collar, ...wall, ...open], 'flag');

  /** The crack that parts two flags, how far out, and how hot; null if none does. */
  const parted = (i: number, j: number): { wide: number; heat: number } | null => {
    if (kinds[i] !== 'flag' || kinds[j] !== 'flag') return null;
    const [p, q] = [sites[i], sites[j]];
    const r = Math.hypot((p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    let best: { wide: number; heat: number } | null = null;
    for (const c of ways) {
      const k = (r - door.kerb) / c.length;
      if (k > 1) continue;
      const side = ([x, z]: XZ): number => turned(Math.atan2(x, z) - pointing(c, Math.hypot(x, z)));
      const [a, b] = [side(p), side(q)];
      if (a > 0 === b > 0 || Math.abs(a - b) * r > 5 || Math.abs(a) > 1 || Math.abs(b) > 1) continue;
      const fade = 1 - clamp01(k) ** 1.4;
      const heat = fade * (c.main ? 0.98 : 0.72);
      if (!best || heat > best.heat) best = { wide: lerp(cracks.wide[1], cracks.wide[0], fade) * (c.main ? 1 : 0.5), heat };
    }
    const [mx, mz] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    for (const h of cracks.hearths) {
      const heat = h.heat * (1 - (Math.hypot(mx - h.x, mz - h.z) / h.r) ** 2 * 0.6);
      if (Math.hypot(mx - h.x, mz - h.z) < h.r && (!best || heat > best.heat)) best = { wide: lerp(0.1, 0.26, h.heat), heat };
    }
    const [sa, ma] = round(p);
    const [sb, mb] = round(q);
    const split = half - floor.wallRow;
    if (ma > split !== mb > split) { // the gutter at the walls' feet, burning here and there, and never before the door
      const s = (sa + sb) / 2;
      const burns = 0.5 + 0.5 * Math.sin(s * TAU * 7 + 0.6) * 0.75 + 0.25 * Math.sin(s * TAU * 17 + 2);
      const heat = clamp01((burns - (1 - cracks.gutter.share)) * 4) * cracks.gutter.heat * (Math.abs(p[0]) < 4 && p[1] < 0 ? 0 : 1);
      if (heat > 0.04 && (!best || heat > best.heat)) best = { wide: lerp(0.08, cracks.gutter.wide, heat), heat };
    }
    return best;
  };
  const jointOf = (i: number, j: number): { wide: number; heat: number } => {
    const [a, b] = i < j ? [i, j] : [j, i];
    const loose = ((Math.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1 + 1) % 1;
    const r = Math.hypot((sites[a][0] + sites[b][0]) / 2, (sites[a][1] + sites[b][1]) / 2);
    const pair = `${kinds[a]} ${kinds[b]}`;
    if (pair === 'crust crust') return { wide: lerp(0.05, 0.2, loose * loose), heat: 0.7 + 0.3 * loose };
    if (pair === 'crust kerb') return { wide: 0.2 + 0.16 * loose, heat: 0.95 };
    if (pair === 'kerb kerb') return { wide: 0.1, heat: 0.62 };
    if (pair === 'kerb flag') return { wide: 0.12, heat: 0.42 + 0.2 * loose };
    return parted(a, b) ?? { wide: lerp(...floor.joint, loose), heat: clamp01(0.4 - (r - door.kerb) * 0.11) * loose };
  };

  const bound: XZ[] = [[-half, -half], [half, -half], [half, half], [-half, half]];
  const flags: Flag[] = [];
  const seams: Seam[] = [];
  const reach = (i: number): number => (kinds[i] === 'crust' ? 4.2 : 8);
  for (let i = 0; i < sites.length; i++) {
    if (i % 24 === 0) yield;
    const c = cellOf(i, sites, bound, reach(i), (a, b) => jointOf(a, b).wide);
    if (c.poly.length < 3) continue;
    flags.push({ kind: kinds[i], at: sites[i], poly: c.poly, heat: c.of.map((j) => (j < 0 ? 0 : jointOf(i, j).heat)) });
    const whole = cellOf(i, sites, bound, reach(i), () => 0); // the joint's own line, whose it is
    whole.of.forEach((j, k) => {
      if (j <= i) return;
      const joint = jointOf(i, j);
      if (joint.heat < 0.03) return;
      seams.push({ a: whole.poly[k], b: whole.poly[(k + 1) % whole.poly.length], wide: joint.wide, heat: [joint.heat, joint.heat] });
    });
  }
  return { flags, seams: eased(seams) };
}

/** The heat of joints that meet is one where they meet. */
function eased(seams: readonly Seam[]): Seam[] {
  const key = ([x, z]: XZ): string => `${Math.round(x * 50)},${Math.round(z * 50)}`;
  const met = new Map<string, [sum: number, n: number]>();
  for (const s of seams) for (const p of [s.a, s.b]) {
    const m = met.get(key(p)) ?? [0, 0];
    met.set(key(p), [m[0] + s.heat[0], m[1] + 1]);
  }
  const at = (p: XZ): number => {
    const [sum, n] = met.get(key(p))!;
    return sum / n;
  };
  return seams.map((s) => ({ ...s, heat: [lerp(s.heat[0], at(s.a), 0.7), lerp(s.heat[1], at(s.b), 0.7)] }));
}
