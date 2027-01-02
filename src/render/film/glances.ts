/**
 * Where the investigator's eyes go (2027-01-02): to what they are on before his head is there, as far as an eye goes between its lids, both of them turned in to what is near, and with the little starts of
 * eyes that rest on something. Where a film tells of nothing they are on, they go with his head. What they are made of: eyes.ts. Render only.
 */

import * as THREE from 'three';
import type { Lens } from '../../data/film';
import type { Actor } from './filmCast';
import { EYE, EYES_AT } from './eyeForm';
import type { Eyes } from './eyes';

const TURNS = { aside: 0.42, up: 0.26, down: 0.3 } as const; // radians an eye goes before the head must follow
const AHEAD = { near: 0.35, down: -0.04 } as const; // metres what he looks at is off at the least, or he would squint; and how far down, radians, eyes at rest look
const LINES = 720; // of a film's picture, before it is rebuilt finer
const MIDDLE = (EYES_AT[0][0] + EYES_AT[1][0]) / 2000;
const APART = (EYES_AT[1][0] - EYES_AT[0][0]) / 2000; // metres from there to either
const { clamp } = THREE.MathUtils;

/** Where an eye that rests is off what it is on, radians, from one beat to the next. */
function starts(time: number, seed: number): [aside: number, up: number] {
  const at = time * 1.35 + 0.3 * Math.sin(time * 0.7);
  const beat = Math.floor(at);
  const of = (n: number, k: number): number => {
    const x = Math.sin(n * 91.7 + k * 47.3 + seed * 13.1) * 43758.5453;
    return (x - Math.floor(x) - 0.5) * 0.05;
  };
  const gone = Math.min(1, (at - beat) * 16); // (they jump, and stay)
  return [of(beat - 1, 1) + (of(beat, 1) - of(beat - 1, 1)) * gone, 0.5 * (of(beat - 1, 2) + (of(beat, 2) - of(beat - 1, 2)) * gone)];
}

/** What turns his eyes to `a.looks`, and shuts them as far as they are shut, called each frame once he is posed. */
export function glances(a: Actor, eyes: Eyes): (time: number, lens?: Lens) => void {
  const skin = a.f.skin!;
  const head = skin.names.indexOf('head');
  const [m, p, middle] = [new THREE.Matrix4(), new THREE.Vector3(), new THREE.Vector3(MIDDLE, EYES_AT[0][1] / 1000, (EYE.flat + EYE.out - EYE.ball) / 1000)];
  return (time, lens) => {
    m.multiplyMatrices(skin.bones[head].matrixWorld, skin.inverseBind[head]);
    const fine = lens ? (p.copy(middle).applyMatrix4(m).distanceTo(new THREE.Vector3(...lens.eye)) * 2000 * Math.tan((lens.fov * Math.PI) / 360)) / LINES : 0;
    const [aside, up] = starts(time, 4);
    let [x, y, far] = [aside, AHEAD.down + up, 3];
    if (a.looks) {
      p.set(...a.looks).applyMatrix4(m.invert()).sub(middle);
      far = Math.max(AHEAD.near, p.length());
      x += Math.atan2(p.x, Math.max(0.02, p.z));
      y = up + Math.atan2(p.y, Math.hypot(p.x, p.z));
    }
    x = clamp(x, -TURNS.aside, TURNS.aside);
    y = Math.sin(clamp(y, -TURNS.down, TURNS.up));
    const inward = Math.atan2(APART, far);
    const shut = skin.blink ?? 0;
    eyes.stand({ aside: -Math.sin(x + inward), up: y, shut }, { aside: Math.sin(x - inward), up: y, shut }, fine);
  };
}
