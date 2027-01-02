/**
 * The acts made for one person alone (2026-12-28; docs/THOSE_WHO_WAIT.md: `act: { kind: 'own' }`). One file a person in this folder, found by
 * their id in the table below. An act is made once for a figure as it is built, with whatever it holds, and is then asked each frame to set the
 * figure's joints, after the pose everybody has (poses.ts) and before the breeze on their cloth (personLife.ts): the counterpart of npcActs.ts,
 * whose acts are anybody's. render/actorViews.ts drives it; what the simulation has to know of one is in data/ownActs.ts. Render only,
 * read-only on the simulation.
 *
 * What an act is told of the moment is all it needs to be of a piece with the world: how far they are into it, which of their standings they are
 * in, whether they are spoken with and how long ago their last line began, where the investigator is, and any point of their place (the door
 * that is knocked on, the wall that is written on) in the figure's own frame. How one is made, and what the shared modules of this folder are for:
 * docs/PERSON_ACTS.md.
 */

import type * as THREE from 'three';
import type { STRUCK } from '../../data/foleySounds';
import type { Figure } from '../figures';
import type { FlameHue } from '../flameRamp';
import type { Ground } from '../gait';
import { alice } from './alice';
import { claphamLee } from './clapham_lee';
import { ed } from './ed';
import { iwanicki } from './iwanicki';
import { lavinia } from './lavinia';
import { majorsMan } from './majors_man';
import { surveyor } from './surveyor';
import { tallMan } from './tallMan';

export interface Moment {
  time: number; // render seconds, each person's own
  dt: number; // seconds since the last frame (0.1 at most)
  k: number; // 0 to 1: how far they are at it. They leave off for a fight close by, unless they are `calm`
  n: number; // which of their standings they are in (data/placePeople/types.ts `at`): what has happened may have moved them on
  spoken: boolean; // somebody speaks with them now
  lines: number; // how many lines of theirs have begun since the figure was built...
  since: number; // ...and seconds since the last of them did
  me: THREE.Vector3 | null; // where the investigator's face is, in the figure's own frame
  foe: THREE.Vector3 | null; // the nearest that fights close by, likewise: only the `calm` are asked for their act then, and it is theirs to leave off
  home: number; // the way they face when nobody speaks with them, radians in the world
  /** A point of their place (metres out of its front, to its left and over its ground) in the figure's own frame. */
  at(out: number, left: number, up: number): THREE.Vector3;
  ground: Ground | undefined; // the lie of the land about them; none on a floor or a step
}

/** Something struck, set down or stirred, for the ear (data/foleySounds.ts STRUCK): what, where in the world, and how hard (0 to 1). A brick's is the trowel's butt on it, lime between; a clasp's, a handbag's. */
export interface Struck {
  what: keyof typeof STRUCK;
  at: THREE.Vector3;
  force: number;
}

/** The time somebody keeps, for whatever goes by it: the birds on the ridge, who sing on the breath of whoever is there. */
export interface Measure {
  breath: number; // -1 (out) to 1 (in)
  whose: 'theirs' | 'guest'; // hers while she is alone; the investigator's as soon as he is there, and then `breath` is not to be gone by
  hush: number; // 0 to 1: how far it is to be still
}

export interface PersonAct {
  pose(m: Moment): void;
  /** What was struck in the last pose. */
  readonly struck?: readonly Struck[];
  /** The time they keep, if anything goes by it. */
  readonly measure?: Measure;
  /** What stands about them that the act has set down itself, until their place is built with it (a wall, a chair): hidden once it is. */
  readonly site?: THREE.Object3D;
  /** The flame of the lantern they have with them, as the last pose left it: it lights the land from there, and goes with their hand (data: `light: 'own'`). With a `hue` it is no lantern but a fire of theirs, in its own colour, and no comfort to the mind; a `candle` lights what is about it and no farther. */
  readonly lamp?: { readonly at: THREE.Vector3; power: number; readonly hue?: FlameHue; readonly candle?: true }; // in the world
}

export type MakeAct = (f: Figure) => PersonAct;

export const OWN: Readonly<Record<string, MakeAct>> = { alice, clapham_lee: claphamLee, ed, iwanicki, lavinia, majors_man: majorsMan, surveyor, tall_man: tallMan };

/** The act of one person alone, for their figure as it is built; none for everybody else. */
export const personAct = (id: string, f: Figure): PersonAct | undefined => OWN[id]?.(f);
export const hasOwnAct = (id: string): boolean => id in OWN;
