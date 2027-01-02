/**
 * Where a planted realm's growth lies low (render/planting/clearings.ts): about a fight within a second and a half, risen again after it and never in a jump; about a foe that is after nobody, and about
 * what the fallen have left; nowhere else.
 */

import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { PLANTED } from '../src/data/plantings';
import { capAt, createClearings } from '../src/render/planting/clearings';
import { plantUniforms } from '../src/render/planting/material';
import type { Game } from '../src/systems/components';
import { spawnCreature } from '../src/systems/creatures';
import { createGame } from '../src/systems/game';

const KNEE = 0.5;
interface Scene { g: Game; me: { x: number; z: number }; foe: number; pass: (seconds: number, see?: (cap: number) => void) => void; camera: THREE.PerspectiveCamera }

const setup = (): Scene => {
  const g = createGame({ bare: true });
  const c = g.ecs.c;
  for (const id of [...c.brain.keys()]) if (id !== g.player.id) g.ecs.despawn(id);
  const at = c.transform.get(g.player.id)!;
  const me = { x: at.pos.x, z: at.pos.z };
  const foe = spawnCreature(g, 'ghoul', { x: me.x + 6, z: me.z, yaw: 0 })!;
  Object.assign(c.transform.get(foe)!.prev, c.transform.get(foe)!.pos);
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(me.x, 3, me.z - 5);
  camera.updateMatrixWorld(true);
  const clearings = createClearings(g);
  let time = 0;
  const pass = (seconds: number, see?: (cap: number) => void): void => {
    for (let k = 0; k < Math.round(seconds * 60); k++) {
      time += 1 / 60;
      clearings.update(camera, time, 1);
      see?.(capAt(me.x, me.z));
    }
  };
  return { g, me, foe, pass, camera };
};

describe('the growth about a fight', () => {
  it('lies at the ankle in a second and a half, and is up again some seconds after the last of them, without a jump', () => {
    const { g, me, foe, pass } = setup();
    const brain = g.ecs.c.brain.get(foe)!;
    brain.state = 'idle';
    pass(0.5);
    expect(capAt(me.x, me.z)).toBeGreaterThan(2);
    brain.state = 'engage';
    pass(1.5);
    expect(capAt(me.x, me.z)).toBeLessThan(0.25);
    expect(capAt(me.x + 6, me.z)).toBeLessThan(0.25);
    expect(capAt(me.x + 60, me.z)).toBeGreaterThan(5);
    g.ecs.despawn(foe);
    let was = capAt(me.x, me.z);
    let most = 0;
    pass(PLANTED.fight.rise + 1, (cap) => {
      if (cap < 4) most = Math.max(most, cap - was);
      expect(cap).toBeGreaterThanOrEqual(was - 1e-6);
      was = cap;
    });
    expect(was).toBeGreaterThan(2);
    expect(most).toBeLessThan(0.08); // (metres in a sixtieth of a second)
  });

  it('keeps low about a foe that has seen nobody, and about what was left lying, and nowhere else', () => {
    const { g, me, foe, pass } = setup();
    g.ecs.c.brain.get(foe)!.state = 'idle';
    pass(0.1);
    expect(capAt(me.x + 6, me.z)).toBeLessThan(KNEE);
    expect(capAt(me.x - 6, me.z)).toBeGreaterThan(1.5);
    const left = g.ecs.spawn();
    g.ecs.c.transform.set(left, { ...g.ecs.c.transform.get(foe)!, pos: { x: me.x - 6, y: 0, z: me.z } });
    g.ecs.c.drop.set(left, { amount: 5 });
    pass(0.1);
    expect(capAt(me.x - 6, me.z)).toBeLessThan(KNEE);
  });

  it('leaves the way between the lens and the investigator, and no lens that is far from him', () => {
    const { me, pass, camera } = setup();
    const lens = plantUniforms.uPlantLens.value[0]!;
    const said = (): number[] => [lens.x, lens.y, lens.z, lens.w];
    pass(0.05);
    [me.x, me.z, me.x, me.z - 5].forEach((n, k) => expect(said()[k]).toBeCloseTo(n, 2));
    camera.position.set(me.x + 200, 30, me.z);
    camera.updateMatrixWorld(true);
    pass(0.05);
    [me.x, me.z, me.x, me.z].forEach((n, k) => expect(said()[k]).toBeCloseTo(n, 2));
  });
});
