import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildFigure, type Figure } from '../src/render/figures';
import { poseGroundPickup, riseAt, heave } from '../src/render/lootPose';
import { bubbleAt, heartbeat } from '../src/render/lootVial';
import { hueOf, takeAt } from '../src/render/lootTake';
import { CASKET } from '../src/render/lootCasket';
import { ERRANDS } from '../src/data/errands';
import { LOOT_TAKE } from '../src/data/lootTuning';
import { ARMS } from '../src/render/armsMeshes';

const LOOT = ['cache', 'shardCache', 'ammo', 'flask', 'keepsake', 'vial', ...Object.keys(ARMS).map((id) => `arm:${id}`), ...Object.keys(ERRANDS).map((id) => `errand:${id}`)];

function bounds(f: Figure, name?: string): THREE.Box3 {
  f.root.updateMatrixWorld(true);
  const box = new THREE.Box3();
  const of = name ? f.root.getObjectByName(name)! : f.root;
  of.traverse((o) => o instanceof THREE.Mesh && box.expandByObject(o));
  return box;
}

describe('ground pickup figures (2026-12-10)', () => {
  it('builds every find with finite geometry, colours and several parts', () => {
    for (const model of LOOT) {
      const f = buildFigure(model);
      let meshes = 0;
      f.root.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        meshes++;
        const [pos, col] = [o.geometry.getAttribute('position'), o.geometry.getAttribute('color')];
        expect(col, `${model} has vertex colours`).toBeDefined();
        for (let i = 0; i < pos.count; i++) expect(Number.isFinite(pos.getX(i) + pos.getY(i) + pos.getZ(i)), model).toBe(true);
      });
      expect(meshes, model).toBeGreaterThan(3);
      expect(f.rig, model).toBe('prop');
    }
  });

  it('stands each find on the ground: nothing far below it, all of it within a metre and a half', () => {
    for (const model of LOOT) {
      const b = bounds(buildFigure(model));
      expect(b.min.y, model).toBeGreaterThan(-0.03);
      expect(b.min.y, model).toBeLessThan(model === 'vial' ? 0.07 : 0.02); // (a Silver Vial hangs; the light it draws under it lies over a hall's carpet, 4.5 cm thick)
      expect(b.max.y, model).toBeLessThan(1.5);
      expect(Math.max(b.max.x - b.min.x, b.max.z - b.min.z), model).toBeLessThan(1.4);
    }
  });

  it('leaves the casket open: its lid thrown back behind it, the Echoes showing over the lip', () => {
    const f = buildFigure('cache');
    const lid = bounds(f, 'casket-lid');
    expect(lid.max.z).toBeLessThan(0.05); // nothing of the lid over the opening
    expect(lid.min.z).toBeLessThan(-CASKET.d / 2);
    const light = bounds(f, 'cache-light');
    expect(light.max.y).toBeGreaterThan(CASKET.foot + CASKET.h + 0.05);
    const ray = new THREE.Raycaster(new THREE.Vector3(0, 2, 0), new THREE.Vector3(0, -1, 0));
    const first = ray.intersectObject(f.root, true)[0];
    expect(first.object.parent?.name === 'cache-light' || first.object.parent?.name?.startsWith('casket-rise')).toBe(true); // seen from above, the light comes first
  });

  it('puts the shard over its own casket only, and lays the weapon along its sawhorse', () => {
    expect(buildFigure('shardCache').root.getObjectByName('shard-stone')).toBeDefined();
    expect(buildFigure('cache').root.getObjectByName('shard-stone')).toBeUndefined();
    for (const id of Object.keys(ARMS)) {
      const f = buildFigure(`arm:${id}`);
      const run = f.root.getObjectByName('arm-gleam')!.userData.run as [number, number];
      expect(run[1] - run[0], id).toBeGreaterThan(0.12); // the glint has the length of the blade to run
    }
  });

  it('animates the lights, lids and glints while the containers stay on the ground', () => {
    for (const model of LOOT) {
      const f = buildFigure(model);
      const before = bounds(f).min.y;
      for (const t of [0, 0.7, 1.9, 4.3, 11]) poseGroundPickup(f, t);
      expect(f.body.position.y, model).toBe(0);
      expect(f.root.position.y, model).toBe(0);
      expect(bounds(f).min.y, model).toBeGreaterThan(before - 0.02);
    }
    const cache = buildFigure('cache');
    const orbitless = cache.root.getObjectByName('casket-rise-0')!;
    poseGroundPickup(cache, 1);
    const y1 = orbitless.position.y;
    poseGroundPickup(cache, 1.5);
    expect(orbitless.position.y).not.toBe(y1);
  });

  it('poses from time alone: the same moment twice is the same pose', () => {
    const f = buildFigure('keepsake');
    const lid = f.root.getObjectByName('keep-lid')!;
    poseGroundPickup(f, 3.3);
    const a = lid.rotation.x;
    poseGroundPickup(f, 8);
    poseGroundPickup(f, 3.3);
    expect(lid.rotation.x).toBe(a);
  });

  it('keeps the timing curves in their ranges', () => {
    for (let t = 0; t < 10; t += 0.05) {
      expect(heartbeat(t)).toBeGreaterThanOrEqual(0);
      expect(heartbeat(t)).toBeLessThanOrEqual(1);
      expect(heave(t, 0.55)).toBeLessThanOrEqual(1);
      const m = riseAt(1, 3, t);
      expect(m.size).toBeGreaterThanOrEqual(0);
      expect(m.y).toBeLessThan(0.7);
      const b = bubbleAt(2, t);
      expect(b.y).toBeGreaterThan(0);
      expect(b.size).toBeLessThanOrEqual(1);
    }
  });
});

describe('a find taken up (2026-12-10)', () => {
  it('rises, then is drawn in, shrinking and dithered away by its end', () => {
    const start = takeAt(0);
    expect(start).toMatchObject({ lift: 0, scale: 1, drawn: 0, ghost: 0 });
    const risen = takeAt(LOOT_TAKE.rise);
    expect(risen.lift).toBeCloseTo(LOOT_TAKE.lift);
    expect(risen.scale).toBeGreaterThan(1);
    expect(risen.drawn).toBe(0);
    const end = takeAt(1);
    expect(end.drawn).toBeCloseTo(1);
    expect(end.ghost).toBe(1);
    expect(end.scale).toBeLessThan(0.15);
    let last = -1;
    for (let u = 0; u <= 1; u += 0.05) {
      const s = takeAt(u);
      expect(s.drawn).toBeGreaterThanOrEqual(last);
      last = s.drawn;
    }
  });

  it('gives every find a light of its own', () => {
    for (const model of LOOT) expect(hueOf(model).every((c) => c >= 0 && c <= 1), model).toBe(true);
    expect(hueOf('cache')).not.toEqual(hueOf('keepsake'));
  });
});
