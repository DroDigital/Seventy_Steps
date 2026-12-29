import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { FIRE_BOOK } from '../src/data/fireIndex';
import { bodyFlames, burnBody } from '../src/render/bodyFire';
import { fireJet } from '../src/render/fireJet';
import { createLooseFires, kindle, putOutLooseFires, standFire, throwFire } from '../src/render/looseFires';
import { worldUniforms } from '../src/render/worldMaterial';
import { createWorldLights } from '../src/render/worldLights';

const SEEN = FIRE_BOOK.fires.burst.frames / FIRE_BOOK.fps; // seconds a fire thrown up lasts
const EYE = new THREE.Vector3(0, 1.6, 0);

/** A batch of them, and what it lays: each flame's foot, height and age. */
function batch(): { at(time: number): { x: number; y: number; z: number; h: number; age: number }[] } {
  const scene = new THREE.Scene();
  const fires = createLooseFires(scene);
  const geo = (scene.children[0] as THREE.Mesh).geometry as THREE.InstancedBufferGeometry;
  return {
    at(time) {
      fires.update(EYE, time);
      const [f, a] = [geo.getAttribute('aFlame'), geo.getAttribute('aForm')];
      return Array.from({ length: geo.instanceCount }, (_, i) => ({ x: f.getX(i), y: f.getY(i), z: f.getZ(i), h: f.getW(i), age: a.getY(i) }));
    },
  };
}

describe('the fires that belong to no place (2026-12-22)', () => {
  afterEach(putOutLooseFires);

  it('one thrown up is seen once, by its own clock, and is gone', () => {
    const b = batch();
    expect(b.at(10)).toEqual([]);
    throwFire(4, 1, 0, 2);
    const first = b.at(10.1);
    expect(first).toHaveLength(1);
    expect(first[0]).toMatchObject({ x: 4, y: 1, z: 0, h: 2 });
    expect(first[0].age).toBeCloseTo(0, 5); // (whoever threw it does not know the clock: it begins as it is first drawn)
    expect(b.at(10.1 + SEEN / 2)[0].age).toBeCloseTo(SEEN / 2, 4);
    expect(b.at(10.1 + SEEN + 0.01)).toEqual([]);
  });

  it('it goes the way it was thrown, slowing, waits for its turn, and burns at its own pace', () => {
    const b = batch();
    throwFire(0, 0, 0, 1, { vx: 6, drag: 4 });
    throwFire(0, 0, 0, 1.5, { delay: 0.2, pace: 2 });
    expect(b.at(5).map((f) => f.h)).toEqual([1]);
    const [near, late] = [b.at(5.1), b.at(5.4)];
    expect(near[0].x).toBeGreaterThan(0.4);
    expect(near[0].x).toBeLessThan(0.6);
    const [moving, waited] = [late.find((f) => f.h === 1)!, late.find((f) => f.h === 1.5)!];
    expect(moving.x).toBeLessThan(6 / 4); // (it never goes farther than its speed over its drag)
    expect(moving.x).toBeGreaterThan(near[0].x);
    expect(waited.age).toBeCloseTo(0.4, 4); // two tenths of a second old, at twice the pace
  });

  it('one that stands is said for each picture, and is not in the next unless it is said again', () => {
    const b = batch();
    standFire(1, 0, 1, 0.4, { form: 'wick' });
    expect(b.at(1)).toHaveLength(1);
    expect(b.at(1.1)).toHaveLength(0);
  });

  it('one that shrinks, grows or wavers keeps the pace it burns at, or its pages would leap about', () => { // (2026-12-25: flames.ts `paceOf`)
    const scene = new THREE.Scene();
    const fires = createLooseFires(scene);
    const axis = ((scene.children[0] as THREE.Mesh).geometry as THREE.InstancedBufferGeometry).getAttribute('aAxis');
    const paces = (say: (k: number) => void): number => {
      const seen = new Set<number>();
      for (let k = 0; k <= 1; k += 0.05) {
        putOutLooseFires();
        say(k);
        fires.update(EYE, 900 + k);
        seen.add(axis.getW(0));
      }
      return seen.size;
    };
    expect(paces((k) => standFire(0, 0, 0, 0.1 + k, { full: 0.8 }))).toBe(1);
    expect(paces((k) => standFire(0, 0, 0, 0.1 + k))).toBe(1); // (also where whoever stands it forgot to say how tall it is whole)
    expect(paces((k) => fireJet({ x: 0, y: 1, z: 0 }, { x: 2 + 6 * k, y: 1, z: 0 }, { width: 0.6 + k }))).toBe(1); // (a beam opens and lengthens)
    expect(paces((k) => burnBody('him', bodyFlames(0.3), { x: 0, y: 0, z: 0 }, 1.8, 0.8, { x: 1, z: 0 }, 0.2 + 0.4 * k, 1 - 0.5 * k))).toBe(1);
  });

  it('one that is kindled lights the world about it by as much as it burns, mends no mind, and is put out', () => {
    const lights = createWorldLights();
    const lamp = (): number => { lights.update(EYE, 3, null); const [l, c] = [worldUniforms.uLamps.value[0], worldUniforms.uLampColors.value[0]]; return l.w > 0 ? c.x : 0; };
    expect(lamp()).toBe(0);
    const spot = { x: 2, y: 1, z: 0, kind: 'fire', flame: 0, power: 1 } as const;
    const id = {};
    kindle(id, spot);
    const full = lamp();
    expect(full).toBeGreaterThan(0);
    expect(lights.lightAt(2, 0, 0, 3)).toBe(0); // (what burns in a fight is no lamp to rest by: the simulation is as it was)
    kindle(id, { ...spot, kind: 'lamp', mendsSanity: true });
    expect(lights.lightAt(2, 0, 0, 3)).toBeGreaterThan(0); // (2026-12-29: but the lantern of somebody who waits is one: it stood in the land before it went with his hand)
    kindle(id, { ...spot, power: 0.25 });
    expect(lamp()).toBeCloseTo(full * 0.25, 5);
    kindle(id, null);
    expect(lamp()).toBe(0);
  });
});
