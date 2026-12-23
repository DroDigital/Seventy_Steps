/**
 * 2026-12-22, a tree's bark (render/textureBark.ts, docs/SURFACE_MAPS.md): what grows is drawn in a texture of its own, whose plates stand
 * out each by its own measure, so that a trunk's outline is broken; the wood it was sawn or broken through to is the planks' still.
 */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createRng } from '../src/core/rng';
import { REGIONS } from '../src/data/regions';
import { SURFACE_RELIEF } from '../src/data/surfaceRelief';
import { loadFlora } from '../src/render/floraData';
import { bark, barkForm } from '../src/render/textureBark';
import { cyl, flankAndEnds } from '../src/render/propKit';
import { propPieces, solids, type SolidPiece } from '../src/render/propShapes';
import { generateTexture, TEXTURE_SIZE as N } from '../src/render/textures';
import { propAt, type Prop } from '../src/world/props';

const C = [0.8, 0.8, 0.8] as const;
const SEED = 6; // the one every trunk wears (render/propMeshes.ts)
const triangles = (g: THREE.BufferGeometry): THREE.Triangle[] => {
  const p = g.getAttribute('position'), at = g.index;
  const v = (i: number): THREE.Vector3 => new THREE.Vector3().fromBufferAttribute(p, at ? at.getX(i) : i);
  return Array.from({ length: (at?.count ?? p.count) / 3 }, (_, t) => new THREE.Triangle(v(t * 3), v(t * 3 + 1), v(t * 3 + 2)));
};
const area = (g: THREE.BufferGeometry): number => triangles(g).reduce((s, t) => s + t.getArea(), 0);
const grown = (kind: 'tree' | 'pine' | 'bush' | 'stump' | 'log'): { what: string; p: Prop; pieces: SolidPiece[] }[] =>
  REGIONS.flatMap((r) => Array.from({ length: 6 }, (_, n) => {
    const p = propAt(kind, 0, 0, 0, createRng(n * 977 + 5), 0);
    return { what: `${kind} ${n} in ${r.id}`, p, pieces: solids(propPieces(p, [...C], r.id)) };
  }));

describe('the texture of what grows', () => {
  it('has the colour on the average of the planks it was first drawn as: a trunk is as dark, and as brown, as it was', () => {
    const px = generateTexture('bark', SEED);
    const now = [0, 1, 2].map((c) => { let s = 0; for (let i = c; i < px.length; i += 4) s += px[i]; return s / (px.length / 4); });
    const was = [89.06, 65.36, 55.23]; // (2026-12-23: the planks as they were until all that is built was painted anew, a tenth lighter; no trunk was touched)
    for (const c of [0, 1, 2]) expect(Math.abs(now[c] - was[c])).toBeLessThan(1);
  });

  it('is cut at some height wherever one looks up a trunk and stands out at another: nothing of it runs straight', () => {
    const at = (x: number, y: number): number => barkForm((x + 0.5) / N, (y + 0.5) / N, SEED);
    const all = Array.from({ length: N }, (_, k) => k);
    for (const x of all) {
      expect(Math.min(...all.map((y) => at(x, y))), `column ${x}`).toBeLessThan(0.15);
      expect(Math.max(...all.map((y) => at(x, y))), `column ${x}`).toBeGreaterThan(0.6);
    }
    for (const y of all) { // and round it, more of it stands than is cut
      const cut = all.filter((x) => at(x, y) < 0.3).length / N;
      expect(cut, `row ${y}`).toBeGreaterThan(0.08);
      expect(cut, `row ${y}`).toBeLessThan(0.55);
    }
  });

  it('breaks a trunk\'s outline: from the side, what stands out farthest changes by a centimetre and more up it', () => {
    // A trunk 30 cm through its half, seen square on: at each height its edge is wherever its plates reach farthest to that side.
    const [half, deep, repeat] = [0.3, SURFACE_RELIEF.kinds.bark!.deep, 1.5];
    const edge = Array.from({ length: 150 }, (_, k) => {
      let far = 0;
      for (let a = -0.6; a <= 0.6; a += 0.02) far = Math.max(far, (half - deep * (1 - barkForm(((((a + 2) * half) / repeat) % 1 + 1) % 1, k / 150, SEED))) * Math.cos(a));
      return far;
    });
    expect(Math.max(...edge) - Math.min(...edge)).toBeGreaterThan(0.01);
    expect(edge.filter((x, k) => k && Math.abs(x - edge[k - 1]) > 0.002).length).toBeGreaterThan(8); // (and in steps, where one plate gives way to the next)
  });

  it('is darkest where it is cut deepest', () => {
    const light = [0, 0], n = [0, 0];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const [u, v] = [(x + 0.5) / N, (y + 0.5) / N], k = barkForm(u, v, SEED) < 0.2 ? 0 : 1;
      light[k] += bark(u, v, SEED)[1];
      n[k]++;
    }
    expect(light[0] / n[0]).toBeLessThan((0.6 * light[1]) / n[1]);
  });

  it('meets itself at its edges', () => {
    for (let k = 0; k < 40; k++) {
      const t = (k + 0.3) / 40;
      expect(barkForm(1, t, SEED)).toBeCloseTo(barkForm(0, t, SEED), 6);
      expect(barkForm(t, 1, SEED)).toBeCloseTo(barkForm(t, 0, SEED), 6);
    }
  });
});

describe('what wears it', () => {
  it('every tree, conifer and bush, whether the library is read or not, and none of the planks\'', async () => {
    const look = (): void => {
      for (const kind of ['tree', 'pine', 'bush'] as const) for (const { what, pieces } of grown(kind)) {
        expect(pieces.some((q) => q.mat === 'wood'), what).toBe(false);
        if (kind !== 'bush') expect(pieces.some((q) => q.mat === 'bark'), what).toBe(true);
      }
    };
    look();
    await loadFlora();
    look();
  });

  it('a stump and a log by their flanks, their sawn or broken ends the wood within', () => {
    for (const kind of ['stump', 'log'] as const) for (const { what, pieces } of grown(kind)) {
      const [skin, wood] = [pieces.find((q) => q.mat === 'bark'), pieces.find((q) => q.mat === 'wood')];
      expect(skin, what).toBeDefined();
      if (!wood) continue; // (a hollow stump: a shell all of bark)
      if (kind === 'log') for (const t of triangles(wood.geo)) expect(Math.abs(t.getNormal(new THREE.Vector3()).x), what).toBeGreaterThan(0.9); // it lies along x
      expect(area(skin!.geo), what).toBeGreaterThan(area(wood.geo));
    }
  });

  it('a trunk\'s flank and its ends taken apart are the whole of it, each with its own points', () => {
    const whole = cyl(0.5, 0.4, 2, 12, [0.5, 0.4, 0.3], 3);
    const parts = flankAndEnds(whole);
    expect(parts.map(area).reduce((a, b) => a + b)).toBeCloseTo(area(whole), 6);
    expect(parts.map((g) => triangles(g).length)).toEqual([12 * 3 * 2, 24]);
    for (const [k, g] of parts.entries()) {
      expect(new Set(g.index!.array).size).toBe(g.getAttribute('position').count);
      for (const t of triangles(g)) expect(Math.abs(t.getNormal(new THREE.Vector3()).y) > 0.99).toBe(k === 1);
    }
  });

  it('two metres to a unit round a library tree and along it, as on every wall, and straight up its trunk', async () => {
    await loadFlora();
    for (const kind of ['tree', 'pine'] as const) for (const { what, pieces } of grown(kind)) {
      const g = pieces.find((q) => q.mat === 'bark')!.geo;
      const [pos, uv, at] = [g.getAttribute('position'), g.getAttribute('uv'), g.index!];
      const low: { round: number; along: number; askew: number; area: number }[] = []; // its trunk's faces, above the flare of its foot
      for (let i = 0; i < at.count; i += 3) {
        const [a, b, c] = [0, 1, 2].map((k) => at.getX(i + k));
        const [A, B, D] = [a, b, c].map((k) => new THREE.Vector3().fromBufferAttribute(pos, k));
        const y = (A.y + B.y + D.y) / 3;
        if (y < 0.3 || y > 2) continue;
        const [e, f] = [B.sub(A), D.sub(A)];
        const [u1, v1, u2, v2] = [uv.getX(b) - uv.getX(a), uv.getY(b) - uv.getY(a), uv.getX(c) - uv.getX(a), uv.getY(c) - uv.getY(a)];
        const det = u1 * v2 - u2 * v1;
        if (Math.abs(det) < 1e-9) continue;
        const du = e.clone().multiplyScalar(v2 / det).addScaledVector(f, -v1 / det), dv = f.clone().multiplyScalar(u1 / det).addScaledVector(e, -u2 / det);
        low.push({ round: du.length(), along: dv.length(), askew: du.dot(dv) / du.length() / dv.length(), area: e.cross(f).length() });
      }
      const middle = (of: 'round' | 'along' | 'askew'): number => {
        let left = low.reduce((sum, x) => sum + x.area, 0) / 2;
        return low.sort((x, z) => x[of] - z[of]).find((x) => (left -= x.area) <= 0)![of];
      };
      expect(Math.abs(middle('round') - 2), `${what}, round`).toBeLessThan(0.6);
      expect(Math.abs(middle('along') - 2), `${what}, along`).toBeLessThan(0.25);
      expect(Math.abs(middle('askew')), `${what}, askew`).toBeLessThan(0.1);
    }
  });
});
