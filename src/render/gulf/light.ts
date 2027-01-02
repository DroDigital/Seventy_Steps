/**
 * The one light of the gulf (2027-01-02, asked: "make sure all new generated assets integrate very well and never look out of place because of different lighting"): what comes from a side there, the moon's at the head of
 * the stair, the dust's overhead as the walls go, the wheel's from ahead and at last the rift's, is set as the world's own moonlight is, so the steps, the sculptures on them, the foes and whoever goes down have the same
 * light from the same side. Under the roofs of the temple and the cavern the room's own light stays. Render only.
 */

import * as THREE from 'three';
import { along, GULF, riftOpen, shownAt } from '../../data/gulf';
import { dungeonRoomAt } from '../../world/terrain';
import { worldUniforms } from '../worldMaterial';

type V3 = readonly [number, number, number];

/** Where the light comes from at a share of the descent, and its colour: each of the four by how much of it there is, toward each from where one stands. */
export function gulfLight(share: number, toMoon: V3, toWheel: V3, toRift: V3): { dir: V3; colour: V3 } {
  const { light, moon, cosmos, wheel } = GULF;
  const most = Math.max(...cosmos.seen.map(([, k]) => k));
  const open = along(cosmos.seen, share) / most, ahead = shownAt(wheel.shown, share), rift = riftOpen(share);
  const of: readonly (readonly [number, V3, V3])[] = [
    [(moon.light[0] + (moon.light[1] - moon.light[0]) * share) * (1 - 0.7 * ahead), toMoon, light.moon],
    [open, light.from, light.dust],
    [ahead * open * (1 - rift), toWheel, light.wheel],
    [rift, toRift, light.rift],
  ];
  const dir = [0, 0, 0], colour = [0, 0, 0];
  for (const [k, to, c] of of) {
    const n = Math.hypot(...to) || 1, bright = k * (0.21 * c[0] + 0.72 * c[1] + 0.07 * c[2]);
    for (const i of [0, 1, 2] as const) {
      dir[i]! += (bright * (to[i] / n + (i === 1 ? light.lifted : 0)));
      colour[i]! += k * c[i];
    }
  }
  const n = Math.hypot(...dir) || 1;
  return { dir: [dir[0]! / n, dir[1]! / n, dir[2]! / n], colour: [colour[0]!, colour[1]!, colour[2]!] };
}

/** Sets it, after the night's own light has been (render/nightFx.ts): `dt` seconds since the last picture, for it comes up as one steps out of a room. */
export function createGulfLight(): { set(share: number, me: { x: number; z: number }, toMoon: THREE.Vector3, toWheel: THREE.Vector3, toRift: THREE.Vector3, dt: number): void; gone(): void } {
  let out = -1; // how far one is out of the rock (0..1)
  const [to, colour] = [new THREE.Vector3(), new THREE.Vector3()];
  return {
    gone: () => void (out = -1),
    set(share, me, toMoon, toWheel, toRift, dt) {
      const want = dungeonRoomAt(me.x, me.z)?.room.def.gulf ? 1 : 0;
      out = out < 0 ? want : out + (want - out) * Math.min(1, dt * GULF.light.eases);
      if (out < 0.002) return;
      const light = gulfLight(share, toMoon.toArray(), toWheel.toArray(), toRift.toArray());
      const u = worldUniforms;
      u.uLightDir.value.lerp(to.set(...light.dir), out).normalize();
      u.uLightColor.value.lerp(colour.set(...light.colour), out);
      u.uFill.value.x = THREE.MathUtils.lerp(u.uFill.value.x, GULF.light.fill, out);
      u.uMoonRound.value = THREE.MathUtils.lerp(u.uMoonRound.value, 1, out);
      u.uSheen.value.z = u.uMoonRound.value;
    },
  };
}
