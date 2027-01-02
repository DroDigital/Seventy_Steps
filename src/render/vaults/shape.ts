/**
 * The form of a boss hall's raised roof (2026-12-25; data/hallVaults.ts says which hall has which), in the hall's own frame: `u` to the
 * right of the way in, `v` along it, `h` over the floor (world/bossStages.ts). A roof is its skins, the faces seen from under it, with the
 * walls it needs over the hall's own; the ribs, trusses and frames that carry it; and the height of it over any point, which is what hangs
 * from it hung by (render/vaults/hang.ts). Pure.
 */

import { hash2 } from '../../core/rng';
import type { HallVault, VaultForm } from '../../data/hallVaults';
import { cave } from './cave';

export type P3 = readonly [u: number, v: number, h: number];

/** A face, its corners in turn, the side it is seen from, its texture's place in metres, and how much of its light it keeps. */
export interface Skin {
  pts: readonly P3[];
  toward: P3; // a way out of its seen side
  uv: readonly (readonly [number, number])[];
  k: readonly number[];
  of: 'web' | 'wall' | 'fire'; // ('fire': what burns behind a cleft of a cavern's rock, giving light of its own)
}

/** A member laid along a line, `wide` across and `deep` under it. */
export interface Rib {
  pts: readonly P3[];
  wide: number;
  deep: number;
  of: 'stone' | 'timber' | 'iron';
  k?: number;
  over?: P3; // the way its back faces (else up; of an upright, out toward the walls)
}

export interface VaultShape {
  readonly half: number; // from the middle to the walls' faces
  readonly drum: number; // the radius of a round one's drum (0: none)
  readonly nave: number; // half the breadth of a nave (0: none)
  heightAt(u: number, v: number): number;
  readonly skins: readonly Skin[];
  readonly ribs: readonly Rib[];
}

const FROM = 6; // the hall's own walls end here (data/tuning.ts DUNGEON.height), under the course that runs round them
const STEP = 1.2; // metres to a cell of a curved web
const SECTORS = 48;
const LAP = 0.06; // metres a wall goes up behind the web it meets: edge to edge, a hair of sky showed along the seam
const TAU = Math.PI * 2;

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
const mix = (a: number, b: number, k: number): number => a + (b - a) * k;

/** A roof's section, from its wall (0) to its ridge (1). */
const SECTION: Partial<Record<VaultForm, { f: (s: number) => number; kinks: readonly number[] }>> = {
  gable: { f: (s) => s, kinks: [] },
  gambrel: { f: (s) => (s < 0.3 ? (s / 0.3) * 0.62 : 0.62 + ((s - 0.3) / 0.7) * 0.38), kinks: [0.3] },
  hull: { f: (s) => Math.sqrt(1 - (1 - s) ** 2.3), kinks: [] },
  barrel: { f: (s) => Math.sqrt(1 - (1 - s) ** 2), kinks: [] },
  cove: { f: (s) => (s < 0.24 ? Math.sqrt(1 - (1 - s / 0.24) ** 2) : 1), kinks: [0.08, 0.16, 0.24] },
};

/** From `a` to `b` in steps of about `step`, with `extra` among them. */
function lines(a: number, b: number, step: number, extra: readonly number[] = []): number[] {
  const n = Math.max(1, Math.ceil((b - a) / step));
  const all = [...Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n), ...extra.filter((x) => x > a + 0.05 && x < b - 0.05)].sort((p, q) => p - q);
  return all.filter((x, i) => i === 0 || x - all[i - 1]! > 0.04 || x === b);
}

interface Patch {
  u: readonly [number, number];
  v: readonly [number, number];
  h: (u: number, v: number) => number;
  us?: readonly number[]; // where its web is creased
  vs?: readonly number[];
  step?: number;
}

/** The web of a patch: its faces, each split along the diagonal that lies in it, its texture laid by its slope. */
function web(p: Patch, shade: (h: number) => number, out: Skin[]): void {
  const [us, vs] = [lines(...p.u, p.step ?? STEP, p.us), lines(...p.v, p.step ?? STEP, p.vs)];
  const at = (i: number, j: number): P3 => [us[i]!, vs[j]!, p.h(us[i]!, vs[j]!)];
  const across = vs.map((_, j) => us.reduce<number[]>((sum, u, i) => [...sum, i ? sum[i - 1]! + Math.hypot(u - us[i - 1]!, at(i, j)[2] - at(i - 1, j)[2]) : u], []));
  const along = us.map((_, i) => vs.reduce<number[]>((sum, v, j) => [...sum, j ? sum[j - 1]! + Math.hypot(v - vs[j - 1]!, at(i, j)[2] - at(i, j - 1)[2]) : v], []));
  for (let i = 0; i + 1 < us.length; i++) for (let j = 0; j + 1 < vs.length; j++) {
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]] as const;
    const pts = c.map(([a, b]) => at(a, b));
    const steepU = Math.abs(pts[0]![2] - pts[1]![2]) + Math.abs(pts[3]![2] - pts[2]![2]) >= Math.abs(pts[0]![2] - pts[3]![2]) + Math.abs(pts[1]![2] - pts[2]![2]);
    const uv = c.map(([a, b]) => (steepU ? [vs[b]!, across[b]![a]!] : [us[a]!, along[a]![b]!]) as readonly [number, number]);
    const k = pts.map((q) => shade(q[2]));
    const mid = p.h((us[i]! + us[i + 1]!) / 2, (vs[j]! + vs[j + 1]!) / 2);
    const first = Math.abs((pts[0]![2] + pts[2]![2]) / 2 - mid) <= Math.abs((pts[1]![2] + pts[3]![2]) / 2 - mid);
    for (const t of first ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]]) out.push({ pts: t.map((x) => pts[x]!), toward: [0, 0, -1], uv: t.map((x) => uv[x]!), k: t.map((x) => k[x]!), of: 'web' });
  }
}

/** A wall over a line of the plan, from `low` up to `high`, seen from the side `toward`. */
function upright(line: readonly (readonly [number, number])[], low: (u: number, v: number) => number, high: (u: number, v: number) => number, toward: P3, shade: (h: number) => number, out: Skin[]): void {
  let run = 0;
  for (let i = 0; i + 1 < line.length; i++) {
    const [[u0, v0], [u1, v1]] = [line[i]!, line[i + 1]!];
    const len = Math.hypot(u1 - u0, v1 - v0);
    const [a, b, c, d] = [low(u0, v0), low(u1, v1), high(u1, v1), high(u0, v0)];
    if (c - b > 0.02 || d - a > 0.02) {
      const pts: P3[] = [[u0, v0, a], [u1, v1, b], [u1, v1, Math.max(c, b) + LAP], [u0, v0, Math.max(d, a) + LAP]];
      out.push({ pts, toward, uv: [[run, a], [run + len, b], [run + len, pts[2]![2]], [run, pts[3]![2]]], k: pts.map((q) => shade(q[2])), of: 'wall' });
    }
    run += len;
  }
}

/** The points of a line across a web, from (u0, v0) to (u1, v1), as it runs under it. */
const under = (h: (u: number, v: number) => number, u0: number, v0: number, u1: number, v1: number, n: number): P3[] => Array.from({ length: n + 1 }, (_, i): P3 => {
  const [u, v] = [mix(u0, u1, i / n), mix(v0, v1, i / n)];
  return [u, v, h(u, v)];
});

interface Making { a: number; vault: HallVault; skins: Skin[]; ribs: Rib[]; shade: (h: number) => number }

/** The walls over the hall's own, up to a roof of one web. */
function outer({ a, skins, shade }: Making, h: (u: number, v: number) => number, kinks: readonly number[]): void {
  const run = lines(-a, a, STEP, kinks);
  const low = (): number => FROM;
  upright(run.map((x) => [x, a] as const), low, h, [0, -1, 0], shade, skins);
  upright(run.map((x) => [x, -a] as const), low, h, [0, 1, 0], shade, skins);
  upright(run.map((x) => [a, x] as const), low, h, [-1, 0, 0], shade, skins);
  upright(run.map((x) => [-a, x] as const), low, h, [1, 0, 0], shade, skins);
}

/** Rafters, a barn's or a ship's: one section across the hall, its trusses `every` so many metres (its timbers all of one tone: where two meet they lie a few centimetres before one another, and two tones there would shimmer). */
function ridged(m: Making): (u: number, v: number) => number {
  const { a, vault: { form, spring, crown, ridge, every = 4 }, skins, ribs, shade } = m;
  const { f, kinks } = SECTION[form]!;
  const over = ridge === 'across';
  const rise = (x: number): number => spring + (crown - spring) * f(clamp01(1 - Math.abs(x) / a));
  const h = (u: number, v: number): number => rise(over ? v : u);
  const creases = [0, ...kinks.flatMap((k) => [a * (1 - k), -a * (1 - k)])];
  web({ u: [-a, a], v: [-a, a], h, us: over ? [] : creases, vs: over ? creases : [], step: form === 'hull' ? 1.2 : 3 }, shade, skins);
  outer(m, h, creases);
  const line = (at: number, xs: readonly (readonly [number, number])[]): P3[] => xs.map(([x, y]) => (over ? [at, x, y] : [x, at, y]));
  const xs = lines(-a, a, form === 'hull' ? 1.8 : 60, creases);
  const n = Math.max(2, Math.round((2 * a) / every));
  for (let i = 0; i <= n; i++) {
    const at = mix(-a + 0.25, a - 0.25, i / n);
    ribs.push({ pts: line(at, xs.map((x) => [x, rise(x)])), wide: form === 'hull' ? 0.34 : 0.6, deep: form === 'hull' ? 0.5 : 0.55, of: 'timber' }); // the rafters: a hand's breadth proud of all that is framed into them
    if (form === 'hull') continue;
    const collar = mix(spring, crown, 0.72);
    const reach = lines(0, a, 0.25).find((x) => rise(x) < collar) ?? a; // (a collar from slope to slope, a post from it to the ridge, braces up to it)
    ribs.push({ pts: line(at, [[-reach, collar], [reach, collar]]), wide: 0.32, deep: 0.45, of: 'timber' }, { pts: line(at, [[0, collar], [0, crown - 0.3]]), wide: 0.3, deep: 0.3, of: 'timber' });
    for (const s of [-1, 1]) {
      const knee = a * 0.74;
      ribs.push({ pts: line(at, [[s * knee, rise(knee) - 0.4], [s * reach * 0.62, collar - 0.46]]), wide: 0.28, deep: 0.32, of: 'timber' }); // its arched brace, straight as a carpenter's
      ribs.push({ pts: line(at, [[s * (a - 0.2), 4.7], [s * (a - 0.2), spring + 0.2]]), wide: 0.32, deep: 0.3, of: 'timber' }, { pts: line(at, [[s * (a - 0.25), 4.9], [s * (a - 3.4), rise(a - 3.4) - 0.45]]), wide: 0.26, deep: 0.3, of: 'timber' }); // its foot on the wall, and the strut from it
    }
  }
  const purlins = form === 'hull' ? [0, 0.3, 0.55, 0.78] : [0, 0.34, 0.68];
  for (const s of purlins) for (const side of s ? [-1, 1] : [1]) {
    const x = side * a * s;
    const at = (p: number): P3 => (over ? [p, x, rise(x) - (form === 'hull' ? 0.1 : 0.42)] : [x, p, rise(x) - (form === 'hull' ? 0.1 : 0.42)]);
    ribs.push({ pts: [at(-a + 0.1), at(a - 0.1)], wide: s ? 0.24 : form === 'hull' ? 0.9 : 0.34, deep: s ? 0.26 : form === 'hull' ? 0.7 : 0.4, of: 'timber' });
  }
  return h;
}

/** The Witch House's: a ridge that runs askew, one side steeper than the other, and the far of it down to where her wall leans in. */
function garret(m: Making): (u: number, v: number) => number {
  const { a, vault: { spring, crown, every = 3.4 }, skins, ribs, shade } = m;
  const ridgeAt = (u: number): number => -7.5 + 0.2 * u;
  const far = 4.2; // (render/lore/wakingAWitch.ts SLANT: her low ceiling begins here)
  const h = (u: number, v: number): number => {
    const r = ridgeAt(u);
    const top = crown + 0.07 * u;
    const s = v > r ? clamp01((far - v) / (far - r)) : clamp01((v + a) / (r + a));
    return mix(v > r ? 6 : spring + 0.02 * (u + a), top, v > r ? s ** 0.86 : s);
  };
  web({ u: [-a, a], v: [-a, a], h, vs: [far, ridgeAt(-a), ridgeAt(0), ridgeAt(a)], step: 1.6 }, shade, skins);
  outer(m, h, [far, ridgeAt(a), ridgeAt(-a)]);
  const n = Math.round((2 * a) / every);
  for (let i = 0; i <= n; i++) {
    const u = mix(-a + 0.3, a - 0.3, i / n);
    const lean = (hash2(i, 5, 23) - 0.5) * 1.3; // no two of them stand true
    const w = (x: number): number => Math.max(-a + 0.2, Math.min(a - 0.2, x));
    ribs.push({ pts: [[w(u + lean), -a + 0.1, h(u + lean, -a)], [w(u), ridgeAt(u), h(u, ridgeAt(u))], [w(u - lean * 0.6), far, 6.1]], wide: 0.3, deep: 0.42, of: 'timber' });
    if (i % 2) ribs.push({ pts: [[w(u), ridgeAt(u) - 5.2, h(u, ridgeAt(u) - 5.2) - 0.2], [w(u + lean), ridgeAt(u) + 5.6, h(u, ridgeAt(u) + 5.6) - 0.2 + lean * 0.3]], wide: 0.26, deep: 0.3, of: 'timber' });
  }
  ribs.push({ pts: [[-a + 0.1, ridgeAt(-a), h(-a, ridgeAt(-a)) - 0.36], [a - 0.1, ridgeAt(a), h(a, ridgeAt(a)) - 0.36]], wide: 0.36, deep: 0.42, of: 'timber' });
  return h;
}

/** A steeple's: the walls on up, and a spire of four slopes on them, its frames one within another. */
function spire(m: Making): (u: number, v: number) => number {
  const { a, vault: { spring, crown, every = 5 }, skins, ribs, shade } = m;
  const h = (u: number, v: number): number => mix(crown, spring, Math.max(Math.abs(u), Math.abs(v)) / a);
  web({ u: [-a, a], v: [-a, a], h, us: [0], vs: [0], step: 2.4 }, shade, skins);
  outer(m, h, [0]);
  for (const [s, t] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) ribs.push({ pts: [[s * a, t * a, spring], [0, 0, crown]], wide: 0.6, deep: 0.7, of: 'timber' }, { pts: [[s * (a - 0.3), t * (a - 0.3), 6], [s * (a - 0.3), t * (a - 0.3), spring]], wide: 0.6, deep: 0.6, of: 'timber' });
  for (let y = spring, i = 0; y < crown - 4; y += every, i++) { // its square frames, a pair of beams across each, turned at every storey
    const r = (a * (crown - y)) / (crown - spring) - 0.25;
    ribs.push({ pts: [[-r, -r, y], [r, -r, y], [r, r, y], [-r, r, y], [-r, -r, y]], wide: 0.4, deep: 0.5, of: 'timber' });
    for (const x of [-0.34, 0.34]) ribs.push({ pts: i % 2 ? [[-r, x * r, y - 0.1], [r, x * r, y - 0.1]] : [[x * r, -r, y - 0.1], [x * r, r, y - 0.1]], wide: 0.44, deep: 0.56, of: 'timber' });
    const s = Math.max(0, r - (a * every) / (crown - spring));
    for (const [p, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) for (const x of [-0.5, 0.5]) ribs.push({ pts: [[p ? p * r : x * 2 * r * 0.5, q ? q * r : x * 2 * r * 0.5, y], [p ? p * s : 0, q ? q * s : 0, y + every]], wide: 0.24, deep: 0.28, of: 'timber' });
  }
  for (const on of [-1, 1]) for (let i = 0; i <= 6; i++) { // the studs of its walls between the louvres, up into the lowest of its frames
    const x = mix(-a + 0.3, a - 0.3, i / 6) + (i === 3 ? 3.5 : 0);
    ribs.push({ pts: [[x, on * (a - 0.15), 6], [x, on * (a - 0.15), spring - 0.45]], wide: 0.3, deep: 0.3, of: 'timber' }, { pts: [[on * (a - 0.15), x, 6], [on * (a - 0.15), x, spring - 0.45]], wide: 0.3, deep: 0.3, of: 'timber' });
  }
  return h;
}

/** A dome sprung from the walls themselves, its corners down at `spring`. */
function sail(m: Making): (u: number, v: number) => number {
  const { a, vault: { spring, crown, every = 6 }, skins, ribs, shade } = m;
  const rise = crown - spring;
  const R = (2 * a * a + rise * rise) / (2 * rise);
  const h = (u: number, v: number): number => crown - R + Math.sqrt(Math.max(0, R * R - u * u - v * v));
  web({ u: [-a, a], v: [-a, a], h }, shade, skins);
  outer(m, h, []);
  const n = Math.round((2 * a) / every);
  for (let i = 1; i < n; i++) {
    const x = mix(-a, a, i / n);
    ribs.push({ pts: under(h, x, -a, x, a, 20), wide: 0.34, deep: 0.3, of: 'stone' }, { pts: under(h, -a, x, a, x, 20), wide: 0.34, deep: 0.26, of: 'stone' }); // its coffers
  }
  for (const s of [-1, 1]) ribs.push({ pts: under(h, s * (a - 0.2), -a, s * (a - 0.2), a, 20), wide: 0.5, deep: 0.5, of: 'stone' }, { pts: under(h, -a, s * (a - 0.2), a, s * (a - 0.2), 20), wide: 0.5, deep: 0.5, of: 'stone' });
  return h;
}

/** Brick arches turned between beams that lie along the hall on its pillars. */
function jack(m: Making): (u: number, v: number) => number {
  const { a, vault: { spring, crown }, skins, ribs, shade } = m;
  const edges = [-a, -16, -7, 7, 16, a];
  const h = (u: number): number => {
    const i = Math.min(edges.length - 2, Math.max(0, edges.findIndex((e) => u < e) - 1 < 0 ? (u >= a ? edges.length - 2 : 0) : edges.findIndex((e) => u < e) - 1));
    const [l, r] = [edges[i]!, edges[i + 1]!];
    const x = clamp01((u - l) / (r - l));
    return spring + (crown - spring) * ((r - l) / 14) ** 0.6 * Math.sqrt(Math.max(0, 1 - (2 * x - 1) ** 2));
  };
  for (let i = 0; i + 1 < edges.length; i++) web({ u: [edges[i]!, edges[i + 1]!], v: [-a, a], h, step: 1 }, shade, skins);
  outer(m, h, edges);
  for (const e of edges.slice(1, -1)) ribs.push({ pts: [[e, -a, spring + 0.12], [e, a, spring + 0.12]], wide: 0.6, deep: 0.62, of: 'timber' });
  for (let i = 0; i + 1 < edges.length; i++) for (let v = -a + 4.7; v < a - 1; v += 4.7) ribs.push({ pts: [[edges[i]! + 0.1, v, spring + 0.3], [edges[i + 1]! - 0.1, v, spring + 0.3]], wide: 0.07, deep: 0.07, of: 'iron' }); // the ties that hold them
  return h;
}

/** A nave between two rows of pillars (at `NAVE` either side) and an aisle beyond each, its bays where the pillars stand. */
const NAVE = 16;
const BAYS = [-18, -9, 0, 9, 18] as const;
function naved(m: Making): (u: number, v: number) => number {
  const { a, vault: { form, spring, crown, aisle = [6.2, 7.6], every = 9 }, skins, ribs, shade } = m;
  const edges = [-a, ...BAYS, a];
  const arch = (x: number, l: number, r: number, s: number, c: number): number => s + (c - s) * Math.sqrt(Math.max(0, 1 - Math.abs((2 * clamp01((x - l) / (r - l)) - 1)) ** 2.2));
  const bay = (v: number): readonly [number, number] => {
    for (let i = 0; i + 1 < edges.length; i++) if (v <= edges[i + 1]!) return [edges[i]!, edges[i + 1]!];
    return [edges[edges.length - 2]!, a];
  };
  const groined = (u: number, v: number, l: number, r: number, s: number, c: number): number => Math.max(arch(u, l, r, s, c), arch(v, ...bay(v), s, c));
  const { f, kinks } = SECTION[form] ?? SECTION.barrel!;
  const nave = (u: number, v: number): number => (form === 'groin' ? groined(u, v, -NAVE, NAVE, spring, crown) : spring + (crown - spring) * f(clamp01(1 - Math.abs(u) / NAVE)));
  const side = (u: number, v: number): number => (form === 'cove' ? aisle[1] : groined(u, v, u > 0 ? NAVE : -a, u > 0 ? a : -NAVE, aisle[0], aisle[1]));
  const h = (u: number, v: number): number => (Math.abs(u) <= NAVE ? nave(u, v) : side(u, v));
  const creases = kinks.flatMap((k) => [NAVE * (1 - k), -NAVE * (1 - k)]);
  const spans = form === 'groin' ? edges.slice(0, -1).map((e, i) => [e, edges[i + 1]!] as const) : [[-a, a] as const];
  for (const v of spans) web({ u: [-NAVE, NAVE], v, h: nave, us: [0, ...creases], step: form === 'cove' ? 3 : STEP }, shade, skins);
  const fine = lines(-a, a, STEP, BAYS);
  for (const s of [-1, 1]) {
    const [l, r] = s > 0 ? [NAVE, a] : [-a, -NAVE];
    const out = (u: number, v: number): number => side(u === NAVE * s ? u + s * 1e-6 : u, v);
    for (const v of form === 'cove' ? [[-a, a] as const] : edges.slice(0, -1).map((e, i) => [e, edges[i + 1]!] as const)) web({ u: [l, r], v, h: out, step: STEP }, shade, skins);
    upright(fine.map((v) => [s * NAVE, v] as const), (u, v) => out(u, v), nave, [-s, 0, 0], shade, skins); // the nave's own wall over its pillars
    upright(fine.map((v) => [s * a, v] as const), () => FROM, out, [-s, 0, 0], shade, skins);
    for (const end of [-1, 1]) upright(lines(l, r, STEP).map((u) => [u, end * a] as const), () => FROM, out, [0, -end, 0], shade, skins);
  }
  for (const end of [-1, 1]) upright(lines(-NAVE, NAVE, STEP, creases).map((u) => [u, end * a] as const), () => FROM, nave, [0, -end, 0], shade, skins);
  if (form === 'cove') { // a study's: beams across, a deep grid of them, and a moulding where the cove leaves the wall
    const top = NAVE * 0.76;
    for (let v = -a + every / 2; v < a; v += every) ribs.push({ pts: lines(-NAVE, NAVE, 60, creases).map((u): P3 => [u, v, nave(u, v)]), wide: 0.42, deep: 0.5, of: 'timber' });
    for (let u = -top; u <= top + 0.01; u += top / 3) ribs.push({ pts: [[u, -a, crown], [u, a, crown]], wide: 0.32, deep: 0.38, of: 'timber', k: 0.94 });
    for (const s of [-1, 1]) for (const [y, w] of [[spring, 0.4], [aisle[1] + 0.2, 0.34]] as const) ribs.push({ pts: [[s * (NAVE - 0.1), -a, y], [s * (NAVE - 0.1), a, y]], wide: w, deep: 0.36, of: 'timber' });
    for (const s of [-1, 1]) for (const v of BAYS) ribs.push({ pts: [[s * NAVE, v, aisle[1]], [s * a, v, aisle[1]]], wide: 0.36, deep: 0.36, of: 'timber', k: 0.92 });
    return h;
  }
  for (const v of form === 'groin' ? BAYS : lines(-a + every / 2, a - every / 2, every)) ribs.push({ pts: Array.from({ length: 25 }, (_, i): P3 => { const u = mix(-NAVE, NAVE, i / 24); return [u, v, arch(u, -NAVE, NAVE, spring, crown)]; }), wide: 0.8, deep: 0.62, of: 'stone' }); // the great arches
  for (const s of [-1, 1]) {
    const [l, r] = s > 0 ? [NAVE, a] : [-a, -NAVE];
    for (const v of BAYS) ribs.push({ pts: Array.from({ length: 11 }, (_, i): P3 => { const u = mix(l, r, i / 10); return [u, v, arch(u, l, r, aisle[0], aisle[1])]; }), wide: 0.5, deep: 0.42, of: 'stone', k: 0.95 });
    for (const [j, e] of edges.slice(0, -1).entries()) {
      ribs.push({ pts: Array.from({ length: 11 }, (_, i): P3 => { const v = mix(e, edges[j + 1]!, i / 10); return [s * NAVE, v, arch(v, e, edges[j + 1]!, aisle[0], aisle[1])]; }), wide: 0.95, deep: 0.55, of: 'stone' }); // the arcade
    }
    for (const v of BAYS) ribs.push({ pts: [[s * (NAVE - 0.3), v, 6], [s * (NAVE - 0.3), v, spring]], wide: 0.55, deep: 0.5, of: 'stone' }); // and the shafts that go up from it to them
    ribs.push({ pts: [[s * (NAVE - 0.12), -a, aisle[1] + 0.55], [s * (NAVE - 0.12), a, aisle[1] + 0.55]], wide: 0.4, deep: 0.3, of: 'stone', k: 1.05 });
  }
  if (form === 'groin') for (const [j, e] of edges.slice(0, -1).entries()) { // the diagonals of each bay, and its boss
    const w = edges[j + 1]!;
    for (const [v0, v1] of [[e, w], [w, e]] as const) ribs.push({ pts: Array.from({ length: 25 }, (_, i): P3 => { const u = mix(-NAVE, NAVE, i / 24); return [u, mix(v0, v1, i / 24), arch(u, -NAVE, NAVE, spring, crown)]; }), wide: 0.42, deep: 0.46, of: 'stone', k: 0.95 });
    ribs.push({ pts: [[0, (e + w) / 2, crown + 0.05], [0, (e + w) / 2, crown - 0.9]], wide: 0.9, deep: 0.9, of: 'stone', k: 0.9 });
  }
  return h;
}

/** A round one: a dome on a drum over the ring of pillars, and a lower way round it to the walls. */
function round(m: Making): { h: (u: number, v: number) => number; drum: number } {
  const { a, vault: { form, spring, crown, aisle = [6.1, 7], every = 16, eye }, skins, ribs, shade } = m;
  const bottle = form === 'bottle';
  const R = bottle ? (eye?.wide ?? 2) : 17.9; // (just within the pillars' outer faces: they carry it)
  const hole = bottle ? R : (eye?.wide ?? 0);
  const rag = (t: number): number => (eye?.rag ? 1 + 0.5 * (hash2(Math.round(((t / TAU) * SECTORS + SECTORS) % SECTORS), 3, 41) - 0.4) : 1);
  const STEPS = 7;
  const cap = (r: number): number => {
    const s = clamp01(1 - r / R);
    if (form === 'hive') return mix(spring, crown, 1 - (1 - s) ** 1.7);
    if (form === 'stepped') return mix(spring, crown, Math.floor(s * STEPS + 1e-6) / STEPS);
    if (form === 'bottle') return crown;
    return mix(spring, crown, Math.sqrt(1 - (1 - s) ** 2));
  };
  const about = (r: number, edge: number): number => {
    const s = clamp01((r - R) / Math.max(0.01, edge - R));
    if (bottle) return mix(9.4, spring, s);
    return aisle[0] + (aisle[1] - aisle[0]) * Math.sqrt(Math.max(0, 1 - (2 * s - 1) ** 2));
  };
  const edgeAt = (t: number): number => a / Math.max(Math.abs(Math.sin(t)), Math.abs(Math.cos(t)));
  const h = (u: number, v: number): number => {
    const r = Math.hypot(u, v);
    return r <= R ? cap(r) : about(r, edgeAt(Math.atan2(u, v)));
  };
  const at = (r: number, t: number, y: number): P3 => [Math.sin(t) * r, Math.cos(t) * r, y];
  const ring = (r0: (t: number) => number, r1: (t: number) => number, y0: (r: number, t: number) => number, y1: (r: number, t: number) => number, run: readonly [number, number], toward: (t: number) => P3, of: Skin['of']): void => {
    for (let k = 0; k < SECTORS; k++) {
      const [t0, t1] = [(k / SECTORS) * TAU, ((k + 1) / SECTORS) * TAU];
      const [a0, a1, b0, b1] = [r0(t0), r0(t1), r1(t0), r1(t1)];
      const pts = [at(a0, t0, y0(a0, t0)), at(a1, t1, y0(a1, t1)), at(b1, t1, y1(b1, t1)), at(b0, t0, y1(b0, t0))];
      const w = ((a0 + a1 + b0 + b1) / 4) * (TAU / SECTORS);
      const uv = [[k * w, run[0]], [(k + 1) * w, run[0]], [(k + 1) * w, run[1]], [k * w, run[1]]] as const;
      const way = toward((t0 + t1) / 2);
      for (const c of [[0, 1, 2], [0, 2, 3]]) if (pts[c[0]!]![2] !== pts[c[2]!]![2] || of === 'web') skins.push({ pts: c.map((x) => pts[x]!), toward: way, uv: c.map((x) => uv[x]!), k: c.map((x) => shade(pts[x]![2])), of });
    }
  };
  const inward = (t: number): P3 => [-Math.sin(t), -Math.cos(t), 0];
  const down = (): P3 => [0, 0, -1];
  if (!bottle) { // the cap, from the drum in to its crown or its eye
    const rs = form === 'stepped' ? [] : lines(0, 1, form === 'glass' ? 0.16 : 0.09).map((s) => mix(R, hole, s));
    let run = 0;
    for (let i = 0; i + 1 < rs.length; i++) {
      const [o, n] = [rs[i]!, rs[i + 1]!];
      const next = run + Math.hypot(o - n, cap(o) - cap(n));
      const inner = i + 2 === rs.length;
      ring(() => o, (t) => (inner ? n * rag(t) : n), (r) => cap(r), (r) => cap(r), [run, next], down, 'web');
      run = next;
    }
    if (form === 'stepped') for (let i = 0; i < STEPS; i++) { // each ring of blocks: its underside, and the rise to the next
      const [o, n] = [mix(R, 0, i / STEPS), Math.max(hole, mix(R, 0, (i + 1) / STEPS))];
      const [y, up] = [mix(spring, crown, i / STEPS), mix(spring, crown, (i + 1) / STEPS)];
      if (o <= hole) break;
      ring(() => o, () => n, () => y, () => y, [0, o - n], down, 'web');
      if (n > hole) ring(() => n, () => n, () => y, () => up, [y, up], inward, 'wall');
    }
  }
  const low = (_r: number, t: number): number => about(R, edgeAt(t));
  ring(() => R, () => R, low, () => (bottle ? crown : form === 'stepped' ? spring : cap(R)), [6, spring], inward, 'wall'); // its drum
  for (const [s0, s1] of [[0, 0.25], [0.25, 0.5], [0.5, 0.75], [0.75, 1]] as const) { // the way round it
    const to = (s: number) => (t: number): number => mix(R, edgeAt(t), s);
    ring(to(s0), to(s1), (r, t) => about(r, edgeAt(t)), (r, t) => about(r, edgeAt(t)), [s0 * 6, s1 * 6], down, 'web');
  }
  outer({ ...m, vault: m.vault }, h, []);
  if (hole > 0 && !bottle) { // the throat of its eye, going up through what is over it
    const y = form === 'stepped' ? mix(spring, crown, Math.floor((1 - hole / R) * STEPS + 1e-6) / STEPS) : cap(hole);
    ring((t) => hole * rag(t), (t) => hole * rag(t), (r) => (eye?.rag ? cap(r) : y), () => crown + (form === 'hive' ? 4 : 1.4), [y, crown + 2], inward, 'wall');
  }
  const of = form === 'glass' ? 'iron' : 'stone';
  const spokes = form === 'hive' || form === 'stepped' || bottle ? 0 : every;
  for (let k = 0; k < spokes; k++) {
    const t = ((k + 0.5) / spokes) * TAU;
    ribs.push({ pts: Array.from({ length: 13 }, (_, i): P3 => { const r = mix(R - 0.02, Math.max(hole, 0.3), i / 12); return at(r, t, cap(r)); }), wide: of === 'iron' ? 0.2 : 0.5, deep: of === 'iron' ? 0.3 : 0.44, of });
    if (form === 'glass' && k % 2 === 0) ribs.push({ pts: [at(R, t, aisle[1]), at(R + 0.01, t, spring)], wide: 0.24, deep: 0.24, of });
  }
  const hoop = (r: number, y: number, wide: number, deep: number, k = 1): void => void ribs.push({ pts: Array.from({ length: SECTORS + 1 }, (_, i) => at(r, (i / SECTORS) * TAU, y)), wide, deep, of, k });
  if (form === 'glass') for (const s of [0.25, 0.5, 0.75]) hoop(mix(R, hole, s), cap(mix(R, hole, s)), 0.14, 0.2);
  if (form === 'dome' || form === 'glass') hoop(R - 0.15, spring + 0.1, 0.55, of === 'iron' ? 0.35 : 0.6);
  if (!bottle) hoop(R - 0.1, about(R, a) + 0.35, 0.7, of === 'iron' ? 0.4 : 0.75);
  if (hole > 0 && !eye?.rag && !bottle) hoop(hole + 0.12, (form === 'stepped' ? mix(spring, crown, Math.floor((1 - hole / R) * STEPS + 1e-6) / STEPS) : cap(hole)) + 0.06, 0.5, 0.45);
  if (bottle) for (let y = 9.6; y < crown; y += 1.9) hoop(R - 0.04, y, 0.24, 0.26, 0.8); // the courses of its neck
  return { h, drum: R };
}

/** The roof `vault` over a hall whose walls' faces are `a` metres from its middle. */
export function vaultShape(vault: HallVault, a: number): VaultShape {
  const [skins, ribs]: [Skin[], Rib[]] = [[], []];
  const shade = (h: number): number => mix(1, 0.7, clamp01((h - 6) / Math.max(1, vault.crown - 6)));
  const m: Making = { a, vault, skins, ribs, shade };
  const { form } = vault;
  if (form === 'cave') {
    const { skins: rock, heightAt } = cave(vault, a);
    return { half: a, drum: 0, nave: 0, heightAt, skins: rock, ribs };
  }
  if (form === 'dome' || form === 'hive' || form === 'stepped' || form === 'glass' || form === 'bottle') {
    const { h, drum } = round(m);
    return { half: a, drum, nave: 0, heightAt: h, skins, ribs };
  }
  const nave = form === 'groin' || form === 'barrel' || form === 'cove';
  const make = nave ? naved : form === 'garret' ? garret : form === 'spire' ? spire : form === 'sail' ? sail : form === 'jack' ? jack : ridged;
  return { half: a, drum: 0, nave: nave ? NAVE : 0, heightAt: make(m), skins, ribs };
}
