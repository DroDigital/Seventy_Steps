/**
 * The hand in an ending (round 98): it closes on the key when the line says so, and opens as the key
 * lets go (2026-12-23: his free hand, held out open for it first, playerPose.ts `offered`). The scene's
 * id is kept here too, so the Gate stays up through the passage. Render only.
 */

import type { Object3D } from 'three';

let reach = 0;
let held = false;
let grasp = 0;
let goal = 0;
let crumble = 0;
let scene = '';
let hand: Object3D | null = null;

export const reachOf = (): number => reach;
export const graspOf = (): number => grasp;
export const crumbleOf = (): number => crumble;
export const finaleScene = (): string => scene;
export const finaleHand = (): Object3D | null => hand;

/** The investigator's left hand, read after it has been posed. */
export const setFinaleHand = (h: Object3D | null): void => void (hand = h);

/** A scene begins, or none: the hand is as it was. */
export function noteScene(id: string): void {
  if (scene === id) return;
  resetHand();
  scene = id;
}

/** He holds his hand out for it. */
export const raiseHand = (): void => void (held = true);
export const closeHand = (): void => void ((held = true), (goal = 1), (crumble = 0));

/** The answer before the Court's stone is held, so much of it (0 to 1): his hand comes out, the key comes to it, and with the last of the words he closes it. Null: he has let go, and it hangs again as it hung (2027-01-02). */
export function closeOn(share: number | null): void {
  held = share !== null;
  goal = share !== null && share > CLOSES ? 1 : 0;
}
const CLOSES = 0.72;

/** The key lets go: the hand opens and what it held falls away. */
export const openHand = (): void => void ((goal = 0), (crumble = Math.max(crumble, 0.01)));

export function resetHand(): void {
  reach = grasp = goal = crumble = 0;
  held = false;
  scene = '';
}

/** Eases the grasp. `dt` seconds. */
export function stepHand(dt: number): void {
  grasp += (goal - grasp) * Math.min(1, dt * 7);
  if (crumble > 0) crumble = Math.min(1, crumble + dt * 0.85);
  if (crumble === 1) held = false; // nothing of it left: his arm comes down
  reach = Math.min(1, Math.max(0, reach + (held ? dt / 1.4 : -dt / 2.2)));
}
