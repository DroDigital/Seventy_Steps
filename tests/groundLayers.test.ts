import * as THREE from 'three';
import { expect, it } from 'vitest';
import { lookOf } from '../src/render/attackLook';
import { createBurntGround } from '../src/render/burntGround';
import { createDecals } from '../src/render/decals';
import { LAYERS } from '../src/render/groundLayers';
import { createShadows } from '../src/render/shadows';
import { spatPool, stuffOf } from '../src/render/spatPools';
import { createGame } from '../src/systems/game';

// 2026-12-28: three draws what is named see-through after everything solid, the marks of coming blows with it, so a pool, scorched ground and the round shadow under a body lay over the warning and hid it
it('what lies flat on the ground is drawn after the floor and before the marks of coming blows, which lie over all of it', () => {
  const scene = new THREE.Scene();
  const laid = (make: () => void): [THREE.Material, number][] => { // what it adds to the scene: how each is drawn, and when
    const had = new Set(scene.children);
    make();
    const own: [THREE.Material, number][] = [];
    for (const o of scene.children) if (!had.has(o)) o.traverse((m) => { if (m instanceof THREE.Mesh) own.push([m.material as THREE.Material, m.renderOrder]); });
    return own;
  };
  const marks = laid(() => createDecals(scene));
  expect(marks.map(([, order]) => order)).toEqual([LAYERS.mark]);
  const lies = {
    'a pool': laid(() => scene.add(spatPool(1.5, stuffOf('yig', lookOf('yig')), 0.3, true))),
    "a body's shadow": laid(() => createShadows(scene, createGame())),
    'scorched ground': laid(() => createBurntGround(scene, () => 0).burn('flask', { x: 0, y: 0, z: 0 }, 1, 1, 1, 0)),
  };
  for (const [what, own] of Object.entries(lies)) {
    expect(own.length, what).toBeGreaterThan(0);
    for (const [material, order] of own) {
      expect(material.transparent, `${what}: three would draw it after the marks`).toBe(false);
      expect(order, `${what}: after the floor`).toBeGreaterThan(0);
      expect(order, `${what}: before the marks`).toBeLessThan(LAYERS.mark);
    }
  }
  for (const [material] of [...marks, ...lies['a pool'].slice(0, 1), ...lies["a body's shadow"], ...lies['scorched ground']]) expect(material.depthWrite, 'none cuts a hole in another').toBe(false);
});
