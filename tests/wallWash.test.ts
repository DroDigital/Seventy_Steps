/**
 * Stains are worked into the walls' own faces (2026-12-22): each had been an opaque sheet hung a few millimetres before its wall, so where
 * two met, or one met the wall's relief, they showed by turns as the eye moved, and one across a niche hung over the opening.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { box } from '../src/render/meshKit';
import { stainWall } from '../src/render/wallStain';
import { fitWallPatch, stainsOf, wallWash, wash, type Stain } from '../src/render/wallWash';
import { piercedBox } from '../src/render/wallOpenings';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const STONE = [0.5, 0.5, 0.5] as [number, number, number];
const DARK = [0.1, 0.2, 0.1] as [number, number, number];

/** What a ray against the wall's +z face at (x, y) meets first: its colour and where; null where there is nothing. */
function seen(g: THREE.BufferGeometry, x: number, y: number): { c: number[]; z: number } | null {
  const [p, c, idx] = [g.getAttribute('position'), g.getAttribute('color'), g.getIndex()!];
  let best: { c: number[]; z: number } | null = null;
  const [a, b, d, at, k] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(x, y, 0), new THREE.Vector3()];
  for (let t = 0; t < idx.count; t += 3) {
    const [i, j, l] = [idx.getX(t), idx.getX(t + 1), idx.getX(t + 2)];
    if (g.getAttribute('normal').getZ(i) < 0.9) continue;
    a.set(p.getX(i), p.getY(i), 0); b.set(p.getX(j), p.getY(j), 0); d.set(p.getX(l), p.getY(l), 0);
    if (!THREE.Triangle.getBarycoord(at, a, b, d, k) || Math.min(k.x, k.y, k.z) < -1e-6) continue;
    const z = p.getZ(i);
    if (!best || z > best.z) best = { c: [0, 1, 2].map((m) => c.getComponent(i, m) * k.x + c.getComponent(j, m) * k.y + c.getComponent(l, m) * k.z), z };
  }
  return best;
}

/** The area of the faces that look out along +z, and how many distances they lie at. */
function front(g: THREE.BufferGeometry): { area: number; planes: number } {
  const [p, n, idx] = [g.getAttribute('position'), g.getAttribute('normal'), g.getIndex()!];
  const planes = new Set<string>();
  let area = 0;
  for (let t = 0; t < idx.count; t += 3) {
    const v = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(p, idx.getX(t + k)));
    if (n.getZ(idx.getX(t)) < 0.9) continue;
    const cross = v[1]!.clone().sub(v[0]!).cross(v[2]!.clone().sub(v[0]!));
    expect(cross.z).toBeGreaterThan(0); // wound as the wall's own faces are
    area += cross.length() / 2;
    planes.add(v[0]!.z.toFixed(4));
  }
  return { area, planes: planes.size };
}

const wall = (): THREE.BufferGeometry => box(8, 4, 1, 0, 2, 0, STONE, 1); // its face at z = 0.5

describe('a stain on a wall', () => {
  it('is known again from its geometry, turned, moved and merged with others', () => {
    const [a, b] = [wash(1.2, 0.7, 0.4, 1, 0.012, DARK, 3, { strength: 0.8, foot: 0.4 }), wallWash(0.6, 0.9, -2, 1.5, -0.02, STONE, 5, { strength: 0.5, rough: 0.2 })];
    const g = mergeGeometries([a, b].map((q) => q.toNonIndexed())).rotateY(Math.PI / 2).translate(10, 0.5, 20);
    const [s, t] = stainsOf(g) as [Stain, Stain];
    expect([s.x, s.y, s.z].map((v) => Math.round(v * 1000) / 1000)).toEqual([10.012, 1.5, 19.6]);
    expect([s.out[0], t.out[0]]).toEqual([expect.closeTo(1), expect.closeTo(-1)]);
    expect([s.rx, s.ry, t.rx, t.ry].map((v) => Math.round(v * 1000) / 1000)).toEqual([1.2, 0.7, 0.6, 0.9]);
    expect([s.look.strength, s.look.foot, t.look.rough].map((v) => Math.round(v! * 1000) / 1000)).toEqual([0.8, 0.4, 0.2]);
    expect(s.stain.map((v) => Math.round(v * 100) / 100)).toEqual(DARK);
  });

  it('is worked into its face: the wall keeps its outline and its one plane, stained at the heart of each and bare away from them', () => {
    const stains = [wash(1.2, 0.7, 0, 1, 0.512, DARK, 3, { strength: 0.8, foot: 0.4 }), wash(0.9, 0.8, 0.8, 1.2, 0.52, DARK, 5, { strength: 0.7 }), wash(0.2, 0.9, 0.4, 1.4, 0.535, DARK, 9, { strength: 0.6, rough: 0.3 })].flatMap(stainsOf);
    const taken = new Set<Stain>();
    const g = stainWall(wall(), stains, taken);
    expect(taken.size).toBe(3);
    const { area, planes } = front(g);
    expect(area).toBeCloseTo(32, 4);
    expect(planes).toBe(1);
    expect(seen(g, 0, 1)!.c[0]).toBeLessThan(0.35);
    expect(seen(g, -3, 3)!.c).toEqual(STONE);
    let last = seen(g, -2, 1.1)!.c[0]!;
    for (let x = -2; x < 3; x += 0.05) { // no edge anywhere: it runs out into the stone
      const now = seen(g, x, 1.1)!.c[0]!;
      expect(Math.abs(now - last)).toBeLessThan(0.12);
      last = now;
    }
  });

  it('does not hang over a doorway or a recess: what it crosses is stained where there is wall, and nowhere else', () => {
    const [left, lintel] = [box(4, 4, 1, -4, 2, 0, STONE, 1), box(4, 1, 1, 0, 3.5, 0, STONE, 1)];
    const across = stainsOf(wash(2, 1.5, -1.5, 3, 0.51, DARK, 4, { strength: 0.9, rough: 0 }));
    const parts = [left, lintel].map((g) => stainWall(g, across));
    expect(parts.map((g) => front(g).area)).toEqual([expect.closeTo(16, 4), expect.closeTo(4, 4)]);
    expect(seen(parts[0]!, -2.2, 3)!.c[0]).toBeLessThan(0.4);
    expect(seen(parts[1]!, -1.5, 3.2)!.c[0]).toBeLessThan(0.4);
    const niched = piercedBox(4, 0.5, 0, 4, 0, 0, [{ face: '+z', at: 0, y: 1.6, w: 1.2, h: 1.6, deep: 0.3 }], STONE, { cell: 1, behind: 0, back: 0.42, reveals: false });
    const before = front(niched);
    const cut = stainWall(niched, stainsOf(wash(2, 1.5, 0, 1.6, 0.515, DARK, 4, { strength: 0.9, rough: 0 })));
    expect(front(cut)).toEqual({ area: expect.closeTo(before.area, 4), planes: before.planes });
    expect(seen(cut, 0, 1.6)!.z).toBeLessThan(0.3); // the recess is open
    expect(seen(cut, 0.9, 1.6)!.c[0]).toBeLessThan(0.45);
  });

  it('leaves no crack: every edge of a stained wall is still met along its whole length by the face beside it', () => {
    const stains = [wash(0.9, 0.7, 3.4, 1, 0.512, DARK, 3, { strength: 0.8 }), wash(0.1, 0.9, -1.2, 1.4, 0.535, DARK, 9, { strength: 0.6 })].flatMap(stainsOf); // the first runs over the wall's own corner
    for (const g of [wall(), piercedBox(4, 0.5, 0, 4, 0, 0, [{ face: '+z', at: -1, y: 1.6, w: 1.2, h: 1.6, deep: 0.3 }], STONE, { cell: 1, behind: 0, back: 0.42 })]) {
      const open = (h: THREE.BufferGeometry): string[] => { // the edges no other face has the other way about
        const [p, idx] = [h.getAttribute('position'), h.getIndex()!];
        const at = (i: number): string => [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 1e4)).join();
        const edges = new Map<string, number>();
        for (let t = 0; t < idx.count; t += 3) for (let k = 0; k < 3; k++) {
          const [a, b] = [at(idx.getX(t + k)), at(idx.getX(t + ((k + 1) % 3)))];
          edges.set(`${a}|${b}`, (edges.get(`${a}|${b}`) ?? 0) + 1);
        }
        return [...edges].filter(([e, n]) => edges.get(e.split('|').reverse().join('|')) !== n).map(([e]) => e);
      };
      const before = open(g).length;
      const made = stainWall(g, stains);
      expect(made).not.toBe(g);
      expect(open(made).length).toBeLessThanOrEqual(before);
    }
  });

  it('is taken by the face it lies on, not by the wall behind that, nor by the other side', () => {
    const taken = new Set<Stain>();
    const g = wall();
    expect(stainWall(g, stainsOf(wash(1, 1, 0, 2, 0.9, DARK, 1, { strength: 1 })), taken)).toBe(g); // 40 cm before it
    expect(stainWall(g, stainsOf(wallWash(1, 1, 0, 2, 0.51, DARK, 1, { strength: 1 })), taken)).toBe(g); // looking the other way
    expect(taken.size).toBe(0);
  });

  it('is moved with its patch when it is fitted to its stretch of wall', () => {
    const [s] = stainsOf(fitWallPatch(wash(1, 0.8, 4.6, 1, 0.51, DARK, 3, { strength: 0.9 }), -4, 4)) as [Stain];
    expect(s.x).toBeCloseTo(3);
    const [n] = stainsOf(fitWallPatch(wash(6, 0.8, 0, 1, 0.51, DARK, 3, { strength: 0.9 }), -4, 4)) as [Stain];
    expect(n.rx).toBeCloseTo(4);
  });
});
