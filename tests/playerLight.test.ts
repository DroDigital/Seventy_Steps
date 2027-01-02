import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { PLAYER_PARTS } from '../src/data/player/playerIndex';
import { loadFigureModels } from '../src/render/figureModels';
import { buildFigure, type Figure } from '../src/render/figures';
import { cornerNormals, partGeometry } from '../src/render/playerParts';

/** A geometry's points welded and its faces, as the packed parts have them. */
function welded(g: THREE.BufferGeometry): { points: Float32Array; faces: Uint16Array } {
  const at = g.getAttribute('position'), index = g.getIndex(), n = index ? index.count : at.count;
  const points: number[] = [], seen = new Map<string, number>(), faces = new Uint16Array(n);
  for (let i = 0; i < n; i++) {
    const v = index ? index.getX(i) : i, p = [at.getX(v), at.getY(v), at.getZ(v)], key = p.map((x) => Math.round(x * 1e5) || 0).join();
    if (!seen.has(key)) seen.set(key, points.push(...p) / 3 - 1);
    faces[i] = seen.get(key)!;
  }
  return { points: new Float32Array(points), faces };
}

describe('what he carries is shaded by its shape (2026-12-23, render/playerParts.ts)', () => {
  it('shades a turned barrel round and leaves its ends flat', () => {
    const { points, faces } = welded(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 20));
    const n = cornerNormals(points, faces);
    for (let i = 0; i < faces.length; i++) {
      const [x, z] = [points[faces[i] * 3], points[faces[i] * 3 + 2]];
      const own = [n[i * 3], n[i * 3 + 1], n[i * 3 + 2]];
      if (Math.abs(own[1]) > 0.5) expect(Math.abs(own[1])).toBeCloseTo(1, 5);
      else expect((own[0] * x + own[2] * z) / 0.02, 'a side looks straight out from the middle').toBeGreaterThan(0.999);
    }
  });

  it('keeps the ridge of a blade: each of its four flats looks its own way', () => {
    const { points, faces } = welded(new THREE.CylinderGeometry(0.01, 0.01, 0.9, 4));
    const n = cornerNormals(points, faces), ways = new Set<string>();
    for (let i = 0; i < faces.length; i++) ways.add([0, 1, 2].map((k) => (Math.round(n[i * 3 + k] * 100) / 100 || 0).toFixed(2)).join());
    expect(ways.size).toBe(6); // its flats and its two ends
  });

  it('gives each thing the gloss of what it is made of, and the pickups no attribute they do not read', () => {
    const shine = (id: string): number[] => [...(partGeometry([id], true).getAttribute('aSplat').array as Float32Array)];
    for (const p of PLAYER_PARTS) for (const g of shine(p.id)) if (g < 0 || g > 1) throw new Error(`${p.id}: a gloss of ${g}`);
    const share = (id: string, least: number): number => shine(id).filter((g) => g > least).length / shine(id).length;
    for (const id of ['arm_cane_drawn', 'arm_rapier', 'gun']) expect(share(id, 0.9), `${id} is mostly bright metal`).toBeGreaterThan(0.5);
    expect(Math.max(...shine('prop_book')), 'paper and cloth boards do not glint').toBeLessThan(0.5);
    expect(partGeometry(['arm_axe']).getAttribute('aSplat')).toBeUndefined();
  });
});

describe('the page of his forms (tools/player/body/surface.py, render/playerBody.ts)', () => {
  let f: Figure;
  beforeAll(async () => {
    vi.stubGlobal('fetch', async (url: string) => new Response(Uint8Array.from(readFileSync(join('public', url))).buffer));
    try {
      await loadFigureModels(['investigator']);
    } finally {
      vi.unstubAllGlobals();
    }
    f = buildFigure('player');
  }, 60_000);

  it('says of every texel which way it looks, as his skin does there, and how glossy it is', () => {
    const { data, width } = (f.skin!.mesh.material as THREE.ShaderMaterial).uniforms.uMap2.value.image as { data: Uint8Array; width: number };
    const g = f.skin!.mesh.geometry, nor = g.getAttribute('normal'), uv = g.getAttribute('aFormUv'); // (his forms lie on a page of their own, not as his picture does)
    let agree = 0, off = 0;
    for (let i = 0; i < nor.count; i++) {
      const at = (Math.min(width - 1, Math.floor(uv.getY(i) * width)) * width + Math.min(width - 1, Math.floor(uv.getX(i) * width))) * 4;
      const way = [0, 1, 2].map((k) => data[at + k] / 127.5 - 1);
      expect(Math.hypot(...way)).toBeGreaterThan(0.97);
      const dot = way[0] * nor.getX(i) + way[1] * nor.getY(i) + way[2] * nor.getZ(i);
      agree += dot / nor.count;
      if (dot < 0.2) off += 1 / nor.count;
    }
    expect(agree, 'on the whole as his skin faces: its folds and stitches turn it a little').toBeGreaterThan(0.85);
    expect(off, 'hardly anywhere the other way').toBeLessThan(0.03);
    const gloss = data.filter((_, i) => i % 4 === 3);
    expect(Math.max(...gloss.subarray(0, 60000), ...gloss.subarray(300000, 360000)), 'brass and leather in it').toBeGreaterThan(100);
  });

  it('is what the body he falls back on is coloured by: each part of that one as this one is there', () => {
    const { data, width } = (f.skin!.mesh.material as THREE.ShaderMaterial).uniforms.uMap.value.image as { data: Uint8Array; width: number };
    const g = f.skin!.mesh.geometry, uv = g.getAttribute('uv'), bones = g.getAttribute('aSkinIndex'), weights = g.getAttribute('aSkinWeight');
    const owner = Array.from({ length: uv.count }, (_, i) => f.skin!.names[bones.getComponent(i, [0, 1, 2, 3].reduce((m, k) => (weights.getComponent(i, k) > weights.getComponent(i, m) ? k : m)))]);
    const mean = (colours: number[][]): number[] => [0, 1, 2].map((k) => colours.reduce((sum, c) => sum + c[k], 0) / colours.length);
    for (const [part, of] of Object.entries({ skirtR: /^coatR/, skirtL: /^coatL/, handR: /^(index|middle|ring|little)R/, footR: /^footR/, footL: /^footL/, head: /^(head|hat)$/ })) {
      const painted = owner.flatMap((name, i) => {
        if (!of.test(name)) return [];
        const at = (Math.min(width - 1, Math.floor(uv.getY(i) * width)) * width + Math.min(width - 1, Math.floor(uv.getX(i) * width))) * 4;
        return [[data[at] / 255, data[at + 1] / 255, data[at + 2] / 255]];
      });
      const colour = partGeometry([`Investigator_${part}`]).getAttribute('color');
      const worn = mean(Array.from({ length: colour.count }, (_, i) => [colour.getX(i), colour.getY(i), colour.getZ(i)]));
      expect(painted.length, part).toBeGreaterThan(50);
      mean(painted).forEach((v, k) => expect(Math.abs(worn[k] - v), `${part}: ${worn.map((x) => x.toFixed(2))} for ${mean(painted).map((x) => x.toFixed(2))}`).toBeLessThan(0.05));
    }
  });
});
