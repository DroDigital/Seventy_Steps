/**
 * His weapon while he has let go of it (2026-12-24). The revolver is loaded with both hands: what he had in his right is stood up in the crook of his left arm, or, a razor, put in his pocket, from the one
 * frame to the other that his clip says (`Stowed`, tools/player/clips/reload.py), and it hangs on his ribs for as long, not on his hand. Whichever it goes to, it begins where it was the picture before: his
 * hand is on it as he lets it go and as he takes it up, and where a reload is broken off, by a blow or a roll, it comes to his fist over a few frames. Nothing of the game reads it.
 */

import * as THREE from 'three';
import type { Figure } from './figures';

const { smoothstep } = THREE.MathUtils;

/** Seconds in which it comes from where it was to where it is to be. */
export const STOW = { ease: 0.1 } as const;

interface Hung {
  on: THREE.Object3D; // what it hangs on...
  lies?: readonly number[]; // ...and where on it, if that is not his hand
  since: number; // when it came there...
  off: THREE.Vector3; // ...and how far it then was from its place, and how it was turned from it
  turn: THREE.Quaternion;
}

const hung = new WeakMap<Figure, Hung>();
const [at, turn, home, own] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Quaternion()];
const [seen, back, size, still] = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Vector3(), new THREE.Quaternion()];

/** Its place on what it hangs on, into `home` and `own`; and into `at` and `turn` with what is left at `time` of the way there. */
function place(h: Hung, time: number): void {
  if (h.lies) (home.fromArray(h.lies), own.fromArray(h.lies, 3).normalize());
  else (home.set(0, 0, 0), own.identity());
  const k = 1 - smoothstep(time - h.since, 0, STOW.ease);
  at.copy(home).addScaledVector(h.off, k);
  turn.copy(own).multiply(still.identity().slerp(h.turn, k));
}

/** Hangs the weapon he has (`shown`, a key of `f.arms`) where it is to be, by how he is posed now; the others wait in his hand. */
export function hangWeapon(f: Figure, shown: string, time: number): void {
  if (!f.arms || !f.hold || !f.chest) return;
  const lies = f.held?.stow?.lies;
  const on = lies ? f.chest : f.hold;
  let h = hung.get(f);
  if (!h) hung.set(f, (h = { on, lies, since: -Infinity, off: new THREE.Vector3(), turn: new THREE.Quaternion() }));
  if (h.on !== on) {
    for (const o of [h.on, on]) o.updateWorldMatrix(true, false);
    place(h, time);
    seen.compose(at, turn, size.setScalar(1)).premultiply(h.on.matrixWorld).premultiply(back.copy(on.matrixWorld).invert());
    [h.on, h.lies, h.since] = [on, lies, time];
    place(h, Infinity);
    seen.decompose(at, turn, size);
    h.off.copy(at).sub(home);
    h.turn.copy(own).invert().multiply(turn);
  }
  place(h, time);
  for (const [name, mesh] of Object.entries(f.arms)) {
    const parent = name === shown ? on : f.hold;
    if (mesh.parent !== parent) parent.add(mesh);
    if (name === shown) (mesh.position.copy(at), mesh.quaternion.copy(turn));
    else (mesh.position.set(0, 0, 0), mesh.quaternion.identity());
  }
}
