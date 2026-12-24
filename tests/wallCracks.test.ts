/**
 * The cracks down a ruined wall (render/wallCracks.ts, 2026-12-23). Each had been a batten: a black strip five centimetres wide and up to four
 * metres high, dead straight, two centimetres proud of the stone and ending in the air, sixty-three of them in six dungeons; and its tone ran
 * below nothing, a colour that takes light away from what glows before it (the picture is kept in floats).
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { connected } from '../src/render/cutAway';
import { dungeonPieces } from '../src/render/siteMeshes';
import { CRACK, crackLines, crackSkin, type CrackLine } from '../src/render/wallCracks';
import { worldLayout } from '../src/world/placements';

const SEEDS = Array.from({ length: 40 }, (_, i) => i * 17 + 3);
const long = (l: CrackLine): number => l[0]![1] - l[l.length - 1]![1];

describe('a crack', () => {
  it('runs down from its head to its foot, closed at both, and nowhere wider than a crack is', () => {
    for (const seed of SEEDS) {
      const [main] = crackLines(1, 0.4, 3.6, seed, CRACK.stone);
      expect(main![0]![1]).toBeCloseTo(3.6);
      expect(main![main!.length - 1]![1]).toBeCloseTo(0.4);
      expect([main![0]![2], main![main!.length - 1]![2]]).toEqual([0, 0]);
      for (let i = 1; i < main!.length; i++) expect(main![i]![1]).toBeLessThan(main![i - 1]![1]);
      const wide = main!.slice(1, -1).map((p) => p[2]);
      expect(Math.min(...wide)).toBeGreaterThan(0.004);
      expect(Math.max(...wide)).toBeLessThanOrEqual(CRACK.half);
    }
  });

  it('wanders in stone, and keeps to the grain in a panel', () => {
    /** The most a line strays from the straight one between its ends. */
    const strays = (l: CrackLine): number => Math.max(...l.map(([t, y]) => { const s = (l[0]![1] - y) / long(l); return Math.abs(t - (l[0]![0] + (l[l.length - 1]![0] - l[0]![0]) * s)); }));
    const mean = (loose: number): number => SEEDS.reduce((sum, s) => sum + strays(crackLines(0, 0, 3, s, loose)[0]!), 0) / SEEDS.length;
    expect(mean(CRACK.stone)).toBeGreaterThan(0.07);
    expect(mean(CRACK.grain)).toBeLessThan(0.05);
    for (const s of SEEDS) for (const [t] of crackLines(0, 0, 3, s, CRACK.stone).flat()) expect(Math.abs(t)).toBeLessThanOrEqual(1.2);
  });

  it('throws forks, each leaving it where it is and dying away beside it', () => {
    let forks = 0;
    for (const seed of SEEDS) {
      const [main, ...rest] = crackLines(0, 0, 3, seed, CRACK.stone);
      forks += rest.length;
      for (const f of rest) {
        expect(main!.some((p) => p[0] === f[0]![0] && p[1] === f[0]![1] && f[0]![2] <= p[2]), 'its head is in the crack').toBe(true);
        expect(f[f.length - 1]![2]).toBe(0);
        expect(long(f)).toBeLessThan(long(main!) * 0.5);
        expect(f[f.length - 1]![1]).toBeGreaterThanOrEqual(-1e-9);
      }
    }
    expect(forks).toBeGreaterThan(SEEDS.length * 0.5);
  });

  it('is a skin that looks out from its wall, whole triangles only, its lips the wall\'s own colour', () => {
    const wall = [0.5, 0.4, 0.3] as const;
    for (const flip of [false, true]) {
      const g = crackSkin(crackLines(0, 0, 3, 5, CRACK.stone), (t, y) => (flip ? [-t, y, 0] : [t, y, 0]), [0, 1], flip, [...wall]);
      const [p, n, c] = ['position', 'normal', 'color'].map((k) => g.getAttribute(k) as THREE.BufferAttribute);
      const [a, b, d] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
      for (let i = 0; i < p!.count; i += 3) {
        [a, b, d].forEach((v, k) => v.fromBufferAttribute(p!, i + k));
        const out = b.sub(a).cross(d.sub(a));
        expect(out.length()).toBeGreaterThan(1e-7);
        expect(out.z).toBeGreaterThan(0);
        expect(n!.getZ(i)).toBe(1);
      }
      const reds = new Set(Array.from({ length: c!.count }, (_, i) => c!.getX(i).toFixed(3)));
      expect([...reds].sort()).toEqual([(wall[0] * CRACK.dark).toFixed(3), wall[0].toFixed(3)]);
    }
  });
});

describe('a crack and its forks', () => {
  it('lie one behind the other, so none fights with another where they part', () => {
    const lines = SEEDS.map((s) => crackLines(0, 0, 3, s, CRACK.stone)).find((l) => l.length === 3)!;
    const p = crackSkin(lines, (t, y, off) => [t, y, off], [0, 1], false, [1, 1, 1]).getAttribute('position');
    const depths = [...new Set(Array.from({ length: p.count }, (_, i) => +p.getZ(i).toFixed(5)))].sort((a, b) => b - a);
    expect(depths).toHaveLength(3);
    expect(depths[0]).toBeCloseTo(CRACK.out);
    expect(depths[0]! - depths[1]!).toBeGreaterThan(0.0005);
    expect(depths[1]! - depths[2]!).toBeGreaterThan(0.0005);
    expect(depths[2]).toBeGreaterThan(0.0005);
  });
});

describe('the ruined walls of the dungeons', () => {
  for (const id of ['library', 'archives']) it(`of ${id}: no rod stands on one, and nothing is painted in a colour less than none`, () => {
    const d = worldLayout().dungeons.find((q) => q.layout.def.id === id)!;
    const job = dungeonPieces(d, []);
    let step = job.next();
    while (!step.done) step = job.next();
    const rods: string[] = [];
    let [cracks, less] = [0, 0];
    for (const [tex, geos] of step.value) for (const g0 of geos) {
      const c = g0.getAttribute('color');
      for (let i = 0; c && i < c.array.length; i++) if (c.array[i]! < 0) less++;
      if (g0.userData.part === undefined || !tex.includes('+')) continue; // (a wall's own relief)
      const g = g0.index ? g0.toNonIndexed() : g0;
      const p = g.getAttribute('position');
      const root = connected(p.count / 3, p.array as Float32Array);
      const boxes = new Map<number, THREE.Box3>();
      for (let i = 0; i < p.count; i++) { const t = root[Math.floor(i / 3)]!; (boxes.get(t) ?? boxes.set(t, new THREE.Box3()).get(t)!).expandByPoint(new THREE.Vector3().fromBufferAttribute(p, i)); }
      for (const b of boxes.values()) {
        const s = b.getSize(new THREE.Vector3());
        const [thin, wide] = [Math.min(s.x, s.z), Math.max(s.x, s.z)];
        if (s.y > 0.9 && wide > 0.9 && thin > 0.01 && thin < 0.08) rods.push(`${tex} ${s.y.toFixed(2)} m high at ${b.min.x.toFixed(1)}, ${b.min.z.toFixed(1)}`); // (through the wall and a finger wide: a batten)
        if (thin < 1e-3 && s.y > 0.5) cracks++;
      }
    }
    expect(rods).toEqual([]);
    expect(less).toBe(0);
    expect(cracks).toBeGreaterThan(4);
  }, 60000);
});
