/** What an act of a care's scene is told of the moment, and what it is (render/careActs/index.ts). Types alone. */

import type * as THREE from 'three';
import type { Figure } from '../figures';
import type { Ground } from '../gait';

export interface CareMoment {
  time: number; // render seconds
  dt: number;
  speed: number; // metres a second over the ground: while they walk, their legs are the walk's
  ground?: Ground;
  is: string | null; // what the systems say they are at (systems/careBeat.ts); null: nothing, and the act leaves off
  since: number; // seconds since it began
  began: number; // the frame it did: another one of the same word is another time
  me: THREE.Vector3 | null; // the investigator's face, in the figure's own frame
  with: { at: THREE.Vector3; yaw: number } | null; // whoever has hold of them, or whom they have hold of: where it stands, and how it is turned from them
  and?: CareMoment['with']; // ...and a second who has hold of them with him
  /** A hand is held out to them: what for, since when, and where its palm is. */
  hand: { kind: 'hand' | 'arm'; since: number; at: THREE.Vector3 | null } | null;
}

export interface CareAct {
  /** Sets the figure's joints over what is there; how far they are at it, 0 (their own walk or stand, nothing of it left) to 1. */
  pose(m: CareMoment): number;
}
export type MakeCareAct = (f: Figure) => CareAct;
