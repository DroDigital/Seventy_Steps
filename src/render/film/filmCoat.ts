/**
 * The investigator's coat in a film (2026-12-26), and the tall man's, which is the same: the world's own cloth (playerCloth.ts), solved about his legs once he is posed. So its skirts
 * lie in his lap and fall over his knees when he sits, which no turn of a stiff panel does without a knee coming through it, and swing as he walks. Render only.
 */

import * as THREE from 'three';
import { createPlayerCloth } from '../playerCloth';
import type { Actor } from './filmCast';

const LATE = 0.125; // seconds: after a longer gap, or a step back, the cloth begins anew (as playerCloth.ts has it)...
const SETTLE = { steps: 8, each: 0.1 }; // ...and has come to rest by the time it is seen: a cut does not open on a falling coat

const [whole, unsized] = [new THREE.Matrix4(), new THREE.Matrix4()];
const p = new THREE.Vector3();

/** Solves what hangs on him, after he is posed and placed. `indoors`: no wind. */
export type Coat = (time: number, indoors: boolean) => void;

export function coatOf(a: Omit<Actor, 'coat'>): Coat | undefined {
  const [solve, coat] = [createPlayerCloth(a.f, true), a.f.skin?.coat];
  if (!solve || !coat) return;
  let was = -Infinity;
  return (time, indoors) => {
    if (time === was) return;
    const { place, seat, bed, couch } = a;
    const size = place.scale.x;
    place.updateMatrixWorld(true);
    whole.copy(place.matrixWorld);
    if (size !== 1) { // (the cloth was cut for a man of his own size: it is solved at that, and grows with him)
      place.scale.setScalar(1);
      place.updateMatrixWorld(true);
    }
    const floor = seat === undefined ? undefined : place.matrixWorld.elements[13] + seat;
    const ground = bed === undefined ? 0 : place.matrixWorld.elements[13] + bed - a.f.root.matrixWorld.elements[13]; // what he lies on, from where his feet are said to be
    const anew = !(time > was && time - was <= LATE);
    if (anew) for (let i = SETTLE.steps; i > 0; i--) solve(time - i * SETTLE.each, false, indoors, floor, ground, false, couch);
    solve(time, false, indoors, floor, ground, false, couch);
    was = time;
    if (size === 1) return;
    unsized.copy(place.matrixWorld).invert();
    place.scale.setScalar(size);
    place.updateMatrixWorld(true);
    whole.multiply(unsized);
    for (let i = 0; i < coat.now.length; i += 3) p.fromArray(coat.now, i).applyMatrix4(whole).toArray(coat.now, i);
  };
}
