/**
 * What burns in the lamps of the thing the investigator rides (2026-12-23): the flame on each wick, wherever the rig and the swing of its hook have it, and a little light on
 * the ground beside the wheels. It is the picture's alone (looseFires.ts `kindle`): a ride mends no mind. Render only: render/mountViews.ts burns them in the world, the
 * coach-house exhibit (ui/mountGallery.ts) draws the flames by themselves.
 */

import * as THREE from 'three';
import { LIGHTS } from '../data/tuning';
import type { FlameHue } from './flameRamp';
import type { Flames } from './flames';
import { kindle, standFire } from './looseFires';
import { goneThrough } from './stepThrough';

export interface RigFlame {
  at: THREE.Object3D; // the wick
  tall: number; // metres
  power: number; // of a lamp's light
  hue: FlameHue;
  own: number; // its own beat, 0 to 1
}

/** The flame on `at`: `size` and `power` as a lamp's form has them (render/lampForms.ts). */
export const rigFlame = (at: THREE.Object3D, size: number, power: number, hue: FlameHue, seed: number): RigFlame =>
  ({ at, tall: LIGHTS.flames.lamp.height * 1.2 * size, power, hue, own: (((seed * 0.37 + 0.41) % 1) + 1) % 1 });

const p = new THREE.Vector3();
const HALO = { reach: 0.5, gain: 0.55 } as const;

/** Burns them for this picture, `shown` (0 to 1) of the rig being there; 0 puts them out. */
export function burnRigLamps(flames: readonly RigFlame[], shown: number): void {
  for (const f of flames) {
    f.at.getWorldPosition(p);
    if (shown <= 0 || goneThrough(p)) { // (or it is in a gate, and lights another land)
      kindle(f, null);
      continue;
    }
    standFire(p.x, p.y, p.z, f.tall * (0.4 + 0.6 * shown), { form: 'wick', full: f.tall, own: f.own, hue: f.hue, gain: shown });
    kindle(f, { x: p.x, y: p.y + 0.5 * f.tall, z: p.z, kind: 'lamp', flame: 0, halo: HALO.reach, haloGain: HALO.gain, power: f.power * shown, hue: f.hue, slight: true });
  }
}

/** The flames alone, in a batch of the caller's own. */
export function drawRigLamps(batch: Flames, flames: readonly RigFlame[]): void {
  for (const f of flames) {
    f.at.getWorldPosition(p);
    batch.put(p.x, p.y, p.z, f.tall, f.own, 1, f.hue, 1, 'wick', undefined, undefined, undefined, undefined, f.tall);
  }
}
