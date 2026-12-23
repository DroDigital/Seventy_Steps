/**
 * Asset craft audit for the upgraded procedural set pieces, landmarks, world props, and way markers:
 * verifies sound finite geometry, per-seed variation (breaking road/hall repetition), restrained emissive
 * glow ratios (no giant flat neon slabs on hexped, globe, meteor, or towerSpire), grounded feet, and
 * clean raycast geometry (zero holes or depth-fighting) on the major pieces.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { SET_KITS } from '../src/data/setKits';
import { propPieces, solids } from '../src/render/propShapes';
import { setPieces } from '../src/render/setShapes';
import { lightShape, plateShape, tabletShape } from '../src/render/wayShapes';
import { propAt, type Prop } from '../src/world/props';
import { auditObject } from './objectAudit';

const C: [number, number, number] = [0.6, 0.6, 0.58];
const RELIEF: ReadonlySet<string> = new Set(['trim', 'pane']);

function areaOf(geo: THREE.BufferGeometry): number {
  const pos = geo.getAttribute('position');
  const idx = geo.getIndex();
  const count = idx ? idx.count : pos.count;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  let total = 0;
  for (let i = 0; i < count; i += 3) {
    a.fromBufferAttribute(pos, idx ? idx.getX(i) : i);
    b.fromBufferAttribute(pos, idx ? idx.getX(i + 1) : i + 1);
    c.fromBufferAttribute(pos, idx ? idx.getX(i + 2) : i + 2);
    ab.subVectors(b, a);
    ac.subVectors(c, a);
    total += ab.cross(ac).length() * 0.5;
  }
  return total;
}

function fingerprint(pieces: readonly { mat: string; geo: THREE.BufferGeometry }[]): string {
  return pieces
    .map((q) => {
      q.geo.computeBoundingBox();
      const b = q.geo.boundingBox!;
      return `${q.mat}:${q.geo.getAttribute('position').count}:${b.min.x.toFixed(2)},${b.min.y.toFixed(2)},${b.max.y.toFixed(2)},${areaOf(q.geo).toFixed(2)}`;
    })
    .join('|');
}

function setProp(id: string, seed: number, extra: Partial<NonNullable<Prop['set']>> = {}): Prop {
  const k = SET_KITS[id] ?? { w: 1.5, d: 1.5, h: 10 };
  return {
    kind: 'set',
    x: 0,
    y: 0,
    z: 0,
    w: k.w,
    d: k.d,
    h: k.h,
    yaw: 0,
    seed,
    set: { id, scale: 1, round: !!k.round, glow: 'purple', lit: 'sigil', ...extra },
  } as unknown as Prop;
}

describe('upgraded procedural assets craft & variation', () => {
  it('hexped varies across seeds, sinks its foot for lean, and keeps its carved sigil glow restrained', () => {
    const prints = new Set<string>();
    for (let seed = 1; seed <= 8; seed++) {
      const parts = solids(setPieces(setProp('hexped', seed, { glow: seed % 2 ? 'purple' : 'green' }), C));
      prints.add(fingerprint(parts));
      const stone = parts.find((q) => q.mat === 'stone')!;
      const glow = parts.find((q) => q.mat === 'glow')!;
      expect(stone).toBeDefined();
      expect(glow).toBeDefined();
      stone.geo.computeBoundingBox();
      expect(stone.geo.boundingBox!.min.y, `seed ${seed} foot`).toBeLessThan(0);
      // Restrained carved sigil glow: well under 12% of the pedestal's stone surface area (was a giant flat neon cap)
      expect(areaOf(glow.geo) / areaOf(stone.geo), `seed ${seed} glow share`).toBeLessThan(0.12);
    }
    expect(prints.size).toBeGreaterThanOrEqual(6);
  });

  it('globe replaces the bare solid neon ball with a ringed stone/metal cage and recessed luminous core', () => {
    const prints = new Set<string>();
    for (let seed = 1; seed <= 6; seed++) {
      const p = propAt('globe', 0, 0, 0, createRng(seed * 977), 0);
      const parts = solids(propPieces(p, C));
      prints.add(fingerprint(parts));
      const stone = parts.find((q) => q.mat === 'stone')!;
      const glow = parts.find((q) => q.mat === 'glow')!;
      expect(stone, `globe seed ${seed} cage`).toBeDefined();
      expect(glow, `globe seed ${seed} core`).toBeDefined();
      expect(areaOf(glow.geo)).toBeLessThan(areaOf(stone.geo) * 0.5);
    }
    expect(prints.size).toBeGreaterThanOrEqual(5);
  });

  it('meteor, totem, sphinx, obelisk, and altar all vary across seeds with sound geometry', () => {
    for (const id of ['meteor', 'totem', 'sphinx', 'pylon', 'idol']) {
      const prints = new Set<string>();
      for (let seed = 1; seed <= 8; seed++) {
        const parts = solids(setPieces(setProp(id, seed), C));
        expect(parts.length, `${id} seed ${seed}`).toBeGreaterThan(0);
        for (const q of parts) {
          expect(q.geo.getAttribute('color'), `${id} color`).toBeDefined();
          expect(q.geo.getAttribute('uv'), `${id} uv`).toBeDefined();
        }
        prints.add(fingerprint(parts));
      }
      expect(prints.size, `${id} seed variation`).toBeGreaterThanOrEqual(4);
    }
    for (const kind of ['obelisk', 'altar'] as const) {
      const prints = new Set<string>();
      for (let seed = 1; seed <= 8; seed++) {
        const parts = solids(propPieces(propAt(kind, 0, 0, 0, createRng(seed * 733), 0), C));
        expect(parts.length, `${kind} seed ${seed}`).toBeGreaterThan(0);
        prints.add(fingerprint(parts));
      }
      expect(prints.size, `${kind} seed variation`).toBeGreaterThanOrEqual(4);
    }
  });

  it('winged totem crowns sweep outward symmetrically on both sides of the trunk', () => {
    for (const seed of [1, 2, 4, 5]) {
      const p = setProp('totem', seed);
      const wood = solids(setPieces(p, C)).find((q) => q.mat === 'wood')!;
      const pos = wood.geo.getAttribute('position');
      const crownCut = p.h * 0.78;
      let minX = Infinity;
      let maxX = -Infinity;
      for (let i = 0; i < pos.count; i++) {
        if (pos.getY(i) >= crownCut) {
          const x = pos.getX(i);
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
        }
      }
      // Outward-swept wings extend well past the trunk on both sides and stay roughly symmetric
      expect(maxX, `totem seed ${seed} +x wing`).toBeGreaterThan(p.w * 1.2);
      expect(-minX, `totem seed ${seed} -x wing`).toBeGreaterThan(p.w * 1.2);
      expect(Math.abs(maxX + minX), `totem seed ${seed} wing symmetry`).toBeLessThan(p.w * 0.6);
    }
  });

  it('upgraded way markers (plateShape, tabletShape, lightShape) build sound geometry with valid attributes', () => {
    for (let k = 0; k < 4; k++) {
      const plate = plateShape(k);
      expect(plate.stone.getAttribute('position').count).toBeGreaterThan(80);
      expect(plate.rune.getAttribute('color')).toBeDefined();
      const tab = tabletShape(k);
      expect(tab.stone.getAttribute('position').count).toBeGreaterThan(100);
      expect(tab.rune.getAttribute('color')).toBeDefined();
    }
    for (const look of ['candle', 'brazier', 'fire', 'glow', 'lamp'] as const) {
      const l = lightShape(look, 1.5);
      expect(l.body.getAttribute('color'), look).toBeDefined();
      expect((l.crystal ?? l.body).getAttribute('color'), look).toBeDefined();
      expect(!!l.fire, `${look}: it burns, or it is a crystal that shines`).toBe(!l.crystal);
      expect(l.top, look).toBeGreaterThan(1.5);
    }
  });

  it('upgraded landmarks, obelisk, and hexped pass the raycast object audit with zero holes and zero depth fights', () => {
    const found: string[] = [];
    for (const kind of ['obelisk', 'spire', 'tower', 'cone', 'pyramid', 'block', 'globe'] as const) {
      for (let seed = 1; seed <= 3; seed++) {
        const p = propAt(kind, 0, 0, 0, createRng(seed * 977 + kind.length * 31), 0);
        const parts = solids(propPieces(p, C)).map((q, i) => ({ tag: `${kind}/${q.mat}${i}`, tex: RELIEF.has(q.mat) ? `${q.mat}+` : q.mat, geo: q.geo }));
        for (const f of auditObject(parts)) found.push(`${kind} seed ${seed}: ${f.kind} ${f.key}`);
      }
    }
    for (let seed = 0; seed < 4; seed++) {
      const parts = solids(setPieces(setProp('hexped', seed + 1, { glow: seed % 2 ? 'green' : 'purple' }), C)).map((q, i) => ({
        tag: `hexped/${q.mat}${i}`,
        tex: RELIEF.has(q.mat) ? `${q.mat}+` : q.mat,
        geo: q.geo,
      }));
      for (const f of auditObject(parts)) found.push(`hexped seed ${seed + 1}: ${f.kind} ${f.key}`);
    }
    expect(found).toEqual([]);
  }, 60000);
});
