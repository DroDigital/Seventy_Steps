/**
 * How far a head goes on its neck (2026-12-26, asked for: "make sure heads never bend unnaturally"). Everyone's head in a film turns about the neck first and nods about its own
 * ears then, as a neck does (the other way about, a glance down to a side laid it on the shoulder); a look to a side is shared with the ribs and the back; and whatever a scene
 * adds up to, no head passes what it has without strain. Render only.
 */

import * as THREE from 'three';
import type { Actor } from './filmCast';

/** The most a head turns, nods and leans on its neck, radians. Together they have one measure: turned all the way, it can nod no more. */
export const NECK = { turn: 0.84, nod: 0.56, tilt: 0.24 } as const;
const SOFT = 0.7; // the share of it that is free: past that it goes ever harder

/** A head's turn, nod and tilt are read and written in this order from the moment there is a figure (filmCast.ts). */
export function neck(head: THREE.Object3D): void {
  head.rotation.order = 'YXZ';
  head.userData.neck = true; // (by which a check finds it: tools/film_reach.mjs)
}

/** The share of a neck's reach a head has gone: 1 at its end. */
export const strain = (head: THREE.Object3D): number => Math.hypot(head.rotation.y / NECK.turn, head.rotation.x / NECK.nod, head.rotation.z / NECK.tilt);

/** Brings a head back to where a neck can hold it: called last, when all that moves it has. */
export function necks(a: Actor): void {
  const { rotation: r } = a.f.head;
  const s = strain(a.f.head);
  if (s <= SOFT) return;
  const k = (SOFT + (1 - SOFT) * (1 - Math.exp(-(s - SOFT) / (1 - SOFT)))) / s;
  r.set(r.x * k, r.y * k, r.z * k);
}
