/** A small storm lantern, for whoever has one with them (render/personActs/): it hangs by its bail. Metres. Render only. */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cylinder, shade } from '../figures';
import { box, tint } from '../meshKit';
import { BASE } from '../palette';

/** The lantern by its bail: 0 is where a hand has it, the foot is `LANTERN.hangs` below. */
export const LANTERN = { hangs: 0.3 } as const;
export function lanternForm(): { iron: THREE.BufferGeometry; glass: THREE.BufferGeometry } {
  const iron = shade(BASE.charcoal, 1.9);
  const y = -LANTERN.hangs;
  const bail = tint(new THREE.TorusGeometry(0.062, 0.005, 4, 10, Math.PI).translate(0, -0.066, 0), iron).toNonIndexed();
  const post = (a: number): THREE.BufferGeometry => box(0.009, 0.13, 0.009, 0.05 * Math.cos(a), y + 0.1, 0.05 * Math.sin(a), iron).toNonIndexed();
  return {
    iron: mergeGeometries([bail, cylinder(0.058, 0.066, 0.035, y + 0.0175, iron).toNonIndexed(), cylinder(0.03, 0.062, 0.035, y + 0.18, iron).toNonIndexed(), cylinder(0.022, 0.026, 0.03, y + 0.212, iron).toNonIndexed(), ...[0.4, 1.97, 3.54, 5.11].map(post)]),
    glass: tint(new THREE.CylinderGeometry(0.036, 0.042, 0.115, 8).translate(0, y + 0.098, 0), [1, 0.76, 0.4]),
  };
}
