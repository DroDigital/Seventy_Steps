/**
 * The acts made for one person alone (2026-12-28; docs/THOSE_WHO_WAIT.md: `act: { kind: 'own' }`). One file a person in this folder, found by
 * their id in the table below. An act is made once for a figure as it is built, with whatever it holds, and is then asked each frame to set the
 * figure's joints, after the pose everybody has (poses.ts) and before the breeze on their cloth (personLife.ts): the counterpart of npcActs.ts,
 * whose acts are anybody's. render/actorViews.ts drives it; what the simulation has to know of one is in data/ownActs.ts. Render only,
 * read-only on the simulation.
 *
 * What an act is told of the moment is all it needs to be of a piece with the world: how far they are into it, which of their standings they are
 * in, whether they are spoken with and how long ago their last line began, where the investigator is, and any point of their place (the door
 * that is knocked on, the wall that is written on) in the figure's own frame. limbs.ts has the hands, the feet and what follows late.
 */

import type * as THREE from 'three';
import type { Figure } from '../figures';
import type { Ground } from '../gait';
import { ed } from './ed';

export interface Moment {
  time: number; // render seconds, each person's own
  dt: number; // seconds since the last frame (0.1 at most)
  k: number; // 0 to 1: how far they are at it. They leave off for a fight close by, unless they are `calm`
  n: number; // which of their standings they are in (data/placePeople/types.ts `at`): what has happened may have moved them on
  spoken: boolean; // somebody speaks with them now
  lines: number; // how many lines of theirs have begun since the figure was built...
  since: number; // ...and seconds since the last of them did
  me: THREE.Vector3 | null; // where the investigator's face is, in the figure's own frame
  home: number; // the way they face when nobody speaks with them, radians in the world
  /** A point of their place (metres out of its front, to its left and over its ground) in the figure's own frame. */
  at(out: number, left: number, up: number): THREE.Vector3;
  ground: Ground | undefined; // the lie of the land about them; none on a floor or a step
}

/** Something struck, for whoever sounds it: what, where in the world, and how hard (0 to 1). */
export interface Struck {
  what: 'wood';
  at: THREE.Vector3;
  force: number;
}

export interface PersonAct {
  pose(m: Moment): void;
  /** What was struck in the last pose. */
  readonly struck?: readonly Struck[];
}

export type MakeAct = (f: Figure) => PersonAct;

const OWN: Readonly<Record<string, MakeAct>> = { ed };

/** The act of one person alone, for their figure as it is built; none for everybody else. */
export const personAct = (id: string, f: Figure): PersonAct | undefined => OWN[id]?.(f);
export const hasOwnAct = (id: string): boolean => id in OWN;
