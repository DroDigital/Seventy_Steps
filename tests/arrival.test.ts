/** A journey's end (render/arrival.ts): what hangs over a land is there at once, also where the leap is seen some frames before the realm is told. */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FOGS } from '../src/data/fogs';
import { lookOf } from '../src/data/looks';
import { createArrival } from '../src/render/arrival';
import { createPostPass, type PostPass } from '../src/render/postPass';
import { createRealmLook } from '../src/render/realmLook';
import { createVolumetricFog } from '../src/render/volumetricFog';

const FRAME = 1 / 144; // a display quicker than the game's sixty steps: it draws between two of them

describe("a journey's end", () => {
  it('is the frame of the leap, and the frame the realm is told if that comes after it; and no border walked over', () => {
    const arrived = createArrival();
    arrived(0, 'hub', true); // (the first frame of all, from nowhere)
    expect(arrived(FRAME, 'vermont', false)).toBe(false);
    arrived(0.5, 'hub', false);
    expect(arrived(1, 'hub', true)).toBe(true);
    expect(arrived(1 + FRAME, 'hub', false)).toBe(false);
    expect(arrived(1 + 2 * FRAME, 'rlyeh', false)).toBe(true);
    expect(arrived(1 + 3 * FRAME, 'rlyeh', false)).toBe(false);
    expect(arrived(5, 'hub', false)).toBe(false);
  });

  it("brings the land's own colours and its own mist at once, however late the realm is told", () => {
    for (const late of [0, 1, 2]) {
      const look = createRealmLook(createPostPass(new THREE.Texture()));
      const post = createPostPass(new THREE.Texture());
      const fog = createVolumetricFog(post as PostPass);
      const camera = new THREE.PerspectiveCamera();
      const frame = (t: number, region: string, at: THREE.Vector3): void => {
        look.update(t, region, false, at);
        fog.update(camera, t, { region, enclosed: false, ground: 0, stress: 0, setting: 1, at } as never);
      };
      const [here, there] = [new THREE.Vector3(200, 2, 200), new THREE.Vector3(1300, 2, 2300)];
      for (let t = 0; t < 2; t += 0.1) frame(t, 'hub', here);
      let t = 2;
      for (let k = 0; k < late; k++) frame((t += FRAME), 'hub', there);
      frame((t += FRAME), 'rlyeh', there);
      expect(look.now.haze, `${late} frames late`).toEqual(lookOf('rlyeh').haze);
      const [mine, want] = [(post.uniforms.uFogColor!.value as THREE.Vector3).toArray(), FOGS.rlyeh!.color];
      const gain = Math.max(...mine) / Math.max(...want); // (how bright it is the night says)
      mine.forEach((c, k) => expect(c, `${late} frames late`).toBeCloseTo(want[k]! * gain, 5));
    }
  });
});
