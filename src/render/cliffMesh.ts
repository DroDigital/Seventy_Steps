/**
 * The faces of the land's cliffs (2026-12-22; world/coast.ts shapes them). The terrain's grid is a metre wide and wears turf and sand, and a cliff
 * drawn by it was a slope of stretched grass; so the cells a cliff goes through are drawn here instead, in rock, twice as fine, each facet flat,
 * and cut across at the beds the rock was laid down in: each bed keeps its tone the length of the coast, dipping a little as beds do, each block between two joints its
 * own, a step's foot lies in shade, and the last metre over the sea is dark with weed. The land's turf comes over the brink and lies on the tops
 * of its ledges, and its beach comes up about the foot.
 *
 * Where a cliff's cell meets one of the terrain's, the two share the terrain's own corners and nothing between them, so no crack opens
 * there: no point stands in the middle of such an edge, and no bed cuts it.
 */

import * as THREE from 'three';
import { fbm, valueNoise } from '../core/noise';
import { hash2 } from '../core/rng';
import { COAST } from '../data/coasts';
import { WORLD } from '../data/tuning';
import { strandAt, surface } from '../world/terrain';
import { CASTER } from './moonShadow';
import { LAND_CASTER } from './landCaster';
import { mixRgb, type Rgb } from './palette';

const TILE = 2; // metres per texture repeat, as the terrain's (render/terrainMesh.ts)
const GAIN = 2;
/** How far a metre cell of the coast must fall to be drawn as rock where no corner of it is on a cliff's face: with its brink and its foot in the one cell, and wherever else (turf and sand lie on nothing so steep). */
export const CLIFF_LIP = 0.9;
export const CLIFF_BANK = 0.92;
const BARE = [0.56, 0.72] as const; // how upright the ground's normal stands where it is all rock, and where turf and sand lie whole on it again
const SHEER = 0.5; // and a facet of it less upright than this is a step in the rock

const BED = { thick: 0.95, dip: [0.045, -0.03], sway: 1.7, tone: 0.3 } as const; // metres of a bed, how the beds lie across the land, how they wave, and how unlike two are
const BLOCK_TONE = 0.12; // how unlike two blocks are
const SHADE = 0.34; // how much darker the foot of a step is than its head
const WEED: Rgb = [0.5, 0.56, 0.47]; // what the sea leaves on the rock it wets, against the dry
const TIDE = [0.1, 1.3] as const; // metres above the sea it is all there, and none
const SOD = { hang: [0.25, 0.85], out: 0.14 } as const; // metres the turf hangs over the brink, by where, and how far it stands out over the rock under it

export interface CliffPlan {
  x0: number; // the chunk's corner
  z0: number;
  cells: readonly (readonly [i: number, j: number])[]; // the metre cells of the chunk its cliffs go through
  rock(i: number, j: number): boolean; // whether a cell is one, those just outside the chunk too
  normal(i: number, j: number): readonly [number, number, number]; // the terrain's own, at a corner of its grid
  ground(x: number, z: number, beach: number): Rgb; // the colour the terrain gives the ground at a point
  stone(x: number, z: number): Rgb; // the tint of the rock there
  beds: number; // how strongly its beds show
  material(): THREE.ShaderMaterial;
}

interface Point {
  x: number;
  y: number;
  z: number;
  kind: 0 | 1 | 2; // the land over it, its face, the bed of the sea before it
  beach: number;
  block: number;
  cliff: number;
  bed: number; // how high it stands among the beds
}

/** A corner of a piece of a facet. */
interface Vertex {
  p: Point;
  shade: number;
  turf: number; // how much of the land's ground lies on it
  sand: number; // and of the beach under that
  sod?: Point; // the end of the turf over the brink: the point of the face it hangs toward
}

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
const step = (a: number, b: number, v: number): number => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Where the turf that comes over the brink ends, on the way down from a point of the land to one that is not; null where it reaches no farther than that. Asked of the edge alone, so the facets either side of it agree. */
function sodEnd(land: Vertex, under: Vertex): Vertex | null {
  const [a, b] = [land.p, under.p];
  const fall = a.y - b.y;
  const hang = SOD.hang[0] + (SOD.hang[1] - SOD.hang[0]) * valueNoise(a.x / 1.7 + b.x * 0.31, a.z / 1.7 + b.z * 0.31, WORLD.seed + 61);
  if (fall <= hang + 0.15 || (b.kind === 2 && fall <= CLIFF_LIP)) return null; // (so little down to the sea's bed may be an edge of the terrain's)
  const t = hang / fall;
  const along = t + (SOD.out * (1 - t)) / (Math.hypot(b.x - a.x, b.z - a.z) || 1);
  const y = a.y - hang;
  return { p: { ...b, kind: 1, x: a.x + (b.x - a.x) * along, y, z: a.z + (b.z - a.z) * along, bed: b.bed + (y - b.y) }, shade: under.shade, turf: 0, sand: under.sand, sod: b };
}

/** Where bed `k` begins: they are laid one on another, none as thick as the next. */
const bedFrom = (k: number): number => (k + 0.7 * (hash2(k, 7, WORLD.seed) - 0.5)) * BED.thick;
/** The bed a height among them is in. */
function bedAt(bed: number): number {
  let k = Math.floor(bed / BED.thick) - 1;
  while (bedFrom(k + 1) <= bed) k++;
  return k;
}

/** The point between two where the beds change at `at`: found from the lower of the two always, so the two facets either side of an edge find the same. */
function between(a: Vertex, b: Vertex, at: number): Vertex {
  const [lo, hi] = a.p.bed < b.p.bed ? [a, b] : [b, a];
  const t = (at - lo.p.bed) / (hi.p.bed - lo.p.bed);
  const mix = (u: number, v: number): number => u + (v - u) * t;
  return { p: { ...lo.p, x: mix(lo.p.x, hi.p.x), y: mix(lo.p.y, hi.p.y), z: mix(lo.p.z, hi.p.z), bed: at }, shade: mix(lo.shade, hi.shade), turf: mix(lo.turf, hi.turf), sand: mix(lo.sand, hi.sand) };
}

/** An edge no bed cuts: one the terrain's cells may share, or that the turf lies over whole (an end of it on the land), and what divides one facet's turf from its rock. */
const whole = (a: Vertex, b: Vertex): boolean => (a.sod || b.sod ? a.sod !== b.p && b.sod !== a.p : a.p.kind === 0 || b.p.kind === 0 || (a.p.kind === 2 && b.p.kind === 2));

/** A piece's outline with a point on it wherever a bed changes. */
function ruled(piece: readonly Vertex[]): Vertex[] {
  const out: Vertex[] = [];
  piece.forEach((v, i) => {
    out.push(v);
    const next = piece[(i + 1) % piece.length]!;
    if (whole(v, next)) return;
    const [lo, hi] = [Math.min(v.p.bed, next.p.bed), Math.max(v.p.bed, next.p.bed)];
    const lines: number[] = [];
    for (let k = bedAt(lo) + 1; bedFrom(k) < hi; k++) if (bedFrom(k) > lo) lines.push(bedFrom(k));
    if (v.p.bed > next.p.bed) lines.reverse();
    for (const line of lines) out.push(between(v, next, line));
  });
  return out;
}

/** An outline so ruled parted where the beds change at `at`: what lies below, and what above; where an edge that is whole crosses it, at the lower end of that. */
function part(piece: readonly Vertex[], at: number): [Vertex[], Vertex[]] {
  const [below, above]: [Vertex[], Vertex[]] = [[], []];
  piece.forEach((v, i) => {
    const next = piece[(i + 1) % piece.length]!;
    if (v.p.bed <= at) below.push(v);
    if (v.p.bed >= at) above.push(v);
    if (v.p.bed < at && next.p.bed > at) above.push(v);
    else if (v.p.bed > at && next.p.bed < at) above.push(next);
  });
  return [below, above];
}

/** Draws a chunk's cliffs, some of their cells at a time; `done` receives the mesh, if there is anything of them to see. */
export function* cliffJob(plan: CliffPlan, done: (mesh: THREE.Mesh | null) => void): Generator<void, void> {
  const { x0, z0 } = plan;
  const sea = WORLD.seaLevel;
  const points = new Map<number, Point>();
  /** The ground at a half-metre of the chunk's grid. */
  const point = (i2: number, j2: number): Point => {
    const key = (i2 + 8) * 4096 + (j2 + 8);
    let p = points.get(key);
    if (p) return p;
    const [x, z] = [x0 + i2 * 0.5, z0 + j2 * 0.5];
    const s = strandAt(x, z);
    const y = s ? s.y : surface(x, z);
    const bed = y + BED.dip[0] * x + BED.dip[1] * z + BED.sway * (2 * fbm(x / 24, z / 24, WORLD.seed + 31, 2) - 1);
    p = { x, y, z, kind: s?.face ? 1 : s?.foot ? 2 : 0, beach: s?.beach ?? 0, block: s?.block ?? 0, cliff: s?.cliff ?? 0, bed };
    points.set(key, p);
    return p;
  };
  const [pos, nor, uv, col, splat, edge, index]: number[][] = [[], [], [], [], [], [], []];
  /** The terrain's normal over the land by the brink: at a corner of its grid its own, between them that of the corners about it that are of the land. */
  const landNormal = (p: Point): readonly [number, number, number] => {
    const [gi, gj] = [p.x - x0, p.z - z0];
    let [nx, ny, nz] = [0, 0, 0];
    for (const i of new Set([Math.floor(gi), Math.ceil(gi)])) {
      for (const j of new Set([Math.floor(gj), Math.ceil(gj)])) {
        if (point(i * 2, j * 2).kind !== 0) continue;
        const m = plan.normal(i, j);
        [nx, ny, nz] = [nx + m[0], ny + m[1], nz + m[2]];
      }
    }
    const len = Math.hypot(nx, ny, nz);
    return len > 0 ? [nx / len, ny / len, nz / len] : [0, 1, 0];
  };
  const emit = (piece: readonly Vertex[], normal: (v: Vertex) => readonly [number, number, number], at: (p: Point) => readonly [number, number], tone: number, wet: number): void => {
    const from = pos.length / 3;
    for (const v of piece) {
      const { p } = v;
      pos.push(p.x, p.y, p.z);
      nor.push(...normal(v));
      uv.push(...at(p));
      let c: Rgb = [0, 0, 0];
      if (v.turf < 1) {
        const k = GAIN * tone * v.shade;
        const stone = plan.stone(p.x, p.z);
        c = [stone[0] * k * (1 + (WEED[0] - 1) * wet), stone[1] * k * (1 + (WEED[1] - 1) * wet), stone[2] * k * (1 + (WEED[2] - 1) * wet)];
      }
      if (v.sand > 0 && v.turf < 1) c = mixRgb(c, plan.ground(p.x, p.z, 1), v.sand);
      if (v.turf > 0) c = mixRgb(c, plan.ground(p.x, p.z, 0), v.turf);
      col.push(...c);
      splat.push(v.turf);
      edge.push(v.sand);
    }
    for (let k = 1; k + 1 < piece.length; k++) index.push(from, from + k, from + k + 1);
  };
  const facet = (a: Point, b: Point, c: Point): void => {
    const all = [a, b, c];
    const top = Math.max(a.y, b.y, c.y);
    if (top < sea - 1.2 - COAST.foot[0]) return; // (too deep to be seen)
    const [ux, uy, uz, vx, vy, vz] = [b.x - a.x, b.y - a.y, b.z - a.z, c.x - a.x, c.y - a.y, c.z - a.z];
    const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const len = Math.hypot(nx, ny, nz) || 1;
    const n = [nx / len, ny / len, nz / len] as const;
    const land = all.every((p) => p.kind === 0);
    if (land && n[1] > SHEER) { // the land, bare where it is steepest
      const bank = all.map((p): Vertex => {
        const lies = step(BARE[0], BARE[1], landNormal(p)[1]);
        return { p, shade: 1, turf: lies * (1 - p.beach), sand: lies };
      });
      emit(bank, (v) => landNormal(v.p), (p) => [p.x / TILE, p.z / TILE], 1, 0);
      return;
    }
    const low = Math.min(a.y, b.y, c.y);
    const riser = clamp01((top - low - 0.4) / 2.2);
    const [mx, mz] = [(a.x + b.x + c.x) / 3, (a.z + b.z + c.z) / 3];
    // the land's ground lies on what of the face is level enough to hold it, here and there; and it, and the beach, close over a cliff that comes to nothing
    const level = low > sea + 1.1 ? step(0.8, 0.92, n[1]) : 0;
    const held = (p: Point): number => (level > 0 ? level * step(0.38, 0.62, valueNoise(p.x / 2.6, p.z / 2.6, WORLD.seed + 53)) : 0);
    const lies = step(0.64, 0.85, n[1]); // how far sand and turf would lie on it at all
    const brink = !land && all.some((p) => p.kind === 0 && all.some((q) => q.kind !== 0 && q.y < p.y)); // it goes down from the land, not up from its beach
    const piece: Vertex[] = all.map((p) => {
      const over = p.kind === 1 ? lies * step(COAST.wall + 0.3, COAST.wall + 0.02, p.cliff) : 0;
      const high = step(sea + 0.5, sea + 1.6, p.y);
      return {
        p,
        shade: 1.06 - SHADE * riser * clamp01((top - p.y) / Math.max(0.4, top - low)),
        turf: p.kind === 0 ? (brink ? 1 - p.beach : 0) : Math.max(held(p), over * high),
        sand: p.kind === 1 ? over * (1 - high) : p.kind === 2 || !brink ? lies : 1,
      };
    });
    const block = 1 + BLOCK_TONE * (2 * a.block - 1);
    const offset = Math.floor(a.block * 64) / 8; // (each block's own piece of the texture)
    const flat = n[1] > 0.72;
    const at = (p: Point): readonly [number, number] => (flat ? [p.x / TILE, p.z / TILE] : [(Math.abs(n[0]) > Math.abs(n[2]) ? p.z : p.x) / TILE + offset, p.y / TILE + offset * 3]);
    let rock: Vertex[] = piece;
    if (brink) { // the sod: from the brink a little way down, rounded over it
      const sod: Vertex[] = [];
      rock = [];
      piece.forEach((v, i) => {
        const next = piece[(i + 1) % 3]!;
        const [here, there] = [v.p.kind === 0, next.p.kind === 0];
        (here ? sod : rock).push(v);
        if (here === there) return;
        const end = here ? sodEnd(v, next) : sodEnd(next, v);
        if (end) (sod.push(end), rock.push(end));
        else if ((here ? next : v) !== sod[sod.length - 1]) sod.push(here ? next : v);
      });
      emit(ruled(sod), (v) => (v.p.kind === 0 ? landNormal(v.p) : n), at, block, 0); // (cut at the beds wherever the rock beside it is)
      if (rock.length < 3) return;
    }
    let rest = ruled(rock);
    const draw = (some: Vertex[], k: number): void => {
      if (some.length < 3) return;
      const y = some.reduce((sum, v) => sum + v.p.y, 0) / some.length;
      const wet = 1 - step(sea + TIDE[0], sea + TIDE[1], y + 0.7 * (valueNoise(mx / 3, mz / 3, WORLD.seed + 57) - 0.5));
      emit(some, () => n, at, block * (1 + BED.tone * plan.beds * (2 * hash2(k, 3, WORLD.seed) - 1)), wet);
    };
    const highest = Math.max(...rock.map((v) => v.p.bed));
    let k = bedAt(Math.min(...rock.map((v) => v.p.bed)));
    for (; bedFrom(k + 1) < highest; k++) {
      const [below, above] = part(rest, bedFrom(k + 1));
      draw(below, k);
      rest = above;
    }
    draw(rest, k);
  };

  for (const [n, [i, j]] of plan.cells.entries()) {
    const [a, b, c, d] = [point(i * 2, j * 2), point(i * 2 + 2, j * 2), point(i * 2, j * 2 + 2), point(i * 2 + 2, j * 2 + 2)];
    const m = point(i * 2 + 1, j * 2 + 1);
    const [ab, ac, bd, cd] = [plan.rock(i, j - 1), plan.rock(i - 1, j), plan.rock(i + 1, j), plan.rock(i, j + 1)]; // the sides whose middle stands
    if (ab && ac && bd && cd) {
      const [pab, pac, pbd, pcd] = [point(i * 2 + 1, j * 2), point(i * 2, j * 2 + 1), point(i * 2 + 2, j * 2 + 1), point(i * 2 + 1, j * 2 + 2)];
      for (const [q00, q10, q01, q11] of [[a, pab, pac, m], [pab, b, m, pbd], [pac, m, c, pcd], [m, pbd, pcd, d]] as const) {
        if (Math.abs(q00.y - q11.y) < Math.abs(q10.y - q01.y)) (facet(q00, q01, q11), facet(q00, q11, q10)); // parted along the leveller of its diagonals: the crest of a block, not across it
        else (facet(q00, q01, q10), facet(q10, q01, q11));
      }
    } else {
      const ring = [a, ...(ac ? [point(i * 2, j * 2 + 1)] : []), c, ...(cd ? [point(i * 2 + 1, j * 2 + 2)] : []), d, ...(bd ? [point(i * 2 + 2, j * 2 + 1)] : []), b, ...(ab ? [point(i * 2 + 1, j * 2)] : [])];
      ring.forEach((p, k) => facet(m, p, ring[(k + 1) % ring.length]!));
    }
    if (n % 16 === 15) yield;
  }
  if (!index.length) return;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('aSplat', new THREE.Float32BufferAttribute(splat, 1));
  geo.setAttribute('aEdge', new THREE.Float32BufferAttribute(edge, 1));
  geo.setIndex(index);
  geo.computeBoundingSphere();
  yield;
  const face = new THREE.Mesh(geo, plan.material());
  face.layers.enable(LAND_CASTER);
  face.layers.enable(CASTER); // (2026-12-28: the beach under a cliff lay in the moon that the cliff stood before)
  done(face);
}
