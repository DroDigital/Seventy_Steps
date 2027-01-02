/**
 * The ring that the thing in the night sky leaves about his feet (docs/OUTSIDENESS.md 4.3): on bare ground it is made of what lay loose there
 * (render/claimStrewn.ts), and all of it lies straight away from where he stood, about a place swept clean.
 */
import * as THREE from 'three';
import { beforeEach, describe, expect, it } from 'vitest';
import { RING_KEY, ringKey } from '../src/data/outsideKeys';
import { CLAIM_RING, createClaimRing, ringOf } from '../src/render/claimRing';
import { leavesOf, LIES_ON, marksOf, strewnFor, type Strewn } from '../src/render/claimStrewn';
import { createGame } from '../src/systems/game';
import { createOverworld } from '../src/systems/overworld';
import type { GroundKind } from '../src/world/groundKind';

const GROUNDS = Object.keys(LIES_ON) as GroundKind[];
const REACH = CLAIM_RING.bare;
const flat = (): number => 0;

describe('what lay loose', () => {
  it('lies straight away from him, each with a few degrees of error and no more', () => {
    for (const ground of GROUNDS) {
      const all = strewnFor(0.37, ground, REACH);
      for (const m of [...all.dust, ...all.stalks, ...all.leaves]) expect(Math.abs(m.lean), ground).toBeLessThan(0.17); // (ten degrees)
    }
  });

  it('leaves the ground about his feet bare, and lies thickest where it came to rest', () => {
    for (const ground of ['cobble', 'dirt', 'boards', 'leaves'] as const) {
      const { leaves } = strewnFor(0.37, ground, REACH);
      const within = (from: number, to: number): number => leaves.filter((l) => l.far >= from * REACH && l.far < to * REACH).length;
      expect(Math.min(...leaves.map((l) => l.far)), ground).toBeGreaterThan(0.29 * REACH);
      const [swept, wreath, strays] = [within(0, 0.7), within(0.74, 0.98), within(1.1, 2)];
      expect(wreath, ground).toBeGreaterThan(leaves.length * 0.6);
      expect(swept, `${ground}: clean within`).toBeLessThan(leaves.length * 0.12);
      expect(strays, `${ground}: it runs out, or it would be a wreath on a door`).toBeGreaterThan(leaves.length * 0.03);
      expect(Math.max(...leaves.map((l) => l.far)), ground).toBeLessThan(1.4 * REACH);
    }
  });

  it('lies on every side of him alike', () => {
    const { leaves } = strewnFor(0.62, 'cobble', REACH);
    const sides = Array.from({ length: 12 }, () => 0);
    for (const l of leaves) sides[Math.floor((((l.turn % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 6))]!++;
    for (const n of sides) expect(n).toBeGreaterThan((leaves.length / 12) * 0.6);
  });

  it('is the same whenever one comes back to the place, and another elsewhere', () => {
    expect(strewnFor(0.37, 'cobble', REACH)).toEqual(strewnFor(0.37, 'cobble', REACH));
    expect(strewnFor(0.37, 'cobble', REACH).leaves[5]).not.toEqual(strewnFor(0.38, 'cobble', REACH).leaves[5]);
  });

  it('is no leaf where none can lie', () => {
    for (const ground of ['sand', 'snow', 'grass'] as const) expect(strewnFor(0.37, ground, REACH).leaves, ground).toEqual([]);
    expect(strewnFor(0.37, 'water' as GroundKind, REACH)).toEqual({ dust: [], stalks: [], leaves: [] });
  });
});

describe('a leaf', () => {
  const one = (over: Partial<Strewn> = {}): Strewn => ({ turn: 0.7, far: 1.3, long: 0.1, broad: 0.8, lean: 0, tone: 0.5, ...over });

  it('has its stem toward him and its tip away', () => {
    for (const tone of [0.1, 0.5, 0.9]) {
      const { geo } = leavesOf([one({ tone })], flat);
      const [at, along] = [geo.getAttribute('position'), geo.getAttribute('uv')];
      let [stem, tip] = [0, 0];
      for (let i = 0; i < at.count; i++) {
        const far = Math.hypot(at.getX(i), at.getZ(i));
        if (along.getX(i) === 0) stem = far;
        if (along.getX(i) === 1) tip = far;
      }
      expect(tip - stem).toBeCloseTo(0.1, 5);
    }
  });

  it('lies on the ground as that lies, and not in it', () => {
    const slope = (x: number): number => x * 0.2;
    const { geo } = leavesOf([one({ turn: Math.PI / 2, far: 1 })], slope);
    const at = geo.getAttribute('position');
    for (let i = 0; i < at.count; i++) expect(at.getY(i)).toBeGreaterThanOrEqual(0.2);
    for (let i = 0; i < at.count; i++) expect(at.getY(i)).toBeLessThan(0.28);
  });

  it('comes as the ring runs outward: none at his feet, and all at the end', () => {
    const { leaves } = strewnFor(0.37, 'cobble', REACH);
    const { geo, upTo } = leavesOf(leaves, flat);
    expect(upTo(0)).toBe(0);
    expect(upTo(Infinity)).toBe(geo.index!.count);
    let last = 0;
    for (let far = 0; far < 1.5 * REACH; far += 0.05) {
      const n = upTo(far);
      expect(n).toBeGreaterThanOrEqual(last);
      expect(n % 3).toBe(0);
      last = n;
    }
    for (const name of ['position', 'normal', 'color']) expect([...geo.getAttribute(name).array].every(Number.isFinite), name).toBe(true);
  });
});

describe('the marks', () => {
  it('have one strip for each, and a shadow for every leaf', () => {
    const all = strewnFor(0.37, 'dirt', REACH);
    const geo = marksOf(all, (x, z) => x * 0.1 + z * 0.05, CLAIM_RING.lift);
    expect(geo.index!.count / 6).toBe(all.dust.length + all.stalks.length + all.leaves.length);
    const at = geo.getAttribute('position');
    for (let i = 0; i < at.count; i += 7) expect(at.getY(i)).toBeCloseTo(at.getX(i) * 0.1 + at.getZ(i) * 0.05 + CLAIM_RING.lift, 5);
  });
});

describe('the ring in the land', () => {
  it('lies where the rules have kept it', () => {
    expect(ringOf(new Set(['claim', 'sung:1']))).toBeNull();
    expect(ringOf(new Set(['claim', ringKey(-72.13, 214.06)]))).toEqual({ x: -72.1, z: 214.1 });
    expect(ringOf(new Set([`${RING_KEY}here,there`]))).toBeNull();
  });

  const scene = new THREE.Scene();
  const g = createGame({ bare: true, luck: false, seed: 3 });
  g.overworld = createOverworld('arkham');
  const ring = createClaimRing(scene, g);
  const part = (name: string): THREE.Mesh | undefined => scene.children.find((c) => c.name === name) as THREE.Mesh | undefined;
  beforeEach(() => g.overworld!.told.clear());

  it('is nowhere before its night', () => {
    ring.update({ x: 0, z: 15 }, null);
    expect(scene.children).toEqual([]);
  });

  it('runs outward while it comes, lies for good once it is kept, and is not drawn from across the land', () => {
    const [x, z] = [-72.1, 214]; // (on the stones of a street in Arkham)
    const eye = { x, z: z + 5 };
    ring.update(eye, { x, z, share: 0.5 });
    const [marks, leaves] = [part('claim ring')!, part('claim ring leaves')!];
    const half = leaves.geometry.drawRange.count;
    ring.update(eye, { x, z, share: 0.95 });
    expect(leaves.geometry.drawRange.count).toBeGreaterThan(half);
    g.overworld!.told.add(ringKey(x, z));
    ring.update(eye, null);
    expect(leaves.geometry.drawRange.count).toBe(leaves.geometry.index!.count);
    expect([marks.position.x, marks.position.z]).toEqual([x, z]);
    expect(marks.visible).toBe(true);
    ring.update({ x, z: z + CLAIM_RING.sight + 1 }, null);
    expect([marks.visible, leaves.visible]).toEqual([false, false]);
  });

  it('goes with its journey', () => {
    ring.update({ x: -72.1, z: 219 }, null);
    expect(part('claim ring')!.visible).toBe(false);
  });
});
