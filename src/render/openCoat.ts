/**
 * His coat, which no longer shuts (docs/OUTSIDENESS.md 7.1, the last step of the Tall Man's way): over the breast its left side stands off him
 * and folds back on itself, from under the scarf to the belt, with its red lining turned out, and behind it is a hollow with no shirt in it;
 * and below the belt the two skirts hang apart before his legs. The belt holds: his holster, his satchel and his strap are on it.
 * His body's file is not touched: the cut is made here in a copy of the faces he is drawn with, the first time it is wanted, and only what
 * lies beside the cut is moved, in the frame he was modelled in, so it goes with his ribs as every other point of the coat does. The skirts are
 * the coat's own nodes (coatCloth.ts), drawn to hang elsewhere. Render only.
 */

import * as THREE from 'three';
import type { FigureSkin } from './figureSkin';

/** The cut, in the frame he was modelled in, metres: where it runs from the belt (first) to the collar, and how far the left side goes from it, by height. */
const CUT: readonly { y: number; x: number; wide: number }[] = [
  { y: 1.2, x: 0.036, wide: 0.012 }, { y: 1.235, x: 0.042, wide: 0.062 }, { y: 1.29, x: 0.056, wide: 0.098 }, { y: 1.36, x: 0.066, wide: 0.1 },
  { y: 1.43, x: 0.07, wide: 0.076 }, { y: 1.5, x: 0.076, wide: 0.036 }, { y: 1.55, x: 0.08, wide: 0 },
];
/** How far from the cut the cloth is drawn along, how far its edge stands off him, how much of all that the right side does; how broad the turned lining is and how it lies on the cloth; how deep the hollow. */
const PART = { reach: 0.2, off: 0.062, right: 0.2, turned: 0.036, over: 0.007, hollow: 0.07, dark: 0.3 } as const;
/** How far each column of a skirt's nodes is drawn back from the front, of its way round him: the last three of the front, and how far they stand out. */
const SKIRT = { aside: [0.2, 0.13, 0.05], out: 0.03 } as const;
const [COLUMNS, NODES] = [7, 5];
/** The turned lining from the fold to its edge: how far out, how far over the cloth (of PART), which way it faces, how light it lies. */
const ROLL: readonly { out: number; over: number; faces: number; shade: number }[] = [
  { out: 0, over: 0.1, faces: -0.8, shade: 0.5 }, { out: 0.16, over: 1.15, faces: -0.42, shade: 0.86 }, { out: 0.45, over: 1.6, faces: 0.05, shade: 1.12 }, { out: 0.78, over: 1, faces: 0.45, shade: 0.9 }, { out: 1, over: -0.5, faces: 0.8, shade: 0.55 },
];

export interface OpenCoat {
  /** How far it is open now, 0 to 1. Costs nothing while that does not change. */
  set(k: number): void;
}

const profile = (y: number): { x: number; wide: number } => {
  for (let i = 1; i < CUT.length; i++) if (y <= CUT[i].y) {
    const [a, b] = [CUT[i - 1], CUT[i]];
    const t = Math.max(0, (y - a.y) / (b.y - a.y));
    return { x: a.x + (b.x - a.x) * t, wide: a.wide + (b.wide - a.wide) * t };
  }
  return { x: CUT[CUT.length - 1].x, wide: 0 };
};

/** One of his levels of detail, cut: the faces to draw, and where each moved point goes at the most. */
interface Cut { shut: THREE.BufferGeometry; open: THREE.BufferGeometry; moved: Uint32Array; from: Float32Array; by: Float32Array }

type Four = readonly number[];
interface Corner { p: number[]; n: Four; uv: Four; c: Four; under: number; i: Four; w: Four }

function read(g: THREE.BufferGeometry, v: number): Corner {
  const of = (key: string, many: number): number[] => Array.from({ length: many }, (_, k) => (g.attributes[key].array as ArrayLike<number>)[v * g.attributes[key].itemSize + k]);
  return { p: of('position', 3), n: of('normal', 4), uv: of('uv', 2), c: of('color', 3), under: of('aUnder', 1)[0], i: of('aSkinIndex', 4), w: of('aSkinWeight', 4) };
}

/** The point `t` of the way from one to another, with its bones by their shares. */
function between(a: Corner, b: Corner, t: number): Corner {
  const mix = (p: Four, q: Four): number[] => p.map((x, k) => x + (q[k] - x) * t);
  const share = new Map<number, number>();
  a.i.forEach((bone, k) => share.set(bone, (share.get(bone) ?? 0) + a.w[k] * (1 - t)));
  b.i.forEach((bone, k) => share.set(bone, (share.get(bone) ?? 0) + b.w[k] * t));
  const four = [...share].sort((p, q) => q[1] - p[1]).slice(0, 4);
  const sum = four.reduce((s, [, w]) => s + w, 0) || 1;
  while (four.length < 4) four.push([0, 0]);
  const w = four.map(([, x]) => Math.round((x / sum) * 255));
  w[0] += 255 - w.reduce((s, x) => s + x, 0);
  return { p: mix(a.p, b.p), n: mix(a.n, b.n), uv: mix(a.uv, b.uv), c: mix(a.c, b.c), under: 0, i: four.map(([bone]) => bone), w };
}

/** What a point before his breast is of: the coat; what lies over it (his strap); or neither (the scarf, which is told by its red: its bones carry the cloth under it as well). */
type Stuff = 'coat' | 'strap' | null;
function stuffOf(page: Page, e: Corner): Stuff {
  if (e.p[2] < 0.05 || e.p[1] < 1.12 || e.p[1] > 1.6) return null;
  if (e.under < 0) return 'strap';
  const at = 4 * (Math.min(page.height - 1, Math.floor((e.uv[1] / 65535) * page.height)) * page.width + Math.min(page.width - 1, Math.floor((e.uv[0] / 65535) * page.width)));
  return page.data[at] > 1.9 * page.data[at + 1] ? null : 'coat';
}
interface Page { data: ArrayLike<number>; width: number; height: number }

/** Where a point beside the cut goes, wide open. */
function goes(p: Four): number[] {
  const { x, wide } = profile(p[1]);
  const off = p[0] - x;
  const share = off >= 0 ? 1 : PART.right;
  const far = Math.abs(off);
  if (far >= PART.reach || wide <= 0) return [0, 0, 0];
  const k = 1 - far / PART.reach;
  const stand = k * k * (3 - 2 * k);
  return [Math.sign(off || 1) * wide * share * k, 0, PART.off * stand * share * (wide / 0.1) * (off >= 0 ? 1 : 0.6)];
}

function cutLevel(skin: FigureSkin, shut: THREE.BufferGeometry, page: Page): Cut {
  const index = shut.getIndex()!.array;
  const many = shut.attributes.position.count;
  const corners = new Map<number, Corner>();
  const at = (v: number): Corner => corners.get(v) ?? (corners.set(v, read(shut, v)), corners.get(v)!);
  const added: Corner[] = [];
  const aside: number[][] = []; // how each added one goes
  const add = (e: Corner, by: number[]): number => (added.push(e), aside.push(by), many + added.length - 1);
  const pos = shut.attributes.position.array;
  const lining = findLining(skin, shut);
  const sideOf = (e: Corner): number => e.p[0] - profile(e.p[1]).x;
  const faces: number[] = [];
  const split = new Map<string, { left: number; right: number; e: Corner }>();
  const crossing = (u: number, v: number): { left: number; right: number; e: Corner } => {
    const key = u < v ? `${u},${v}` : `${v},${u}`;
    let s = split.get(key);
    if (!s) {
      const [a, b] = u < v ? [at(u), at(v)] : [at(v), at(u)];
      const [da, db] = [sideOf(a), sideOf(b)];
      const e = between(a, b, da / (da - db));
      const { x } = profile(e.p[1]);
      const left = add(e, goes([x + 1e-5, e.p[1], e.p[2]]));
      const right = add(e, goes([x - 1e-5, e.p[1], e.p[2]]));
      split.set(key, (s = { left, right, e }));
    }
    return s;
  };
  const seams: { p: { left: number; right: number; e: Corner }; q: { left: number; right: number; e: Corner } }[] = [];
  for (let i = 0; i < index.length; i += 3) {
    const f = [index[i], index[i + 1], index[i + 2]];
    const near = f.every((v) => pos[v * 3 + 2] > 0.08 && pos[v * 3 + 1] > 1.16 && pos[v * 3 + 1] < 1.6 && Math.abs(pos[v * 3]) < 0.2);
    const side = near ? f.map((v) => sideOf(at(v))) : [1, 1, 1];
    if (!near || side.every((s) => s >= 0) || side.every((s) => s < 0) || !f.every((v) => stuffOf(page, at(v)) === 'coat')) {
      faces.push(...f);
      continue;
    }
    const lone = side[0] >= 0 === side[1] >= 0 ? 2 : side[1] >= 0 === side[2] >= 0 ? 0 : 1; // the corner that is alone on its side
    const [o, b, c] = [f[lone], f[(lone + 1) % 3], f[(lone + 2) % 3]];
    const [p, q] = [crossing(o, b), crossing(o, c)];
    const own = side[lone] >= 0 ? 'left' : 'right';
    const other = side[lone] >= 0 ? 'right' : 'left';
    faces.push(o, p[own], q[own], b, c, q[other], b, q[other], p[other]);
    seams.push(own === 'left' ? { p, q } : { p: q, q: p });
  }
  // along the cut: the lining turned out over the left side, a narrow one on the right, and the hollow behind
  const flat = (e: Corner, moved: Four, dx: number, dz: number, shade: number, faces: Four = [0, 0, 1], across = 0): number =>
    add({ ...e, p: [e.p[0], e.p[1], e.p[2]], n: [...faces.map((x) => Math.round(x * 127)), 0], uv: lining(across, e.p[1]), c: [shade, shade, shade], under: 0 }, [moved[0] + dx, moved[1], moved[2] + dz]);
  const quad = (a: number, b: number, c: number, d: number): void => void faces.push(a, b, c, a, c, d);
  for (const { p, q } of seams) {
    if (Math.abs(p.e.p[1] - q.e.p[1]) < 1e-5) continue;
    const [lo, hi] = p.e.p[1] < q.e.p[1] ? [p, q] : [q, p];
    const [of, up] = [lo, hi].map((s) => ({ s, w: profile(s.e.p[1]).wide / 0.1, l: goes([profile(s.e.p[1]).x + 1e-5, s.e.p[1], 0]), r: goes([profile(s.e.p[1]).x - 1e-5, s.e.p[1], 0]) }));
    /** The turned lining across its breadth: up out of the fold, over a roll, and down onto the cloth. It was one flat strip of one red (2027-01-02). */
    const turn = (s: typeof of, side: 1 | -1): number[] => {
      const [by, broad] = side > 0 ? [s.l, PART.turned] : [s.r, PART.turned * 0.4];
      const y = s.s.e.p[1];
      const pull = 0.5 + 0.5 * Math.sin(y * 88 + side) * Math.sin(y * 37 + 1.3); // (the cloth is drawn to the belt: it lies in creases across the fold)
      return ROLL.map((r) => flat(s.s.e, by, side * broad * s.w * r.out * (0.86 + 0.28 * pull), (PART.over * r.over + (r.out > 0 && r.out < 1 ? 0.0035 * (pull - 0.5) : 0)) * s.w, r.shade * (0.74 + 0.36 * pull), [side * r.faces, 0.25 * (pull - 0.5), Math.sqrt(1 - r.faces ** 2)], r.out));
    };
    for (const side of [1, -1] as const) {
      const [low, high] = [turn(of, side), turn(up, side)];
      for (let n = 0; n + 1 < low.length; n++) {
        if (side > 0) quad(low[n], low[n + 1], high[n + 1], high[n]);
        else quad(low[n + 1], low[n], high[n], high[n + 1]);
      }
    }
    const back = (s: typeof of, by: number[], side: number): [number, number] => [flat(s.s.e, by, -side * 0.002, -0.004, PART.dark * 1.6), flat(s.s.e, by, side * 0.02 * s.w, -PART.hollow * s.w, PART.dark * 0.5)];
    const [[l0, l1], [m0, m1], [r0, r1], [n0, n1]] = [back(of, of.l, 1), back(up, up.l, 1), back(of, of.r, -1), back(up, up.r, -1)];
    quad(r1, l1, m1, n1); // the back of the hollow...
    quad(l0, l1, m1, m0); // ...and its two sides, seen from within
    quad(l1, l0, m0, m1);
    quad(r1, r0, n0, n1);
    quad(r0, r1, n1, n0);
  }
  // the whole of it as one set of faces
  const open = new THREE.BufferGeometry();
  const keys: [string, (e: Corner) => Four][] = [['position', (e) => e.p], ['normal', (e) => e.n], ['uv', (e) => e.uv], ['color', (e) => e.c], ['aUnder', (e) => [e.under]], ['aSkinIndex', (e) => e.i], ['aSkinWeight', (e) => e.w]];
  for (const [key, of] of keys) {
    const was = shut.attributes[key] as THREE.BufferAttribute;
    const array = new (was.array.constructor as new (n: number) => Float32Array)((many + added.length) * was.itemSize);
    array.set(was.array);
    added.forEach((e, n) => array.set(of(e).slice(0, was.itemSize), (many + n) * was.itemSize));
    open.setAttribute(key, new THREE.BufferAttribute(array, was.itemSize, was.normalized));
  }
  open.setIndex(new THREE.BufferAttribute(Uint32Array.from(faces), 1));
  open.boundingSphere = shut.boundingSphere;
  (open.attributes.position as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
  const moved: number[] = [];
  const by: number[] = [];
  for (let v = 0; v < many; v++) {
    if (pos[v * 3 + 2] < 0.05 || pos[v * 3 + 1] < 1.18 || pos[v * 3 + 1] > 1.57 || Math.abs(pos[v * 3]) > 0.28) continue;
    const e = at(v);
    const stuff = stuffOf(page, e);
    if (!stuff) continue;
    const way = goes(e.p);
    if (stuff === 'strap') way[0] = 0; // (the strap holds, and is stood off with what is under it)
    if (way[0] || way[2]) (moved.push(v), by.push(...way));
  }
  aside.forEach((way, n) => void (moved.push(many + n), by.push(...way)));
  const from = Float32Array.from(moved.flatMap((v) => (v < many ? [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]] : added[v - many].p)));
  return { shut, open, moved: Uint32Array.from(moved), from, by: Float32Array.from(by) };
}

/** His lining's own cloth on his page, by how far across the fold and at what height: a face of the skirts' lining, behind his legs, that looks forward. */
function findLining(skin: FigureSkin, g: THREE.BufferGeometry): (across: number, y: number) => Four {
  const { position, normal, uv, aUnder, aSkinIndex } = g.attributes;
  const index = g.getIndex()!.array;
  const isLining = (v: number): boolean => Math.abs(aUnder.getX(v) - 0.4) <= 1e-3 && skin.names[aSkinIndex.getX(v)].startsWith('coat'); // (playerBody.ts lays the lining so)
  let [best, most] = [-1, -Infinity];
  for (let i = 0; i < index.length; i += 3) {
    const f = [index[i], index[i + 1], index[i + 2]];
    if (!f.every(isLining)) continue;
    const front = f.reduce((n, v) => n + normal.getZ(v) - Math.abs(position.getY(v) - 0.8), 0);
    if (front > most) [best, most] = [i, front];
  }
  if (best < 0) return () => [uv.array[0], uv.array[1]];
  const [o, a, b] = [0, 1, 2].map((k) => [uv.array[index[best + k] * 2], uv.array[index[best + k] * 2 + 1]]);
  return (across, y) => {
    const t = 0.1 + 0.4 * Math.abs(((y * 7) % 2) - 1);
    const s = 0.05 + 0.4 * across;
    return [o[0] + (a[0] - o[0]) * s + (b[0] - o[0]) * t, o[1] + (a[1] - o[1]) * s + (b[1] - o[1]) * t];
  };
}

/** The coat of a figure; nothing is made of it until it opens. */
export function createOpenCoat(skin: FigureSkin): OpenCoat {
  let cuts: { mesh: THREE.Mesh; cut: Cut }[] | null = null;
  let now = 0;
  const { coat } = skin;
  const rest = coat?.rest.slice();
  const make = (): NonNullable<typeof cuts> => {
    const levels = skin.mesh.parent instanceof THREE.LOD ? (skin.mesh.parent.levels.map((l) => l.object) as THREE.Mesh[]) : [skin.mesh];
    const page = (skin.mesh.material as THREE.ShaderMaterial).uniforms.uMap.value.image as Page;
    return levels.map((mesh) => ({ mesh, cut: cutLevel(skin, mesh.geometry, page) }));
  };
  return {
    set(k) {
      if (k === now) return;
      now = k;
      cuts ??= make();
      for (const { mesh, cut } of cuts) {
        mesh.geometry = k > 0 ? cut.open : cut.shut;
        if (k <= 0) continue;
        const attribute = cut.open.attributes.position as THREE.BufferAttribute;
        const to = attribute.array as Float32Array;
        for (let i = 0; i < cut.moved.length; i++) {
          const v = cut.moved[i] * 3;
          to[v] = cut.from[i * 3] + cut.by[i * 3] * k;
          to[v + 1] = cut.from[i * 3 + 1] + cut.by[i * 3 + 1] * k;
          to[v + 2] = cut.from[i * 3 + 2] + cut.by[i * 3 + 2] * k;
        }
        attribute.needsUpdate = true;
      }
      if (coat && rest) hangApart(coat.rest, rest, k);
    },
  };
}

/** Where the skirts' nodes hang with the coat open: those before him are drawn round to his sides, the more the lower, and stand off his legs. */
export function hangApart(into: Float32Array, rest: Float32Array, k: number): void {
  into.set(rest);
  for (let side = 0; side < 2; side++) for (let n = 0; n < SKIRT.aside.length; n++) {
    const c = side ? n : COLUMNS - 1 - n; // (the right's columns run from the back to the front, the left's from the front to the back)
    for (let j = 1; j < NODES; j++) {
      const o = ((side * COLUMNS + c) * NODES + j) * 3;
      const down = j / (NODES - 1);
      const [x, z] = [rest[o], rest[o + 2]];
      const out = Math.hypot(x, z) || 1;
      const turn = (side ? 1 : -1) * SKIRT.aside[n] * 2.2 * k * down ** 0.8; // toward his left for the left one
      const [s, q] = [Math.sin(turn), Math.cos(turn)];
      const more = 1 + (SKIRT.out * k * down) / out;
      into[o] = (x * q + z * s) * more;
      into[o + 2] = (z * q - x * s) * more;
    }
  }
}
