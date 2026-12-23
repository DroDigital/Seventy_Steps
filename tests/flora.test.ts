/**
 * Round 125, the flora library (tools/flora, render/floraData.ts, render/floraKit.ts): every tree, conifer and growing bush a realm draws
 * is modelled, in more than one variant; every model decodes whole; a library tree stands on its prop as tall as it and with its trunk's
 * foot as thick as its collider; no leaf hangs in the air; every point carries its wind; a wind-bent pine leans down its realm's wind.
 */
import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { FLORA_INDEX } from '../src/data/flora/floraIndex';
import { FOGS } from '../src/data/fogs';
import { PROP_LOOKS } from '../src/data/propLooks';
import { floraModel, FLORA_VARIANTS, loadFlora, type FloraRing } from '../src/render/floraData';
import { floraFor, floraProp } from '../src/render/floraKit';
import { propPieces, solids, type SolidPiece } from '../src/render/propShapes';
import type { Prop } from '../src/world/props';
import { formsOf, propOfForm } from './propForms';

beforeAll(loadFlora);

const C: [number, number, number] = [0.6, 0.6, 0.58];
const BUILT = new Set(['crystal', 'tube']); // the bushes still built in code (stone and bone, not what grows)
const points = (g: THREE.BufferGeometry): THREE.Vector3[] => {
  const pos = g.getAttribute('position');
  return Array.from({ length: pos.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(pos, i));
};
const piecesOf = (kind: 'tree' | 'pine' | 'bush', key: 'trees' | 'pines' | 'bushes', form: string, nth = 0): { p: ReturnType<typeof propOfForm>; parts: SolidPiece[] } => {
  const found = propOfForm(kind, key, form, nth);
  return { p: found, parts: found ? solids(propPieces(found.p, C, found.region)) : [] };
};

/** The radius of the circle that best fits points seen from above (Kasa's fit: x2 + z2 + Dx + Ez + F = 0, least squares). */
function circleRadius(pts: THREE.Vector3[]): number {
  const m = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  const r = [0, 0, 0];
  for (const { x, z } of pts) {
    const row = [x, z, 1];
    const q = -(x * x + z * z);
    for (let i = 0; i < 3; i++) {
      r[i] += row[i] * q;
      for (let j = 0; j < 3; j++) m[i][j] += row[i] * row[j];
    }
  }
  const det = (a: number[][]): number => a[0][0] * (a[1][1] * a[2][2] - a[1][2] * a[2][1]) - a[0][1] * (a[1][0] * a[2][2] - a[1][2] * a[2][0]) + a[0][2] * (a[1][0] * a[2][1] - a[1][1] * a[2][0]);
  const d0 = det(m);
  if (Math.abs(d0) < 1e-9) return NaN;
  const [D, E, F] = [0, 1, 2].map((k) => det(m.map((row, i) => row.map((v, j) => (j === k ? r[i] : v)))) / d0);
  return Math.sqrt(Math.max(0, (D * D + E * E) / 4 - F));
}

describe('the flora library (round 125)', () => {
  it('models every tree and conifer the realms draw, and every bush that grows, each in three variants or more', () => {
    for (const form of formsOf('trees')) expect(FLORA_VARIANTS.get(`tree.${form}`) ?? 0, form).toBeGreaterThanOrEqual(3);
    for (const form of formsOf('pines')) expect(FLORA_VARIANTS.get(`pine.${form}`) ?? 0, form).toBeGreaterThanOrEqual(3);
    for (const form of formsOf('bushes').filter((f) => !BUILT.has(f))) expect(FLORA_VARIANTS.get(`bush.${form}`) ?? 0, form).toBeGreaterThanOrEqual(3);
    for (const form of ['sapling', 'fir']) expect(FLORA_VARIANTS.get(`under.${form}`) ?? 0, form).toBeGreaterThanOrEqual(3);
  });

  it('decodes every model whole: finite points, faces on its own points, cards in the atlas, lights within their range', () => {
    for (const id of Object.keys(FLORA_INDEX)) {
      const m = floraModel(id)!;
      expect(m, id).not.toBeNull();
      for (const part of [m.wood, m.leaf]) {
        if (!part) continue;
        expect(part.pos.every(Number.isFinite), id).toBe(true);
        expect(Math.max(...part.index), id).toBeLessThan(part.light.length);
        expect(part.light.every((l) => l >= 0.29 && l <= 1), id).toBe(true);
      }
      if (m.cards) {
        expect(m.cards.centre.every(Number.isFinite), id).toBe(true);
        expect(Math.max(...m.cards.cell), id).toBeLessThan(16);
      }
      expect(m.info.h, id).toBeGreaterThan(0.3);
    }
  });

  it('stands a tree as tall as its prop, its trunk\'s foot as thick as its collider', () => {
    for (const [kind, key] of [['tree', 'trees'], ['pine', 'pines']] as const) {
      for (const form of formsOf(key)) {
        for (const nth of [0, 1, 2]) {
          const { p, parts } = piecesOf(kind, key, form, nth);
          if (!p) continue;
          const all = parts.flatMap((q) => points(q.geo));
          const top = Math.max(...all.map((v) => v.y));
          expect(top / p.p.h, `${form} ${nth} top`).toBeGreaterThan(0.95);
          expect(top / p.p.h, `${form} ${nth} top`).toBeLessThan(1.05);
          const trunk = parts.find((q) => q.mat === 'bark')!;
          const m = floraFor(kind, form, p.p.seed)!;
          const fork = (m.info.fork * p.p.h) / m.info.h; // (the limbs leave the trunk from its axis there: below it is the trunk alone)
          // A trunk's points are still in the wind (a bough's or a twig's drooping past it are not). A leaning trunk's rings are neither about the
          // prop's own axis nor level, so the band may hold part of one: its girth is the radius of the circle that fits the points it holds.
          const reach = trunk.geo.getAttribute('aWind').array as Uint8Array;
          const band = points(trunk.geo).filter((v, i) => reach[i * 4 + 1] === 0 && v.y > 0.9 && v.y < Math.min(1.6, fork * 0.9)); // above the flare, where a body meets it
          if (band.length < 4) continue; // (a limb leaves it as low as a body: a blasted tree's broken stubs)
          const girth = circleRadius(band);
          if (!Number.isFinite(girth)) continue; // (its points lie in a line: too little of a ring to measure)
          expect(girth / p.p.w, `${form} ${nth} girth`).toBeGreaterThan(0.75);
          expect(girth / p.p.w, `${form} ${nth} girth`).toBeLessThan(1.35);
        }
      }
    }
  });

  it('ends no trunk square where it parts: it runs on up the stem that leads it, to a point (2026-12-23)', () => {
    for (const id of Object.keys(FLORA_INDEX).filter((k) => /^(tree|pine)\./.test(k) && !k.startsWith('tree.fungal'))) { // (a stalk ends flush under its cap)
      const m = floraModel(id)!;
      const { to, rings } = m.limbs[0];
      const end = rings.at(-1)!;
      const [x, y, z] = m.wood!.pos.slice(to * 3 - 3, to * 3); // its tip
      expect(Math.hypot(x - end.x, y - end.y, z - end.z) / end.r, id).toBeGreaterThan(1.5);
    }
  });

  it('stands no trunk that swells or narrows at a height, and no bough thicker than its trunk, on the thinnest prop or the stoutest (2026-12-23)', () => {
    // the sizes a prop is given (world/props.ts), its thinnest and stoutest, its lowest and tallest
    const sizes = { tree: [[0.25, 5], [0.25, 9], [0.4, 5], [0.4, 9]], pine: [[0.22, 7], [0.22, 12], [0.34, 7], [0.34, 12]] } as const;
    for (const id of Object.keys(FLORA_INDEX).filter((k) => /^(tree|pine)\./.test(k))) {
      const [kind, form, v] = id.split('.') as ['tree' | 'pine', string, string];
      const [trunk, ...limbs] = floraModel(id)!.limbs;
      for (const [w, h] of sizes[kind]) {
        const p: Prop = { kind, x: 0, y: 0, z: 0, w, d: 0, h, yaw: 0, seed: Number(v) };
        const pos = floraProp(kind, form, p, PROP_LOOKS.dunwich)!.find((q) => q.mat === 'bark')!.geo!.getAttribute('position');
        const stood = (r: FloraRing): { at: THREE.Vector3; r: number } => {
          const pts = Array.from({ length: r.to - r.from === 3 ? 3 : r.to - r.from - 1 }, (_, i) => new THREE.Vector3().fromBufferAttribute(pos, r.from + i));
          const at = pts.reduce((s, q) => s.add(q), new THREE.Vector3()).divideScalar(pts.length);
          return { at, r: pts.reduce((s, q) => s + q.distanceTo(at), 0) / pts.length };
        };
        const rings = trunk.rings.map(stood);
        const what = `${id} ${w} by ${h}`;
        for (let k = 1; k < rings.length; k++) {
          if (rings[k - 1].at.y < 1) continue; // (its foot flares)
          const as = trunk.rings[k].r / trunk.rings[k - 1].r; // how it was modelled to go on from the ring below
          expect(rings[k].r / rings[k - 1].r, `${what}: swells at ${rings[k].at.y.toFixed(1)} m`).toBeLessThan(1.15);
          expect(rings[k].r / rings[k - 1].r / as, `${what}: a ledge at ${rings[k].at.y.toFixed(1)} m`).toBeGreaterThan(0.8);
        }
        for (const limb of limbs) {
          if (limb.root || !limb.rings.length) continue;
          const foot = stood(limb.rings[0]);
          const near = rings.reduce((a, b) => (b.at.distanceTo(foot.at) < a.at.distanceTo(foot.at) ? b : a));
          if (near.at.distanceTo(foot.at) < 0.6) expect(foot.r / near.r, `${what}: a bough at ${foot.at.y.toFixed(1)} m`).toBeLessThan(1.05);
        }
      }
    }
  });

  it('hangs no leaf in the air: every card is held on drawn wood, at its foot or, a strand, at its head (2026-12-12: it was 1.6 m of any corner)', () => {
    const along = (g: THREE.BufferGeometry): THREE.Vector3[] => { // the wood's points and points along its faces' edges: a twig is one long spike
      const pts = points(g);
      const index = g.getIndex()!.array;
      const out = [...pts];
      for (let k = 0; k < index.length; k += 3) {
        for (const [i, j] of [[0, 1], [1, 2], [2, 0]]) {
          const [a, b] = [pts[index[k + i]], pts[index[k + j]]];
          const steps = Math.min(8, Math.floor(a.distanceTo(b) / 0.15));
          for (let q = 1; q < steps; q++) out.push(a.clone().lerp(b, q / steps));
        }
      }
      return out;
    };
    const sets: [kind: 'tree' | 'pine', key: 'trees' | 'pines', forms: string[]][] = [
      ['tree', 'trees', formsOf('trees').filter((f) => f !== 'fungal' && f !== 'blasted')],
      ['pine', 'pines', formsOf('pines').filter((f) => f !== 'cypress')], // (a cypress is a flame of cards all over, with no bough to hold one)
    ];
    for (const [kind, key, forms] of sets) {
      for (const form of forms) {
        for (const nth of [0, 1]) {
          const { p, parts } = piecesOf(kind, key, form, nth);
          const leaves = parts.find((q) => q.mat === 'foliage');
          if (!p || !leaves) continue;
          const wood = along(parts.find((q) => q.mat === 'bark')!.geo);
          const corners = points(leaves.geo);
          let far = 0;
          for (let k = 0; k + 3 < corners.length; k += 4) {
            const ends = [corners[k].clone().lerp(corners[k + 1], 0.5), corners[k + 2].clone().lerp(corners[k + 3], 0.5)]; // the middle of its foot, of its head
            if (Math.min(...ends.flatMap((e) => wood.map((w) => w.distanceTo(e)))) > 0.3) far++;
          }
          expect(far / (corners.length / 4), `${form} ${nth}`).toBeLessThan(0.02);
        }
      }
    }
  });

  it('parts some trunks into stems and grows no crown even all round (2026-12-12)', () => {
    let parted = 0;
    let uneven = 0;
    let all = 0;
    for (const [id, info] of Object.entries(FLORA_INDEX)) {
      if (!/^tree\.(oak|maple|elm|birch|dead|swamp|sinew)\./.test(id)) continue;
      all++;
      const m = floraModel(id)!;
      const w = m.wood!;
      // a stem is bark still in the wind (reach 0) well above the first fork and well off the trunk's line
      let off = 0;
      for (let i = 0; i < w.light.length; i++) if (w.reach[i] === 0 && w.pos[i * 3 + 1] > info.fork + 1 && Math.hypot(w.pos[i * 3], w.pos[i * 3 + 2]) > 0.9) off++;
      if (off > 12) parted++;
      const [cx, , cz, rx, , rz] = info.crown;
      if (Math.hypot(cx, cz) > 0.12 * Math.max(rx, rz)) uneven++; // its crown's middle is not over its foot
    }
    expect(parted / all).toBeGreaterThan(0.25);
    expect(parted / all).toBeLessThan(0.8); // (and not every one: a wood of forks is as even as a wood of poles)
    expect(uneven / all).toBeGreaterThan(0.6);
  });

  it('gives every point its wind: a trunk\'s foot still, the boughs reaching, the leaves\' free corners fluttering', () => {
    const { parts } = piecesOf('tree', 'trees', 'oak');
    const wood = parts.find((q) => q.mat === 'bark')!.geo;
    const leaves = parts.find((q) => q.mat === 'foliage')!.geo;
    for (const g of [wood, leaves]) {
      expect(g.getAttribute('aWind').itemSize).toBe(4);
      expect(g.getAttribute('aSway')).toBeDefined();
    }
    const w = wood.getAttribute('aWind').array as Uint8Array;
    const pos = wood.getAttribute('position');
    for (let i = 0; i < pos.count; i++) if (pos.getY(i) < 0.5) expect(w[i * 4 + 1], 'reach at the foot').toBe(0);
    expect(Math.max(...Array.from(w).filter((_, i) => i % 4 === 1))).toBeGreaterThan(40);
    const l = leaves.getAttribute('aWind').array as Uint8Array;
    expect(Math.max(...Array.from(l).filter((_, i) => i % 4 === 2))).toBe(255);
    expect(Math.min(...Array.from(l).filter((_, i) => i % 4 === 2))).toBeLessThan(100);
  });

  it('is the same each time it is built', () => {
    const a = piecesOf('pine', 'pines', 'fir').parts;
    const b = piecesOf('pine', 'pines', 'fir').parts;
    expect(Array.from(a[1].geo.getAttribute('position').array)).toEqual(Array.from(b[1].geo.getAttribute('position').array));
  });

  it('leans a wind-bent pine down its realm\'s wind, whichever way its prop was turned', () => {
    for (const nth of [0, 1, 2]) {
      const found = propOfForm('pine', 'pines', 'windswept', nth)!;
      const crown = solids(propPieces(found.p, C, found.region)).find((q) => q.mat === 'foliage')!;
      const mid = points(crown.geo).reduce((s, v) => s.add(v), new THREE.Vector3()).multiplyScalar(1 / crown.geo.getAttribute('position').count);
      const [s, c] = [Math.sin(found.p.yaw), Math.cos(found.p.yaw)];
      const world = [mid.x * c + mid.z * s, -mid.x * s + mid.z * c]; // as propMeshes turns it into the world
      const wind = FOGS[found.region]!.wind;
      expect(world[0] * wind[0] + world[1] * wind[1], `${nth}`).toBeGreaterThan(0);
    }
  });
});
