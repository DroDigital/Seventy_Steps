/** Lumps of flesh and splinters of bone (render/physics/gobbets.ts), and the Gore setting that takes them away. */

import { ColliderDesc } from '@dimforge/rapier3d';
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { GORE_SETTING } from '../src/render/blood';
import type { BloodPools } from '../src/render/bloodPools';
import { createFallen, looseBody } from '../src/render/physics/fallen';
import { createGobbets } from '../src/render/physics/gobbets';
import type { PhysicsHost } from '../src/render/physics/host';
import { field } from './dollBench';

function torn() {
  const g = field();
  const fallen = createFallen(g);
  const host = { fallen, kit: { ColliderDesc, looseBody }, onClear: () => undefined } as unknown as PhysicsHost;
  const scene = new THREE.Scene();
  let smears = 0;
  const gobbets = createGobbets(scene, g, host, { lay: () => void smears++ } as unknown as BloodPools);
  let time = 0;
  const run = (seconds: number): void => {
    for (const end = time + seconds; time < end; time += 1 / 60) {
      fallen.update(time);
      gobbets.update(time);
    }
  };
  return {
    fallen, gobbets, run,
    tear: () => gobbets.tear({ x: 0, y: 1.5, z: 0 }, { x: 1, z: 0 }, 'flesh', [0.4, 0.02, 0.02], 8, time),
    smears: () => smears,
    drawn: () => scene.children.reduce((n, m) => n + (m as THREE.InstancedMesh).count, 0),
  };
}

describe('lumps and splinters', () => {
  afterEach(() => void (GORE_SETTING.on = true));

  it('with the Gore setting turned off go at once, on the ground and in the air, with their bodies, and leave no smear', () => { // (2026-12-30: they lay on, and those in the air bled where they fell)
    const s = torn();
    s.tear();
    s.run(3);
    const laid = s.smears();
    expect(laid).toBeGreaterThan(0); // (these have landed)
    s.tear();
    s.run(0.05); // (and these are in the air)
    expect(s.gobbets.count).toBe(16);
    expect(s.drawn()).toBe(16);
    expect(s.smears()).toBe(laid);
    const bodies = [...s.fallen.things].flatMap((t) => t.bodies);
    expect(bodies).toHaveLength(16);

    GORE_SETTING.on = false;
    s.run(1 / 60);
    expect(s.gobbets.count).toBe(0);
    expect(s.drawn()).toBe(0);
    expect([...s.fallen.things]).toHaveLength(0);
    expect(bodies.some((b) => b.isValid())).toBe(false);
    s.run(3);
    expect(s.smears()).toBe(laid);

    GORE_SETTING.on = true; // (turned on again: what went does not come back, and what is torn out from now on does lie)
    s.run(0.1);
    expect(s.gobbets.count).toBe(0);
    s.tear();
    s.run(3);
    expect(s.gobbets.count).toBe(8);
    expect(s.smears()).toBeGreaterThan(laid);
  });
});
