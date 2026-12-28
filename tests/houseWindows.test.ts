import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { HOUSE_LOOKS } from '../src/data/houseLooks';
import { dungeonShell } from '../src/render/dungeonShell';
import { housePieces } from '../src/render/houseMesh';
import { CLAD } from '../src/render/shellFacade';
import { MOTIFS, motifPieces } from '../src/render/wallMotifs';
import { REGIONS as REGION_DEFS } from '../src/data/regions';
import { SHUT_INS } from '../src/data/shutIns';
import { regionStone } from '../src/render/propMeshes';
import { houseAddons, houseHalf } from '../src/world/houseAddons';
import { worldLayout } from '../src/world/placements';
import { propAt, type Civic, type Prop } from '../src/world/props';
import { regionPlan } from '../src/world/regionPlan';
import { shutFront } from '../src/world/shutInHouse';

/**
 * 2026-12-28 ("Some windows on the house models are overlapping/clipping with other windows, doors or apexes"): 307 of the world's 549
 * houses had a window run into the door's case, the porch's roof, a bay or the wing's gable, and 153 of the dungeon houses' 2,148 stood
 * half in the wall or the roof of the next room. Read off what is built: nothing of a house stands before a window of it, and no window's
 * casing meets another's, the door's or a corner's.
 */

type Tri = THREE.Triangle;
const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

function triangles(geo: THREE.BufferGeometry): Tri[] {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  return Array.from({ length: p.count / 3 }, (_, t) => new THREE.Triangle(...([0, 1, 2].map((k) => V(0, 0, 0).fromBufferAttribute(p, t * 3 + k)) as [THREE.Vector3, THREE.Vector3, THREE.Vector3])));
}

/** A window as it is built: its wall's face, its middle along the wall and its reach either way, its foot and its head with their casing. */
interface Seen { x: boolean; out: number; face: number; at: number; half: number; lo: number; hi: number; kind: 'wall' | 'bay' | 'gable' }

/** The space before a window, from `near` to `far` metres out from its wall. */
function before(w: Seen, near: number, far: number, inset: number): THREE.Box3 {
  const [a, b] = [w.face + w.out * near, w.face + w.out * far].sort((p, q) => p - q) as [number, number];
  const [s0, s1, y0, y1] = [w.at - w.half + inset, w.at + w.half - inset, w.lo + inset, w.hi - inset];
  return w.x ? new THREE.Box3(V(a, y0, s0), V(b, y1, s1)) : new THREE.Box3(V(s0, y0, a), V(s1, y1, b));
}

const meet = (a: Seen, b: Seen): boolean => a.x === b.x && a.out === b.out && Math.abs(a.face - b.face) < 0.8 && Math.abs(a.at - b.at) < a.half + b.half && a.lo < b.hi && b.lo < a.hi;

const C = [0.6, 0.6, 0.58] as const;
const REGIONS = Object.keys(HOUSE_LOOKS);
for (const look of Object.values(HOUSE_LOOKS)) (look as { lit: number }).lit = 1; // every window lit, so that each is a piece of its own that says where it is

function* houses(): Generator<{ p: Prop; region: string; tag: string }> {
  for (const region of REGIONS) {
    for (const style of ['clapboard', 'brick', 'hovel', 'stone'] as const) {
      for (let k = 1; k <= 30; k++) yield { p: propAt('house', 0, 0, 0, createRng(k * 7919 + style.length + region.length * 131), 0, undefined, style), region, tag: `${region} ${style} ${k}` };
    }
    for (const civic of ['portico', 'cupola', 'walk', 'stack', 'nave'] as Civic[]) {
      for (let k = 1; k <= 6; k++) {
        const rng = createRng(k * 104729 + region.length);
        const size: [number, number, number] = [5.4 + 4 * rng(), 4.2 + 0.8 * rng(), 6.4 + 4.6 * rng()];
        yield { p: { ...propAt('house', 0, 0, 0, rng, 0, size, rng() < 0.5 ? 'brick' : 'clapboard'), noWing: true, civic }, region, tag: `${region} ${civic} ${k}` };
      }
    }
  }
}

/** The windows of a town house's walls and gables and its bay, read off its lit panes. */
function windowsOf(pieces: ReturnType<typeof housePieces>, shuttered: boolean, wx: number): Seen[] {
  return pieces.filter((q) => q.mat === 'pane').map((q) => {
    const [g, at] = [q.glass!, q.at!];
    q.geo.computeBoundingBox();
    const size = q.geo.boundingBox!.getSize(V(0, 0, 0));
    const x = Math.abs(at[0] - g[0]) > 0.1;
    const wide = x ? size.z : size.x;
    const kind = wide > 1 ? 'bay' : wide < 0.6 ? 'gable' : 'wall';
    const [half, down, up] = kind === 'bay' ? [1.05, 0.9, 0.95] : kind === 'gable' ? [0.38, 0.38, 0.38] : [shuttered && Math.abs(x ? g[0] : at[0]) < wx + 0.3 ? 1.03 : 0.65, 0.74, 0.9]; // (a wing has no shutters)
    return { x, out: Math.sign(x ? at[0] - g[0] : at[2] - g[2]), face: x ? g[0] : g[2], at: x ? g[2] : g[0], half, lo: g[1] - down, hi: g[1] + up, kind };
  });
}

/** Whether a house's windows have shutters: boards 1.25 m high beside them, which nothing else on it is. */
const shutteredOf = (pieces: ReturnType<typeof housePieces>): boolean => triangles(pieces.find((q) => q.mat === 'trim')!.geo).some((t) => {
  const b = new THREE.Box3().setFromPoints([t.a, t.b, t.c]).getSize(V(0, 0, 0));
  return Math.abs(b.y - 1.25) < 1e-4 && Math.abs(Math.max(b.x, b.z) - 0.42) < 1e-4;
});

describe("a town house's windows (2026-12-28)", () => {
  it('nothing of the house stands before one, and none meets the door, the porch, a corner or another', () => {
    const bad: string[] = [];
    let [seen, bays, shuttered] = [0, 0, 0];
    for (const { p, region, tag } of houses()) {
      const pieces = housePieces(p, C, region);
      const shut = shutteredOf(pieces);
      const tris = pieces.flatMap((q) => triangles(q.geo));
      const addons = houseAddons(p);
      const [wx, wd] = p.style === 'hovel' ? [p.w * 0.75, p.d * 0.75] : [p.w, p.d];
      const windows = windowsOf(pieces, shut, wx);
      const masonry = p.style === 'brick' || p.style === 'stone';
      seen += windows.length;
      bays += windows.filter((w) => w.kind === 'bay').length;
      shuttered += shut ? 1 : 0;
      for (const [i, w] of windows.entries()) {
        const say = (what: string): number => bad.push(`${tag}: a ${w.kind} window at ${w.at.toFixed(2)}, ${w.lo.toFixed(2)} up, on the ${w.x ? 'side' : w.out > 0 ? 'front' : 'back'} ${what}`);
        if (windows.some((v, k) => k > i && meet(w, v))) say('meets another');
        if (!w.x && w.out > 0 && w.face > wd - 0.1 && w.face < wd + 0.8 && Math.abs(w.at) < wx) { // (the main walls' front: a wing's stands back)
          if (Math.abs(w.at) < w.half + 0.75 && w.lo < 2.8) say("meets the door's case");
          if (addons.porch && Math.abs(w.at) < w.half + 1.3 && w.lo < 3.16 && w.hi > 3.04) say("meets the porch's roof");
          if (Math.abs(w.at) + w.half > wx - (masonry ? 0.575 : p.style === 'clapboard' ? 0.11 : 0)) say("lies over the corner's dressing");
        }
        const box = before(w, w.kind === 'bay' ? 0.16 : 0.13, 0.8, 0.1);
        if (tris.some((t) => box.intersectsTriangle(t))) say('has something of the house before it');
      }
    }
    expect(bad.slice(0, 12)).toEqual([]);
    expect(seen).toBeGreaterThan(8000); // (and the houses still have their windows, their bays and their shutters)
    expect(bays).toBeGreaterThan(60);
    expect(shuttered).toBeGreaterThan(40);
  }, 120_000); // (every triangle of a thousand houses)

  it('a front has a window to either side of its door wherever there is room for one', () => {
    const blind: string[] = [];
    for (const { p, region, tag } of houses()) {
      if (p.style === 'hovel') continue;
      const front = windowsOf(housePieces(p, C, region), false, p.w).filter((w) => !w.x && w.out > 0 && w.kind !== 'gable');
      if (!front.length) blind.push(tag);
    }
    expect(blind).toEqual([]);
  });
});

describe('the front of a house somebody is shut up in (2026-12-28)', () => { // (its ground-floor row is brought down to a person's height and its dark panes are planked over: world/shutInHouse.ts)
  it.each(SHUT_INS.map((s) => [s.id, s] as const))("%s: every window of it hangs clear, dark or lit, and theirs is the nearest to the door on its side", (id, s) => {
    const region = REGION_DEFS.find((r) => r.id === s.region)!;
    const house = regionPlan(region).shutIns.find((q) => q.id === id)!.house;
    const front = shutFront(house)!;
    const pieces = housePieces(house, regionStone(region), s.region);
    const [wx, wd] = houseHalf(house);
    const shutters = shutteredOf(pieces);
    const masonry = house.style === 'brick' || house.style === 'stone';
    const row = (xs: readonly number[], y: number, half: number): Seen[] => xs.map((at) => ({ x: false, out: 1, face: wd, at, half, lo: y - 0.74, hi: y + 0.9, kind: 'wall' }));
    const low = row(front.rows.low, front.window.y, 0.65);
    const high = row(front.rows.high, 6, shutters ? 1.03 : 0.65);
    const bad: string[] = [];
    for (const r of [low, high]) {
      for (const [i, w] of r.entries()) {
        if (r.some((v, k) => k > i && meet(w, v))) bad.push(`${w.at.toFixed(2)} meets another`);
        if (Math.abs(w.at) + w.half > wx - (masonry ? 0.575 : house.style === 'clapboard' ? 0.11 : 0)) bad.push(`${w.at.toFixed(2)} lies over the corner's dressing`);
      }
    }
    const tris = pieces.flatMap((q) => triangles(q.geo));
    for (const w of low) {
      if (Math.abs(w.at) < w.half + 0.85) bad.push(`${w.at.toFixed(2)} meets the door's case`);
      const box = before(w, 0.17, 0.8, 0.1); // (from past the planks)
      if (tris.some((t) => box.intersectsTriangle(t))) bad.push(`${w.at.toFixed(2)} has something of the house before it`);
    }
    expect(bad).toEqual([]);
    const own = front.rows.low.filter((x) => x * front.side > 0).map(Math.abs);
    expect(Math.abs(front.window.x)).toBe(Math.min(...own));
  });
});

describe("a dungeon house's windows (2026-12-28)", () => {
  it('no post or pilaster of a room comes through the boards its walls are faced with, behind the windows', () => {
    const T = 1;
    for (const m of Object.values(MOTIFS).flat()) {
      const slab = (l: number, t: number, h: number, y: number, at: number): THREE.BufferGeometry => new THREE.BoxGeometry(l, h, t).translate(at, y, 0);
      const pieces = motifPieces(m, { len: 24, thick: T, h: 5.6, base: 0, seed: 5, slab, tilt: (l, t, h, y, at) => slab(l, t, h, y, at) });
      const out = Math.max(0, ...pieces.map((g) => (g.computeBoundingBox(), g.boundingBox!.max.z))) - T / 2;
      expect(out, m).toBeLessThan(CLAD);
    }
  });

  it.each(worldLayout().dungeons.map((d) => [d.layout.def.id, d] as const))('%s: none stands in the wall or the roof of the next room, over its door, or through another', (_, d) => {
    const pieces = [...dungeonShell(d.layout, d.parts)].filter((s) => !s.within);
    const boxes = pieces.map((s) => {
      s.geo.computeBoundingBox();
      return s.geo.boundingBox!;
    });
    const tris = new Map<number, Tri[]>();
    const trisOf = (i: number): Tri[] => {
      if (!tris.has(i)) tris.set(i, triangles(pieces[i]!.geo));
      return tris.get(i)!;
    };
    // a window is a pane 4 cm thick, its frame's four bars and its sash's, and then its boards or its shutters (render/shellFacade.ts `windowAt`)
    const starts = pieces.flatMap((s, i) => {
      const size = boxes[i]!.getSize(V(0, 0, 0));
      return (s.texture === 'cloth+' || s.texture === 'glow+') && Math.abs(Math.min(size.x, size.z) - 0.04) < 1e-3 ? [i] : [];
    });
    const windows = starts.map((i) => {
      const mid = boxes[i]!.getCenter(V(0, 0, 0));
      let last = i + 5;
      while (last + 1 < pieces.length && pieces[last + 1]!.texture === 'wood+' && last < i + 8 && !starts.includes(last + 1) && boxes[last + 1]!.distanceToPoint(mid) < 0.9 && boxes[last + 1]!.getSize(V(0, 0, 0)).length() < 2.4) last++;
      const all = boxes.slice(i, last + 1).reduce((a, b) => a.union(b), boxes[i]!.clone());
      const size = boxes[i]!.getSize(V(0, 0, 0));
      const x = size.x < size.z;
      const frame = boxes[i + 1]!.getCenter(V(0, 0, 0));
      const out = Math.sign(x ? frame.x - mid.x : frame.z - mid.z);
      const [s0, s1] = x ? [all.min.z, all.max.z] : [all.min.x, all.max.x];
      return { i, last, w: { x, out, face: x ? mid.x : mid.z, at: (s0 + s1) / 2, half: (s1 - s0) / 2, lo: all.min.y, hi: all.max.y, kind: 'wall' } as Seen };
    });
    const bad: string[] = [];
    for (const { i, last, w } of windows) {
      const where = `${w.x ? 'x' : 'z'} ${w.face.toFixed(1)}, ${w.at.toFixed(1)} along, ${w.lo.toFixed(1)} up`;
      if (windows.some((v) => v.i > i && meet(w, v.w) && Math.abs(v.w.face - w.face) < 0.3)) bad.push(`${where}: meets another`);
      const box = before(w, 0.27, 0.7, 0.03);
      const over = pieces.findIndex((_q, k) => (k < i || k > last) && boxes[k]!.intersectsBox(box) && trisOf(k).some((t) => box.intersectsTriangle(t)));
      if (over >= 0) bad.push(`${where}: ${pieces[over]!.texture} before it`);
    }
    expect(bad).toEqual([]);
  });
});
