/**
 * Where the investigator's eyes go when a film tells of them by themselves (2027-01-02): to what they are on before his head is there, as far as an eye goes between its lids, and with the little starts
 * of one that rests on something. They are drawn in shaders/wetEyes.ts. Render only.
 */

import * as THREE from 'three';
import type { Actor } from './filmCast';

const BALL = 0.0115; // metres from the middle of an eye to its iris
const TURNS = { aside: 0.42, up: 0.26, down: 0.3 } as const; // radians an eye goes before the head must follow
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

/** What turns somebody's eyes to `a.looks`, called each frame once all of them are posed; nothing for whoever has eyes that do not turn. */
export function glances(a: Actor): ((time: number) => void) | undefined {
  const skin = a.f.skin;
  const gaze = skin?.gaze;
  const at = (skin?.mesh.material as THREE.ShaderMaterial | undefined)?.uniforms.uEyes?.value as THREE.Vector4 | undefined;
  if (!skin || !gaze || !at) return undefined;
  const head = skin.names.indexOf('head');
  const [m, p, middle] = [new THREE.Matrix4(), new THREE.Vector3(), new THREE.Vector3((at.x + at.z) / 2, (at.y + at.w) / 2, 0.09)];
  return (time) => {
    if (!a.looks) return;
    p.set(...a.looks).applyMatrix4(m.multiplyMatrices(skin.bones[head].matrixWorld, skin.inverseBind[head]).invert()).sub(middle);
    const [aside, up] = starts(time, at.x * 100);
    const x = aside + Math.atan2(p.x, Math.max(0.02, p.z));
    const y = up + Math.atan2(p.y, Math.hypot(p.x, p.z));
    gaze.set(Math.sin(clamp(x, -TURNS.aside, TURNS.aside)) * BALL, Math.sin(clamp(y, -TURNS.down, TURNS.up)) * BALL);
  };
}
