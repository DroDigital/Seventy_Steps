import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { houseLookOf, type LeafKind } from '../src/data/houseLooks';
import { REGIONS } from '../src/data/regions';
import { doorLeaf, joined, leafSpec, type LeafSpec } from '../src/render/houseDoor';
import { box } from '../src/render/meshKit';
import { JOINERY } from '../src/render/textureBuilt';
import { propMaterial } from '../src/render/propMeshes';
import { generateTexture } from '../src/render/textures';

const KINDS: readonly LeafKind[] = ['six', 'four', 'arched', 'boards', 'ledged', 'studded'];
const STYLES = ['clapboard', 'brick', 'stone', 'hovel'] as const;
const [W, H] = [1.1, 2.14];
const spec = (kind: LeafKind, seed: number): LeafSpec => ({ kind, tone: [0.5, 0.5, 0.5], peeled: seed % 2 === 1, brass: seed % 3 === 0, dressed: seed % 3 === 0, seed });

/** How far out the leaf's own surface lies at (x, y): the nearest of its faces to one who stands before it. */
function surface(geos: readonly THREE.BufferGeometry[]): (x: number, y: number) => number {
  const mesh = new THREE.Group();
  for (const g of geos) mesh.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial()));
  const ray = new THREE.Raycaster();
  return (x, y) => {
    ray.set(new THREE.Vector3(x, y, 1), new THREE.Vector3(0, 0, -1));
    return 1 - (ray.intersectObject(mesh)[0]?.distance ?? Infinity);
  };
}

describe('2026-12-31: the doors of the houses ("the visible crude square patches on house doors")', () => {
  it('a panel is sunk in its leaf, and never stands out of it', () => {
    for (const kind of ['six', 'four', 'arched'] as const) for (const seed of [1, 2]) {
      const at = surface(doorLeaf(spec(kind, seed), W, H).wood);
      let deepest = 0;
      for (let i = 1; i < 44; i++) for (let j = 1; j < 86; j++) {
        const z = at(-W / 2 + (i / 44) * W + 1e-4, (j / 86) * H + 1e-4);
        expect(z, `${kind}: a hole in it, or a slab on it, at ${i}, ${j}`).toBeLessThanOrEqual(1e-6);
        expect(z, `${kind}: a hole in it at ${i}, ${j}`).toBeGreaterThan(-0.1);
        deepest = Math.min(deepest, z);
      }
      expect(deepest, kind).toBeLessThan(-0.02);
    }
  });

  it('has no hole, whatever it is made as, and says truly where its surface is for what is chalked on it', () => {
    for (const kind of KINDS) for (const seed of [0, 5, 12]) {
      const leaf = doorLeaf(spec(kind, seed), W, H);
      const at = surface(leaf.wood);
      const joint = 0.012; // (a board's joint is stepped over by the chalk)
      let off = 0, n = 0;
      for (let i = 1; i < 40; i++) for (let j = 2; j < 78; j++) {
        const [x, y] = [-W / 2 + (i / 40) * W + 3e-4, (j / 80) * H + 3e-4];
        const z = at(x, y);
        expect(z, `${kind} ${seed}: a hole at ${x.toFixed(2)}, ${y.toFixed(2)}`).toBeGreaterThan(-0.1);
        n++;
        if (Math.abs(z - leaf.face(x, y)) > joint) off++;
      }
      expect(off / n, `${kind} ${seed}`).toBeLessThan(kind === 'ledged' ? 0.03 : 0.01); // (the planed edges of its ledges; no sign is chalked over those: `plain`)
    }
  });

  it('every part of it is cut from the quarter of the texture that is of its own wood', () => {
    for (const kind of KINDS) for (let seed = 0; seed < 24; seed++) {
      const s = spec(kind, seed);
      const from = ['boards', 'ledged', 'studded'].includes(kind) ? JOINERY.bare : JOINERY.painted;
      for (const g of doorLeaf(s, W, H).wood) {
        const uv = g.getAttribute('uv');
        for (let i = 0; i < uv.count; i++) {
          expect(uv.getX(i), `${kind} ${seed}`).toBeGreaterThanOrEqual(from - 1e-6);
          expect(uv.getX(i), `${kind} ${seed}`).toBeLessThanOrEqual(from + JOINERY.half + 1e-6);
        }
      }
    }
    for (let n = 0; n < 80; n++) { // and a piece of its case, the longest a porch has
      const uv = joined(box(2.6, 0.12, 1.6, 0, 0, 0, [1, 1, 1]), n, false, false, 9).getAttribute('uv');
      for (let i = 0; i < uv.count; i++) expect(Number.isFinite(uv.getX(i)) && Number.isFinite(uv.getY(i))).toBe(true);
    }
  });

  it('that texture has no nail, joint or butt end in it: no small square darker than all about it', () => {
    const [px, plank] = [generateTexture('joinery', 1), generateTexture('wood', 6)];
    const size = Math.sqrt(px.length / 4);
    const light = (t: ArrayLike<number>, x: number, y: number): number => { const i = 4 * (((y + size) % size) * size + ((x + size) % size)); return t[i]! + t[i + 1]! + t[i + 2]!; };
    const nails = (t: ArrayLike<number>, x0: number, x1: number): number => { // a dark spot of two texels, whose neighbours on all four sides are far lighter (a chip of the paint shows wood no more than half as dark again)
      let n = 0;
      for (let y = 0; y < size; y++) for (let x = x0; x < x1; x++) {
        const here = (light(t, x, y) + light(t, x + 1, y) + light(t, x, y + 1) + light(t, x + 1, y + 1)) / 4;
        if ([[-3, 0], [4, 0], [0, -3], [0, 4]].every(([dx, dy]) => light(t, x + dx!, y + dy!) > here * 1.6)) n++;
      }
      return n;
    };
    expect(nails(plank, 0, size), 'the planks are full of them').toBeGreaterThan(20);
    expect(nails(px, 0, size), 'what a door is cut from').toBe(0);
  });

  it('its case, a hand\'s breadth off the wall, is drawn nearer than the wall, by less than its iron stands out of it', () => {
    for (const wall of [false, true]) expect(propMaterial('door', wall).polygonOffset).toBe(true);
    const [far, near, iron] = [24, 0.1, 0.005]; // where a strap is a pixel high, metres; the eye's near plane; the thinnest of its iron
    expect((-propMaterial('door', true).polygonOffsetUnits * 2 ** -24 * far * far) / near).toBeLessThan(iron);
    expect(propMaterial('door', true).polygonOffsetFactor).toBe(0);
  });

  it('every realm says what its doors are, by the build of its houses, and a lit door hangs nothing where the sign is chalked', () => {
    for (const r of REGIONS) {
      const look = houseLookOf(r.id);
      for (const style of STYLES) {
        expect(look.leaves[style].length, `${r.id} ${style}`).toBeGreaterThan(0);
        for (let n = 0; n < 40; n++) {
          expect(look.leaves[style]).toContain(leafSpec(look, style, [1, 1, 1], n).kind);
          const plain = leafSpec(look, style, [1, 1, 1], n, true);
          expect(plain.kind === 'ledged' || plain.dressed, `${r.id} ${style}`).toBe(false);
        }
      }
    }
  });
});
