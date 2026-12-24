/**
 * How the weapon lies in the investigator's right hand (2026-12-23; the sums of tools/player/grip.py). It hangs on a joint of its own, `hold`: aslant across the palm in his fist, as
 * flat or as square as his wrist likes it, or, the sword-cane whole, under the palm laid over its silver knob, leaning whichever way the stick stands. A clip keys only how it is
 * turned there; where it then is follows from that turn (`placeOf`), the grip's middle in the fist or the knob's under the palm and by degrees between the two, so it is never out of
 * his hand however two clips are blended. The wrist is left to bend as a wrist does.
 */

import * as THREE from 'three';
import { PLAYER_HOLD, PLAYER_KNOBS } from '../data/player/playerIndex';

const { clamp, smoothstep } = THREE.MathUtils;
const v3 = (p: readonly number[]): THREE.Vector3 => new THREE.Vector3(p[0], p[1], p[2]);
const [CENTRE, SEAT, PALM] = [v3(PLAYER_HOLD.centre), v3(PLAYER_HOLD.seat), v3(PLAYER_HOLD.palm)];
const DEG = Math.PI / 180;

/** Which way a weapon runs in the hand's frame (toward its business end), turned there by `q`. */
export const alongOf = (q: THREE.Quaternion, out: THREE.Vector3): THREE.Vector3 => out.set(0, -1, 0).applyQuaternion(q);

/** How much of the hold is the palm's for a weapon that runs `along`: 0 in the fist, 1 with its knob under the palm. */
export const palmShare = (along: THREE.Vector3): number => smoothstep(along.x, PLAYER_HOLD.share[0], PLAYER_HOLD.share[1]);

/** How far below square a weapon that runs `along` lies in the fist, degrees. */
export const slantOf = (along: THREE.Vector3): number => Math.atan2(-along.y, along.z) / DEG;

/** The turn of a weapon held in the fist `slant` degrees below square. */
export function fistTurn(slant: number, out = new THREE.Quaternion()): THREE.Quaternion {
  const [s, c] = [Math.sin(slant * DEG), Math.cos(slant * DEG)];
  return out.setFromRotationMatrix(m.makeBasis(a.set(-1, 0, 0), b.set(0, s, -c), d.set(0, -c, -s)));
}

/** What a weapon's line runs through in his hand: the middle of the fist, or of the knob under his palm, or between the two; in the hand's frame. */
export const heldAt = (share: number, out: THREE.Vector3): THREE.Vector3 => out.copy(CENTRE).lerp(PALM, share);

/** Where the weapon's own origin is in the hand's frame, turned there by `q`. */
export function placeOf(q: THREE.Quaternion, weapon: string, out: THREE.Vector3): THREE.Vector3 {
  const k = palmShare(alongOf(q, a));
  b.copy(SEAT);
  b.y += ((PLAYER_KNOBS[weapon] ?? SEAT.y) - SEAT.y) * k;
  return heldAt(k, out).sub(b.applyQuaternion(q));
}

/** Where along a weapon the slants his fingers are closed at fall for one: the two holds it lies between and how far it is from the first to the second. */
export function betweenTilts(slant: number): readonly [number, number, number] {
  const T = PLAYER_HOLD.tilts;
  const s = clamp(slant, T[0], T[T.length - 1]);
  let i = 0;
  while (i < T.length - 2 && s > T[i + 1]) i++;
  return [i, i + 1, (s - T[i]) / (T[i + 1] - T[i])];
}

const m = new THREE.Matrix4();
const [a, b, d] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];

/** The joint the weapon hangs on. It finds its own place each time its matrix is made, from however its turn has been set, eased or mixed. */
export class WeaponHold extends THREE.Group {
  weapon = 'cane'; // the one in it: each knob is so far up its own stick

  override updateMatrix(): void {
    placeOf(this.quaternion, this.weapon, this.position);
    super.updateMatrix();
  }
}
