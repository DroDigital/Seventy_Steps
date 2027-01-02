/**
 * What the Companions dream while the turnings are shown (2026-12-29; docs/OUTSIDENESS.md 9.3; the tale: "moving it in accordance with an unlearnt
 * and instinctive ritual"): a silver key between the investigator's thumb and finger, there for as long as the hand is on the answer. It turns half
 * about with each of the nine, on its own line, which is his forearm's, and does not go back when his hand does (the hand: turningHand.ts, the clip
 * `turnings`). The light in the Guide's sphere answers each turning, and after the ninth stays up until the Gate stands. The Gate itself does not
 * stand there from one frame to the next any more: it comes up out of the floor of that place, slowly, with nobody moving it. Render only.
 */

import * as THREE from 'three';
import type { Game } from '../systems/components';
import { gateWaits } from '../systems/guide';
import { turningOf, dropTurning, holdTurning, keyThere, stepTurning, turnedBy } from './turningHand';
import { SPHERE } from './models/modelGleam';

/**
 * Where the bow of the key is held, in the left hand's own frame (tools/player/grip.py `PINCH`: between the thumb and the first finger), how far up the key that is
 * (it is 0.28 long as it hangs in the Court, its bow up), and how large it is here: "nearly five inches" in the tale, and as much more as it takes to be seen.
 */
export const HELD = { at: new THREE.Vector3(-0.034, -0.118, 0.042), bow: 0.235, size: 0.8 } as const;
/** How much brighter the sphere is at the height of a turning, and once all nine are heard; how quickly it comes and goes (a second); and how long it stays up after the Gate stands. */
const LIGHT = { turn: 0.55, heard: 0.9, rise: 9, fall: 2.2 } as const;
/** The Gate's coming: seconds, how deep under the floor it begins, metres, and how far it stands off its own bearing then, radians. */
const COMES = { seconds: 2.6, under: 6.6, turned: 0.09 } as const;

const [grip, far, near, along, up, side] = Array.from({ length: 6 }, () => new THREE.Vector3());
const frame = new THREE.Matrix4();
const [spin, stood] = [new THREE.Quaternion(), new THREE.Quaternion()];
const UP = new THREE.Vector3(0, 1, 0);

/** Puts `key` between the thumb and the first finger of `hand` by its bow, its shaft running on from his forearm, `turn` radians round it; its own scale is kept. */
export function inFingers(key: THREE.Object3D, hand: THREE.Object3D, turn: number): void {
  hand.updateWorldMatrix(true, false);
  hand.localToWorld(grip.copy(HELD.at));
  hand.getWorldPosition(far);
  (hand.parent ?? hand).getWorldPosition(near); // (the elbow)
  along.copy(far).sub(near).normalize();
  up.copy(UP).addScaledVector(along, -along.y).normalize();
  side.crossVectors(up, along); // (x of a frame whose y is back along the forearm and whose z is up: the other way about it would be a mirror's, and the key flew off beside his hand)
  frame.makeBasis(side, near.copy(along).negate(), up);
  stood.setFromRotationMatrix(frame);
  key.quaternion.copy(spin.setFromAxisAngle(along, turn)).multiply(stood);
  key.position.copy(grip).addScaledVector(along, HELD.bow * key.scale.x);
}

/** How far the Gate has come, 0 to 1, `t` seconds after it was opened: heavy, slow to begin, and set down without a jolt. */
export function archCome(t: number): number {
  const k = Math.max(0, Math.min(1, t / COMES.seconds));
  return k * k * k * (k * (6 * k - 15) + 10);
}

export interface DreamedKey {
  /** Moves it all on to `time`. `hand`: his left hand as it was last posed. */
  update(time: number, dt: number, g: Game, hand: THREE.Object3D | null): void;
  /** Puts the Gate, set where it stands, as far up out of the floor as it has come. */
  raise(arch: THREE.Object3D, time: number): void;
}

/** `key`: the silver key, its shaft along y and its bow up; it is this module's alone. */
export function createDreamedKey(key: THREE.Object3D): DreamedKey {
  let heard: Game | null = null;
  let came = -Infinity; // the render second the Gate was opened, told at the next frame
  let owed = false;
  key.visible = false;

  const listen = (g: Game): void => {
    heard = g;
    dropTurning();
    [came, owed] = [-Infinity, false];
    g.events.on('Holding', ({ what, share }) => {
      if (what === 'turnings') holdTurning(share);
    });
    g.events.on('ArchOpened', () => (owed = true));
  };

  return {
    update(time, dt, g, hand) {
      if (heard !== g) listen(g);
      if (owed) [came, owed] = [time, false];
      if (g.cutscene) dropTurning();
      stepTurning(dt, gateWaits(g));
      const t = turningOf();
      const { there, glint } = t ? keyThere(t) : { there: 0, glint: 0 };
      const last = t && turnedBy(t.at) > 8.5;
      const goal = last ? LIGHT.heard : LIGHT.turn * glint;
      SPHERE.lift += (goal - SPHERE.lift) * Math.min(1, dt * (goal > SPHERE.lift ? LIGHT.rise : LIGHT.fall));
      key.visible = !!hand && there > 0.01;
      if (!t || !hand || !key.visible) return;
      const size = HELD.size * (0.55 + 0.45 * there);
      key.scale.setScalar(size * Math.min(1, there * 4));
      inFingers(key, hand, Math.PI * turnedBy(t.at));
    },
    raise(arch, time) {
      const k = archCome(time - came);
      arch.position.y -= COMES.under * (1 - k);
      arch.rotation.y += COMES.turned * (1 - k);
    },
  };
}
