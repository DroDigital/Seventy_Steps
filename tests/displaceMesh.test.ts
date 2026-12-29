import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { SURFACE_RELIEF } from '../src/data/surfaceRelief';
import { CREASE_FLOATS, LEAN_MOST, SIDE_FACE, SIDE_RIDGE, SIDE_STRAIGHT, analyseMesh, lexLess, packBend, type DisplaceAnalysis, type DisplaceSource } from '../src/render/displaceMesh';
import { CORNER_TEXELS, CREASE_TEXELS, FOREIGN, HEAD_TEXELS, LADDER, PLACE_AT, PLACE_ONE, REFS_AT, SHAPES, choose, cutFace, facesNear, layOut, mergeShapes, newCells, newList, newTable, packColour, packNormal, release, shapeSides, type NearCells, type NearTable, type NearView } from '../src/render/displaceTess';

// 2026-12-21, the surface displaced up close (docs/SURFACE_MAPS.md): a mesh read for the near field (render/displaceMesh.ts) and its
// faces near the eye cut into patches (render/displaceTess.ts), as the vertex stage (render/shaders/displace.ts) reads them.

const D = SURFACE_RELIEF.displace;
type Vec = [number, number, number];

function drain<T>(g: Generator<void, T>): T {
  for (;;) {
    const r = g.next();
    if (r.done) return r.value;
  }
}

function analyse(g: THREE.BufferGeometry, more: Partial<DisplaceSource> = {}): DisplaceAnalysis {
  return drain(analyseMesh({
    position: g.attributes.position.array as ArrayLike<number>,
    normal: g.attributes.normal.array as ArrayLike<number>,
    uv: g.attributes.uv.array as ArrayLike<number>,
    index: g.index ? (g.index.array as ArrayLike<number>) : null,
    ...more,
  }));
}

/** Quads of four corners each, with their normal and uv. */
function quads(...q: { at: Vec[]; n: Vec; uv: [number, number][] }[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(q.flatMap((x) => x.at.flat()), 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(q.flatMap((x) => [x.n, x.n, x.n, x.n].flat()), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(q.flatMap((x) => x.uv.flat()), 2));
  g.setIndex(q.flatMap((_, i) => [0, 1, 2, 0, 2, 3].map((k) => i * 4 + k)));
  return g;
}

const crease = (A: DisplaceAnalysis, i: number): number[] => Array.from(A.creases.subarray(i * CREASE_FLOATS, (i + 1) * CREASE_FLOATS));
const creasesOf = (A: DisplaceAnalysis): number[][] => Array.from({ length: A.creases.length / CREASE_FLOATS }, (_, i) => crease(A, i));
const pinsOf = (A: DisplaceAnalysis): number[][] => Array.from({ length: A.pins.length / 6 }, (_, i) => Array.from(A.pins.subarray(i * 6, i * 6 + 6)));
const dot = (a: ArrayLike<number>, b: ArrayLike<number>): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

interface Patch { at: number; grid: [number, number]; corners: number[][]; sides: number[]; owner: number; creases: number[]; pins: number[]; still: boolean }

/** The patches about an eye, each read back from the table as the vertex stage reads it. */
function cut(A: DisplaceAnalysis, eye: Vec, { owner = 1, view = null, reach = D.radius, table = newTable(64) }: { owner?: number; view?: NearView | null; reach?: number; table?: NearTable } = {}): { patches: Patch[]; table: NearTable; cells: NearCells } {
  const cells = newCells(A, owner);
  const faces = facesNear(A, ...eye, reach);
  for (const f of faces) expect(cutFace(cells, f, table, D)).toBe(true);
  const list = newList();
  choose(cells, faces, 0, faces.length, eye, reach, D, view, list);
  const { u, f } = table;
  const patches: Patch[] = [];
  for (let i = 0; i < list.count; i++) {
    const at = list.block[i], code = list.code[i];
    const head = u[at * 4], many = (head >> 16) & 63, pins = (head >> 22) & 63;
    const ref = (k: number): number => u[k < 2 ? at * 4 + 2 + k : (at + REFS_AT) * 4 + k - 2];
    const [a, b] = shapeSides(list.shape[i]);
    patches.push({
      at,
      grid: code >>> 16 ? [b, a] : [a, b],
      corners: [0, 1, 2, 3].map((k) => Array.from(f.subarray((at + HEAD_TEXELS + k * CORNER_TEXELS) * 4, (at + HEAD_TEXELS + k * CORNER_TEXELS) * 4 + 3))),
      sides: [0, 1, 2, 3].map((k) => LADDER[(code >> (4 * k)) & 15]),
      owner: head & 0xffff,
      creases: Array.from({ length: many }, (_, k) => ref(k)),
      pins: Array.from({ length: pins }, (_, k) => ref(many + k)),
      still: ((head >>> 28) & 1) === 1,
    });
  }
  return { patches, table, cells };
}

/** The points of a patch's rim as the vertex stage takes them: along each side from its lesser end, at the side's own count. */
function rimOf(p: Patch): Set<string> {
  const keys = new Set<string>();
  for (let k = 0; k < 4; k++) {
    let [a, b] = [p.corners[k], p.corners[(k + 1) % 4]];
    if (!lexLess(a[0], a[1], a[2], b[0], b[1], b[2])) [a, b] = [b, a];
    for (let s = 0; s <= p.sides[k]; s++) {
      const t = Math.fround(s / p.sides[k]);
      keys.add(a.map((x, i) => Math.fround(Math.fround(x * Math.fround(1 - t)) + Math.fround(b[i] * t))).join(','));
    }
  }
  return keys;
}

describe('the near field\'s reading of a mesh', () => {
  it('welds a box into one solid: six faces of four sides, twelve ridges between them at right angles, nothing open', () => {
    const A = analyse(new THREE.BoxGeometry(1, 1, 1));
    expect(A.count).toBe(6);
    expect(new Set(A.region).size).toBe(6);
    expect(A.still.some((s) => s === 1)).toBe(false);
    expect(Array.from(A.sides).every((s) => s === SIDE_RIDGE)).toBe(true);
    const creases = creasesOf(A);
    expect(creases.length).toBe(12);
    creases.forEach((c, i) => {
      expect(c[3]).toBe(1); // (a ridge)
      expect(Math.abs(dot(c.slice(8, 11), c.slice(12, 15)))).toBeLessThan(1e-6);
      expect(Math.hypot(c[4] - c[0], c[5] - c[1], c[6] - c[2])).toBeCloseTo(1, 6);
      expect(A.creaseRegions[i * 2]).not.toBe(A.creaseRegions[i * 2 + 1]);
    });
    expect(A.pins.length).toBe(0);
  });

  it('pairs triangles into faces of four sides, but never two whose uv or colour parts, nor two that are folded', () => {
    expect(analyse(new THREE.PlaneGeometry(2, 1, 4, 2)).count).toBe(8);
    expect(analyse(new THREE.CylinderGeometry(1, 1, 2, 24, 3, true)).count).toBe(72);
    const sheared = quads({ at: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]], n: [0, 0, 1], uv: [[0, 0], [1, 0], [1, 1], [0.5, 1]] });
    expect(analyse(sheared).count).toBe(2);
    const plain = quads({ at: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]], n: [0, 0, 1], uv: [[0, 0], [1, 0], [1, 1], [0, 1]] });
    expect(analyse(plain, { color: [1, 1, 1, 1, 0, 0, 1, 1, 1, 0, 0, 1], colorSize: 3 }).count).toBe(1); // (a colour for each corner)
    // the same two triangles, each of a colour of its own: not one face
    const apart = { position: [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0, 1, 1, 0, 0, 1, 0], normal: Array(6).fill([0, 0, 1]).flat(), uv: [0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], index: null };
    expect(analyse(plain, { ...apart, color: [...Array(9).fill(1), ...Array(9).fill(0.4)] }).count).toBe(2);
    expect(analyse(plain, { ...apart, color: Array(18).fill(1) }).count).toBe(1);
  });

  it('nor two whose shared corners the wind takes apart', () => {
    const g = quads({ at: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]], n: [0, 0, 1], uv: [[0, 0], [1, 0], [1, 1], [0, 1]] }).toNonIndexed(); // (each triangle its own three)
    const wind = new Uint8Array(24).fill(9);
    expect(analyse(g, { sway: new Float32Array(6).fill(0.1), wind }).count).toBe(1);
    wind[0] = 200; // (the first of them: a corner the two share)
    expect(analyse(g, { sway: new Float32Array(6).fill(0.1), wind }).count).toBe(2);
  });

  it('pins a sheet\'s open edges and the seam where its uv parts; two faces that meet in a hollow make a crease that is no ridge', () => {
    const plane = analyse(new THREE.PlaneGeometry(2, 2, 2, 2));
    expect(plane.creases.length).toBe(0);
    expect(pinsOf(plane).length).toBe(8); // (four sides of two segments each)
    const seam = analyse(quads(
      { at: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]], n: [0, 0, 1], uv: [[0, 0], [1, 0], [1, 1], [0, 1]] },
      { at: [[1, 0, 0], [2, 0, 0], [2, 1, 0], [1, 1, 0]], n: [0, 0, 1], uv: [[5, 0], [6, 0], [6, 1], [5, 1]] },
    ));
    expect(pinsOf(seam).some((p) => p[0] === 1 && p[3] === 1 && Math.abs(p[1] - p[4]) === 1)).toBe(true);
    const inner = analyse(quads(
      { at: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]], n: [0, 0, 1], uv: [[1, 0], [2, 0], [2, 1], [1, 1]] },
      { at: [[0, 0, 1], [0, 0, 0], [0, 1, 0], [0, 1, 1]], n: [1, 0, 0], uv: [[0, 0], [1, 0], [1, 1], [0, 1]] },
    ));
    expect(creasesOf(inner).length).toBe(1);
    expect(crease(inner, 0)[3]).toBe(0);
  });

  it('lets a sheet laid on another surface go in up to its rim, and nothing else that is open', () => {
    const stain = analyse(new THREE.CircleGeometry(0.5, 12), { laid: true });
    expect(stain.pins.length).toBe(0);
    expect(Array.from(stain.sides).some((s) => s === SIDE_FACE)).toBe(true);
    // a corner of two such sheets is no sheet: their open edges hold
    const corner = quads(
      { at: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]], n: [0, 0, 1], uv: [[1, 0], [2, 0], [2, 1], [1, 1]] },
      { at: [[0, 0, 1], [0, 0, 0], [0, 1, 0], [0, 1, 1]], n: [1, 0, 0], uv: [[0, 0], [1, 0], [1, 1], [0, 1]] },
    );
    expect(pinsOf(analyse(corner, { laid: true })).length).toBe(6);
  });

  it('leaves still what is too thin or too round for its form, its ridges held and cut as one straight line', () => {
    const board = analyse(new THREE.BoxGeometry(1, 1, 0.03), { deep: 0.012 });
    const thick = Array.from({ length: board.count }, (_, f) => Math.abs(board.planes[f * 8 + 2]) > 0.5); // its two broad faces
    expect(Array.from(board.still)).toEqual(thick.map((x) => (x ? 0 : 1)));
    expect(board.creases.length).toBe(0);
    expect(pinsOf(board).length).toBe(8); // (each broad face's four sides)
    for (let f = 0; f < board.count; f++) for (let k = 0; k < 4; k++) expect(board.sides[f * 4 + k]).toBe(SIDE_STRAIGHT);
    const limb = (r: number): ReturnType<typeof analyse> => analyse(new THREE.CylinderGeometry(r, r, 2, 12, 1, true), { deep: 0.05 });
    expect(limb(0.02).still.every((s) => s === 1)).toBe(true); // (a rod)
    for (const r of [0.05, 0.1, 0.5]) expect(limb(r).still.every((s) => s === 0)).toBe(true);
  });

  it('lets what goes round go in by a fifth of the radius it has there, a bough as far as it may, a column as deep as its form is', () => {
    const deep = 0.05;
    const corner = (A: DisplaceAnalysis, f: number, k: number): ArrayLike<number> => A.pos.subarray(A.faces[f * 4 + (k & 3)] * 3, A.faces[f * 4 + (k & 3)] * 3 + 3);
    const least = (A: DisplaceAnalysis, f: number): number => { // the radius of the tightest of its sides that go round
      const round = [0, 1, 2, 3].map((k) => [corner(A, f, k), corner(A, f, k + 1)]).filter(([a, b]) => Math.abs(a[1] - b[1]) < 1e-4 && Math.hypot(a[0] - b[0], a[2] - b[2]) > 1e-4);
      return Math.min(...round.map(([a]) => Math.hypot(a[0], a[2])));
    };
    const tall = (A: DisplaceAnalysis, f: number): number => { const y = [0, 1, 2, 3].map((k) => corner(A, f, k)[1]); return Math.max(...y) - Math.min(...y); };
    const fifth = (A: DisplaceAnalysis): void => { for (let f = 0; f < A.count; f++) expect(Math.abs(A.most[f] - Math.min((0.2 * least(A, f)) / deep, 1)), `${least(A, f)}`).toBeLessThan(0.01); };
    for (const r of [0.05, 0.1, 0.5]) fifth(analyse(new THREE.CylinderGeometry(r, r, 2, 12, 1, true), { deep }));
    const bough = analyse(new THREE.CylinderGeometry(0.03, 0.3, 3, 12, 9, true), { deep }); // (thin at its tip and stout at its foot)
    fifth(bough);
    expect(Math.min(...bough.most)).toBeLessThan(0.15);
    expect(Math.max(...bough.most)).toBe(1);
    // a shaft goes in as deep as it is, whatever rounds beside it: a moulding at its foot and its head, one smooth surface with it
    const column = analyse(new THREE.LatheGeometry([[0.3, 0], [0.36, 0.02], [0.36, 0.06], [0.3, 0.08], [0.3, 2.9], [0.36, 2.92], [0.36, 2.96], [0.3, 3]].map(([x, y]) => new THREE.Vector2(x, y)), 24), { deep });
    const shaft = Array.from({ length: column.count }, (_, f) => f).filter((f) => tall(column, f) > 1);
    expect(shaft.length).toBeGreaterThan(20);
    for (const f of shaft) expect(column.most[f]).toBe(1);
    expect(Math.min(...column.most)).toBeLessThan(0.5);
    expect(Array.from(analyse(new THREE.BoxGeometry(1, 1, 1), { deep }).most)).toEqual([1, 1, 1, 1, 1, 1]); // (what is flat has no girth, whatever its corners)
  });

  it('carries normals into the world by the inverse transpose, and turns a mirrored mesh\'s triangles over as three draws them', () => {
    const n: Vec = [-Math.SQRT1_2, 0, Math.SQRT1_2]; // a slope at 45 degrees: rising one in z for each in x
    const slope = quads({ at: [[0, 0, 0], [1, 0, 1], [1, 1, 1], [0, 1, 0]], n, uv: [[0, 0], [1, 0], [1, 1], [0, 1]] });
    const A = analyse(slope, { matrix: new THREE.Matrix4().makeScale(2, 1, 1).elements });
    const want = new THREE.Vector3(-0.5, 0, 1).normalize(); // (the face now rises one in z for two in x)
    for (let v = 0; v < A.nrm.length / 3; v++) expect(dot(A.nrm.subarray(v * 3, v * 3 + 3), want.toArray())).toBeCloseTo(1, 5);
    expect(dot(A.planes, want.toArray())).toBeCloseTo(1, 5);
    const box = analyse(new THREE.BoxGeometry(1, 1, 1), { matrix: new THREE.Matrix4().makeScale(-1, 1.5, 1).elements });
    for (let f = 0; f < box.count; f++) expect(dot(box.planes.subarray(f * 8), box.ball.subarray(f * 4))).toBeGreaterThan(0.2); // (each plane faces out of the box)
    expect(creasesOf(box).every((c) => c[3] === 1)).toBe(true);
  });
});

describe('the near field\'s patches', () => {
  it('meet at the very same points wherever two touch, so no crack opens between them (a box, whole within reach)', () => {
    const { patches } = cut(analyse(new THREE.BoxGeometry(1.3, 0.9, 1.7, 2, 1, 3)), [0.4, 0.2, 2.1]);
    expect(patches.length).toBeGreaterThan(30);
    const seen = new Map<string, number>();
    for (const p of patches) for (const k of rimOf(p)) seen.set(k, (seen.get(k) ?? 0) + 1);
    expect([...seen.values()].filter((n) => n < 2).length).toBe(0); // (a closed solid: every point of a patch's rim is another's too)
  });

  it('are drawn by grids at least as fine as each of their sides, finer near the eye, finest along a ridge', () => {
    const { patches } = cut(analyse(new THREE.BoxGeometry(2, 2, 2)), [0, 0, 6]);
    for (const p of patches) p.sides.forEach((n, k) => expect(n).toBeLessThanOrEqual(p.grid[k % 2]));
    const edge = (p: Patch, k: number): boolean => [0, 1].some((c) => [p.corners[k], p.corners[(k + 1) % 4]].every((q) => Math.abs(q[c]) > 0.999)); // on the box's own rim
    const steps = (z: number, rim: boolean): number[] => patches.filter((p) => p.corners.every((c) => Math.abs(c[2] - z) < 1e-3)).flatMap((p) => [0, 1, 2, 3].filter((k) => edge(p, k) === rim)
      .map((k) => Math.hypot(...[0, 1, 2].map((c) => p.corners[(k + 1) % 4][c] - p.corners[k][c])) / p.sides[k]));
    expect(Math.max(...steps(1, false))).toBeLessThan(Math.max(...steps(-1, false))); // (five metres off against seven)
    expect(Math.max(...steps(1, true))).toBeLessThan(Math.min(...steps(1, false)));
    expect(Math.max(...steps(1, true))).toBeLessThanOrEqual(D.ridge * 5.1 + 1e-6);
  });

  it('name in the table their owner and the creases and pins about them, each a whole record there', () => {
    const A = analyse(new THREE.BoxGeometry(2, 2, 2));
    const { patches, table } = cut(A, [0, 0, 2.5], { owner: 3 });
    for (const p of patches) {
      expect(p.owner).toBe(3);
      expect(p.creases.length).toBeLessThanOrEqual(D.creases);
      expect(p.pins.length).toBeLessThanOrEqual(D.pins);
      for (const ref of p.creases) {
        const at = (ref & 0x3fffffff) * 4;
        const c = Array.from(table.f.subarray(at, at + CREASE_TEXELS * 4));
        expect(creasesOf(A).some((k) => k.every((x, i) => i === 7 || Math.fround(x) === c[i]))).toBe(true); // (the eighth: the two regions it joins, by their bits)
        if (ref >>> 30 !== FOREIGN) { // its own side of the crease faces as the patch does
          const n = c.slice(8 + 4 * (ref >>> 30), 11 + 4 * (ref >>> 30));
          const [a, b, , d] = p.corners;
          const face = new THREE.Vector3().crossVectors(new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), new THREE.Vector3(d[0] - a[0], d[1] - a[1], d[2] - a[2])).normalize();
          expect(dot(n, face.toArray())).toBeCloseTo(1, 5);
        }
      }
    }
    expect(patches.some((p) => p.creases.length >= 3)).toBe(true); // (a corner's)
  });

  it('name the corners of the flat face they are cut from, and what the wind does with each, where the mesh sways; one of a face of one patch too', () => {
    const g = new THREE.BoxGeometry(0.4, 3, 0.4, 1, 7, 1);
    const pos = g.attributes.position.array, n = pos.length / 3;
    const first = (x: number, y: number, z: number): number => Array.from({ length: n }, (_, i) => i).find((i) => pos[i * 3] === x && pos[i * 3 + 1] === y && pos[i * 3 + 2] === z)!;
    const place = Array.from({ length: n }, (_, i) => first(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2])); // (one wind at a place, whichever face)
    const sway = Float32Array.from(place, (i) => 0.03 * (pos[i * 3 + 1] + 1.5)), wind = Uint8Array.from(place.flatMap((i) => [i * 37, i * 11, 0, i * 53].map((x) => x % 256)));
    const { patches, table, cells } = cut(analyse(g, { sway, wind }), [0, 0, 2]);
    expect(patches.length).toBeGreaterThan(7);
    const single = Array.from(cells.many).filter((c) => c === 1).length;
    expect(single).toBeGreaterThan(0);
    for (const p of patches) {
      const face = table.u[p.at * 4 + 1];
      expect(face >>> 31).toBe(0); // (a list of its own, never the patch's corners)
      const own = [0, 1, 2, 3].map((k) => table.f.subarray((face + k) * 4, (face + k) * 4 + 3));
      own.forEach((q, k) => {
        const i = first(q[0], q[1], q[2]);
        expect(table.u[(face + k) * 4 + 3]).toBe(packBend(sway[i], wind[i * 4], wind[i * 4 + 1], wind[i * 4 + 3]));
      });
      for (const c of p.corners) for (let a = 0; a < 3; a++) { // (and the patch lies within that face)
        expect(c[a]).toBeGreaterThanOrEqual(Math.min(...own.map((q) => q[a])) - 1e-6);
        expect(c[a]).toBeLessThanOrEqual(Math.max(...own.map((q) => q[a])) + 1e-6);
      }
    }
  });

  // 2026-12-29: a stone's sliver thrown across the sky in a failing mind's warp
  it('say where on its face each of their corners lies, on a face a hundredth of a millimetre wide as on any other', () => {
    const at = (x: number, y: number): Vec => [-237.4 + 0.8 * x, 13.9 + y, 555.2 - 0.6 * x]; // (as far from the world's middle as a stone stands: there 32 bits hold three hundredths of a millimetre)
    const n: Vec = [0.6, 0, 0.8];
    const slivers = new THREE.BufferGeometry();
    const corners = [0.2, 0.35, 0.5, 0.65, 0.8].flatMap((s, i) => {
      const [a, b, c, d] = [at(i, 0), at(i + s + 1e-5, 3 * s), at(i + 1, 3), at(i, 3)];
      return [a, b, c, a, c, d];
    });
    slivers.setAttribute('position', new THREE.Float32BufferAttribute(corners.flat(), 3));
    slivers.setAttribute('normal', new THREE.Float32BufferAttribute(corners.flatMap(() => n), 3));
    slivers.setAttribute('uv', new THREE.Float32BufferAttribute(corners.flatMap(([x, y]) => [x + 237.4, y]), 2));
    const cuts: [THREE.BufferGeometry, Vec, number][] = [
      [slivers, at(2, 1), 1e-4],
      [new THREE.BoxGeometry(1.3, 2.2, 0.7), [0, 0, 2], 1e-4],
      [new THREE.PlaneGeometry(3, 2), [0, 0, 1], 1e-4],
      [new THREE.CircleGeometry(1.6, 5), [0, 0, 1], 1e-4],
      [new THREE.CylinderGeometry(0.4, 0.9, 3, 7, 2), [0, 0, 2], 1e-4],
    ];
    for (const [g, eye, near] of cuts) {
      const { patches, table } = cut(analyse(g), eye);
      expect(patches.length).toBeGreaterThan(4);
      let thin = 0;
      for (const p of patches) {
        const [face, next] = [table.u[p.at * 4 + 1] & 0x7fffffff, table.u[p.at * 4 + 1] >>> 31 ? CORNER_TEXELS : 1];
        const own = [0, 1, 2, 3].map((k) => table.f.subarray((face + k * next) * 4, (face + k * next) * 4 + 3));
        const [e, f] = [1, 2].map((k) => new THREE.Vector3(...own[k]).sub(new THREE.Vector3(...own[0])));
        if (e.clone().cross(f).length() / Math.max(e.length(), f.length()) < 1e-4) thin++;
        p.corners.forEach((c, k) => {
          const place = table.u[(p.at + PLACE_AT) * 4 + k];
          const [x, y] = [(place & 0xffff) / PLACE_ONE, (place >>> 16) / PLACE_ONE];
          const shares = x >= y ? [1 - x, x - y, y, 0] : [1 - y, 0, x, y - x]; // (as the vertex stage has them)
          for (let a = 0; a < 3; a++) expect(Math.abs(shares.reduce((sum, w, i) => sum + w * own[i][a], 0) - c[a])).toBeLessThan(near);
        });
      }
      expect(thin > 0).toBe(g === slivers);
    }
  });

  it('reach no further than they are asked to along a long wall', () => {
    const A = analyse(new THREE.PlaneGeometry(40, 3));
    expect(cut(A, [0, 0, 60]).patches.length).toBe(0);
    const { patches } = cut(A, [10, 0, 1], { reach: 5 });
    expect(patches.length).toBeGreaterThan(0);
    for (const p of patches) expect(Math.min(...p.corners.map((c) => Math.hypot(c[0] - 10, c[1], c[2] - 1)))).toBeLessThanOrEqual(5 + D.patch * 1.5);
  });

  it('leave what lies outside the view\'s cone, and a face the eye stands well behind, but never what is near the eye', () => {
    const A = analyse(new THREE.BoxGeometry(3, 3, 3, 3, 3, 3)); // the eye inside it, as in a room
    const eye: Vec = [0.2, 0, 0.3];
    const half = (50 * Math.PI) / 180;
    const behind = D.view.near / Math.sin(half);
    const view: NearView = { apex: [eye[0], eye[1], eye[2] + behind], axis: [0, 0, -1], half, back: null }; // (a box's faces face out: from inside, a wall drawn from both sides)
    const all = cut(A, eye).patches, seen = cut(A, eye, { view }).patches;
    expect(seen.length).toBeLessThan(all.length * 0.8); // (in a room most of it is near or before the eye)
    const centre = (p: Patch): number[] => [0, 1, 2].map((c) => (p.corners[0][c] + p.corners[1][c] + p.corners[2][c] + p.corners[3][c]) / 4);
    const key = (p: Patch): string => p.corners.flat().join(',');
    const kept = new Set(seen.map(key));
    for (const p of all) {
      const c = centre(p);
      const [vx, vy, vz] = [c[0] - view.apex[0], c[1] - view.apex[1], c[2] - view.apex[2]];
      if (Math.acos(-vz / Math.hypot(vx, vy, vz)) < half - 0.2 || Math.hypot(c[0] - eye[0], c[1] - eye[1], c[2] - eye[2]) < D.view.near - 0.4) expect(kept.has(key(p))).toBe(true);
    }
    // the same box from outside: its far face, which the eye stands behind by more than the margin, left
    const from = cut(A, [0, 0, 4], { view: { apex: [0, 0, 4 + behind], axis: [0, 0, -1], half, back: D.back } }).patches;
    expect(from.some((p) => p.corners.every((c) => c[2] < -1.49))).toBe(false); // (the eye 5.5 m behind its plane)
    expect(from.some((p) => p.corners.every((c) => c[2] > 1.49))).toBe(true);
  });

  it('are drawn by as few grids as is worth it, each patch by its own or by one finer both ways', () => {
    const shapes = new Int32Array(SHAPES);
    const id = (a: number, b: number): number => LADDER.indexOf(a) * LADDER.length + LADDER.indexOf(b);
    shapes[id(16, 16)] = 200;
    shapes[id(12, 12)] = 3; // few: worth no draw of their own
    shapes[id(32, 4)] = 500;
    shapes[id(24, 20)] = 2; // no finer grid both ways is drawn
    const to = mergeShapes(shapes, 3000);
    expect(to[id(12, 12)]).toBe(id(16, 16));
    expect(to[id(32, 4)]).toBe(id(32, 4));
    expect(to[id(24, 20)]).toBe(id(24, 20));
    for (let s = 0; s < SHAPES; s++) {
      const [a, b] = shapeSides(s), [x, y] = shapeSides(to[s]);
      if (shapes[s] > 0) expect(x >= a && y >= b).toBe(true);
    }
    expect(Array.from(mergeShapes(shapes, 0))).toEqual(Array.from({ length: SHAPES }, (_, s) => s));
  });

  it('are cut the same whatever faces are laid out for whoever is asked, meanwhile, how far each may go in', () => {
    const A = analyse(new THREE.BoxGeometry(1.4, 1.1, 3).translate(0, 0, -1));
    const [alone, asked] = [newTable(8), newTable(8)];
    const [one, two] = [newCells(A, 1), newCells(A, 1)];
    for (let f = 0; f < A.count; f++) {
      const share = (): number => {
        for (let g = 0; g < A.count; g++) layOut(A, g, D); // (as displaceRoom.ts does, of what lies behind: of more points than the face has, and of fewer)
        return 1;
      };
      expect(cutFace(one, f, alone, D)).toBe(true);
      expect(cutFace(two, f, asked, D, { buried: null, share })).toBe(true);
    }
    expect(Array.from(two.many)).toEqual(Array.from(one.many));
    expect(asked.u).toEqual(alone.u);
  });

  it('take rows of the table of their own, give them back, and say so when it has none left', () => {
    const A = analyse(new THREE.BoxGeometry(6, 6, 6));
    const table = newTable(64);
    const { cells } = cut(A, [0, 0, 3.5], { table });
    const used = cells.rows.length;
    expect(used).toBeGreaterThan(1);
    expect(table.free.length).toBe(63 - used); // (the first row is the owners')
    expect(cells.rows.includes(0)).toBe(false);
    release(cells, table);
    expect(new Set(table.free).size).toBe(63);
    const small = newTable(2), few = newCells(A, 1);
    expect(Array.from(facesNear(A, 0, 0, 3.5, D.radius)).map((f) => cutFace(few, f, small, D))).toContain(false);
  });

  it('keep a lean within two millimetres, none exactly none, and the wind\'s bytes whole', () => {
    const lean = (w: number): number => ((w & 255) / 255) ** 2 * LEAN_MOST; // (shaders/displace.ts nearLean)
    for (let x = 0; x <= LEAN_MOST; x += 0.0007) expect(Math.abs(lean(packBend(x, 0, 0, 0)) - x)).toBeLessThan(0.002);
    expect(packBend(0, 0, 0, 0)).toBe(0);
    expect(Math.abs(lean(packBend(0.004, 0, 0, 0)) - 0.004)).toBeLessThan(2e-4); // (a trunk's at the height of a face)
    const w = packBend(LEAN_MOST * 3, 255, 128, 200);
    expect([w >>> 0 === w, w & 255, (w >>> 8) & 255, (w >>> 16) & 255, w >>> 24]).toEqual([true, 255, 255, 128, 200]);
  });

  it('keep a normal\'s axes exact and a colour within a hundredth, brighter than white too', () => {
    const unpack = (w: number): number[] => { // (shaders/displace.ts nearDirection)
      let [x, y] = [(w & 0xffff) / 32767 - 1, (w >>> 16) / 32767 - 1];
      const z = 1 - Math.abs(x) - Math.abs(y);
      if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (y < 0 ? -1 : 1)];
      const l = Math.hypot(x, y, z);
      return [x / l, y / l, z / l];
    };
    for (const a of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as Vec[]) unpack(packNormal(...a)).forEach((x, i) => expect(x).toBeCloseTo(a[i], 12));
    for (let i = 0; i < 200; i++) {
      const n = new THREE.Vector3(Math.sin(i * 1.7), Math.cos(i * 2.3), Math.sin(i * 0.61 + 1)).normalize();
      expect(dot(unpack(packNormal(n.x, n.y, n.z)), n.toArray())).toBeGreaterThan(1 - 1e-7);
    }
    for (const c of [[1, 1, 1], [0.2, 0.5, 0.9], [2.5, 1.2, 0.3], [0.03, 0.01, 0.02], [0, 0, 0]] as Vec[]) {
      const w = packColour(...c), s = 2 ** ((w >>> 27) - 16) / 512;
      [w & 511, (w >>> 9) & 511, (w >>> 18) & 511].forEach((x, i) => expect(Math.abs(x * s - c[i])).toBeLessThanOrEqual(Math.max(...c) * 0.01 + 1e-4));
    }
  });
});
