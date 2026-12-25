/**
 * The light a body beyond any lantern takes over what the night gives the stones (render/nightRead.ts): all of it in the deep of the open
 * night, less at its edges, none by a full light or under a roof; and never a flash of lightning over again.
 */

import * as THREE from 'three';
import { beforeEach, describe, expect, it } from 'vitest';
import { NIGHT_READ } from '../src/data/creatureFx';
import { NIGHT_DARK } from '../src/data/lifeTuning';
import { layNightRead, nightGain } from '../src/render/nightRead';
import { createPostPass } from '../src/render/postPass';
import { createRealmLook, night } from '../src/render/realmLook';
import { worldUniforms } from '../src/render/worldMaterial';

const look = createRealmLook(createPostPass(new THREE.Texture()));
let clock = 0;

/** The night laid at once `dark` deep, under a roof or not, and the world's light set from it. */
function lay(dark: number, roofed = false): void {
  look.update((clock += 1), 'rlyeh', roofed, new THREE.Vector3(), true, dark);
  worldUniforms.uAmbient.value.copy(night.ambient);
  worldUniforms.uLightColor.value.copy(night.moon);
}

function taken(id: string): { sky: THREE.Vector3; moon: THREE.Vector3 } {
  const [sky, moon] = [new THREE.Vector3(), new THREE.Vector3()];
  layNightRead(id, sky, moon);
  return { sky, moon };
}

describe('the light a body beyond the lantern takes of the night', () => {
  beforeEach(() => lay(1));

  it('is what the table says in the deep of the night', () => {
    const { sky, moon } = taken('cthulhu');
    const [s, m] = NIGHT_READ.cthulhu;
    expect(sky.x + night.ambient.x).toBeCloseTo(s * night.ambient.x, 6);
    expect(moon.y + night.moon.y).toBeCloseTo(m * night.moon.y, 6);
  });

  it('is none by a full light, as in an arena, and none under a roof', () => {
    for (const [dark, roofed] of [[0, false], [1, true], [0.5, true]] as const) {
      lay(dark, roofed);
      for (const id of Object.keys(NIGHT_READ)) {
        expect(taken(id).sky.length(), `${id} ${dark}`).toBeCloseTo(0, 9);
        expect(taken(id).moon.length(), `${id} ${dark}`).toBeCloseTo(0, 9);
      }
    }
  });

  it('leaves no body brighter at any hour of the night than a full light or the deep of the night does', () => {
    for (const read of Object.values(NIGHT_READ)) {
      for (const [k, floor] of [NIGHT_DARK.ambient, NIGHT_DARK.moon].entries()) {
        for (let dark = 0; dark <= 1; dark += 0.05) {
          const lit = nightGain(read[k], floor, dark) * (1 - dark * (1 - floor)); // the share of the realm's own light that is on it
          expect(lit).toBeLessThanOrEqual(Math.max(1, read[k] * floor) + 1e-9);
        }
      }
    }
  });

  it('takes a flash of lightning no more than the stones do, and loses what a cloud takes', () => {
    const calm = taken('cthulhu').sky.x;
    worldUniforms.uAmbient.value.addScalar(0.5);
    expect(taken('cthulhu').sky.x).toBeCloseTo(calm, 9);
    worldUniforms.uAmbient.value.copy(night.ambient).multiplyScalar(0.5);
    expect(taken('cthulhu').sky.x).toBeCloseTo(calm / 2, 9);
  });

  it('is nothing for any other creature', () => {
    expect(taken('deep_one').sky.length() + taken('deep_one').moon.length()).toBe(0);
  });
});
