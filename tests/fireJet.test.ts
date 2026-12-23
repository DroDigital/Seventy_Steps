import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { FIRE_JET } from '../src/data/fxTuning';
import { fireJet, jetFlames } from '../src/render/fireJet';
import { createLooseFires, putOutLooseFires } from '../src/render/looseFires';

/** A trap's nozzle and a sorcerer's beam of flame (2026-12-22; render/fireJet.ts). */
describe('a jet of fire', () => {
  afterEach(putOutLooseFires);

  it('is seen over the whole of what it hurts from the first frame, and holds no gap', () => {
    for (const length of [1.2, 4.4, 14]) for (const age of [0, 0.017, 0.4, 97.31]) {
      const flames = jetFlames(length, age, { width: 1.3 });
      const lies = flames.filter((f) => f.height > 0.15).map((f) => [f.along, f.along + f.height] as const).sort((a, b) => a[0] - b[0]);
      let end = 0.4; // (the mouth itself is hot metal)
      for (const [from, to] of lies) {
        expect(from, `a gap ${end.toFixed(2)} m along ${length} m at ${age} s`).toBeLessThanOrEqual(end + 1e-6);
        end = Math.max(end, to);
      }
      expect(end).toBeGreaterThan(length * 0.95);
      for (const f of flames) expect(f.along).toBeLessThanOrEqual(length);
    }
  });

  it('runs from the mouth to the end, each flame its own all the way, growing as it goes', () => {
    const step = 0.02;
    const [now, then] = [jetFlames(4.4, 1), jetFlames(4.4, 1 + step)];
    const kept = now.flatMap((f) => then.filter((o) => o.own === f.own).map((o) => o.along - f.along));
    expect(kept.length).toBeGreaterThanOrEqual(now.length - 1); // (one may have been spent at the end)
    for (const d of kept) expect(d).toBeCloseTo(step * FIRE_JET.speed, 4);
    const mean = (l: number[]): number => l.reduce((a, b) => a + b, 0) / l.length;
    expect(mean(now.filter((f) => f.along > 2.4 && f.along < 3.6).map((f) => f.height))).toBeGreaterThan(1.4 * mean(now.filter((f) => f.along > 0.4 && f.along < 1.4).map((f) => f.height)));
  });

  it('curls upward at the end of a nozzle\'s, and says exactly where it hurts in a beam', () => {
    const end = (lift: number): ReturnType<typeof jetFlames>[number] => jetFlames(6, 2, { lift }).reduce((a, b) => (b.along > a.along ? b : a));
    expect(end(1).lean).toBeGreaterThan(0.4);
    expect(end(0).lean).toBe(0);
    expect(end(0).rise).toBe(0);
  });

  it('is laid along its line, whichever way that runs', () => {
    const scene = new THREE.Scene();
    const fires = createLooseFires(scene);
    const geo = (scene.children[0] as THREE.Mesh).geometry as THREE.InstancedBufferGeometry;
    const [from, to] = [{ x: 3, y: 1, z: -2 }, { x: -1, y: 2, z: 4 }];
    const line = new THREE.Line3(new THREE.Vector3(from.x, from.y, from.z), new THREE.Vector3(to.x, to.y, to.z));
    fireJet(from, to, 3, { width: 1, lift: 0 });
    fires.update({ x: 0, y: 1.6, z: 0 }, 3);
    expect(geo.instanceCount).toBeGreaterThan(10);
    const [at, axis] = [geo.getAttribute('aFlame'), geo.getAttribute('aAxis')];
    const way = line.delta(new THREE.Vector3()).normalize();
    for (let i = 0; i < geo.instanceCount; i++) {
      const p = new THREE.Vector3(at.getX(i), at.getY(i), at.getZ(i));
      expect(line.closestPointToPoint(p, true, new THREE.Vector3()).distanceTo(p)).toBeLessThan(0.3);
      expect(new THREE.Vector3(axis.getX(i), axis.getY(i), axis.getZ(i)).dot(way)).toBeCloseTo(1, 4);
    }
  });
});
