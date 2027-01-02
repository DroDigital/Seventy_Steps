/**
 * All that wraps or grows on the bodies of one model in the hold of an affliction (2027-01-02, docs/AFFLICTION_LOOKS.md §3): which of it each body has, how much, and on which of the meshes it is drawn with. Made as it is first
 * needed (its programs are made before the menu: `ailsAhead`), and nothing is drawn while nobody is ill. What each is stands in its own file. Render only.
 */

import * as THREE from 'three';
import { AIL_LAYERS } from '../../data/ailLook';
import { SKIN_AIL } from '../shaders/skinRow';
import { createFireMantle } from './fire';
import { createBileThreads, createBloodThreads, createBoils, createCrystals, createEyes, createGhosts } from './grown';
import type { AilSkin, Layers } from './layers';

/** What of each there is on a body, and what it does by them: the numbers of a row from `SKIN_AIL` on (render/ailShown.ts `layAils`). */
export type Ails = Float32Array;

export interface BodyAils {
  begin(): void;
  /** A body as it is drawn now, from the row `row` of its bones, `height` metres tall. */
  lay(row: number, height: number, ails: Ails, seed: number): void;
  finish(): void;
  dispose(): void;
}

type Kind = 'fire' | 'crystals' | 'boils' | 'blood' | 'bile' | 'eyes' | 'ghosts';
const MAKE: Record<Kind, (parent: THREE.Object3D, skin: AilSkin) => Layers> = {
  fire: createFireMantle, crystals: createCrystals, boils: createBoils, blood: createBloodThreads, bile: createBileThreads, eyes: createEyes, ghosts: createGhosts,
};
/** Of each: how much of what makes it there is, and the three numbers of the body's that it goes by. */
const BY: Record<Kind, { much: (a: Ails) => number; lag: readonly [number, number]; by: number }> = {
  fire: { much: (a) => a[2]!, lag: [8, 9], by: 10 },
  crystals: { much: (a) => Math.max(a[3]!, a[6]! * 0.85), // (they stay on one that lies frozen through)
     lag: [12, 13], by: 15 },
  boils: { much: (a) => a[1]!, lag: [8, 9], by: 7 },
  blood: { much: (a) => a[0]!, lag: [8, 9], by: 11 },
  bile: { much: (a) => a[1]!, lag: [8, 9], by: 15 },
  eyes: { much: (a) => a[4]!, lag: [8, 9], by: 15 },
  ghosts: { much: (a) => a[4]!, lag: [8, 9], by: 14 },
};
const KINDS = Object.keys(MAKE) as Kind[];

/** What the bodies under `parent` have, whose skin is `skin` (the coarsest of its meshes: what is laid over it or stands on it is no finer, and it is the same one near and far). */
export function createBodyAils(parent: THREE.Object3D, skin: AilSkin): BodyAils {
  const made: Partial<Record<Kind, Layers>> = {};
  return {
    begin() {
      for (const l of Object.values(made)) l.begin();
    },
    lay(row, height, ails, seed) {
      for (const kind of KINDS) {
        const { much, lag, by } = BY[kind];
        const has = much(ails);
        if (has <= AIL_LAYERS.least) continue;
        const { per, grows, most } = AIL_LAYERS[kind];
        (made[kind] ??= MAKE[kind](parent, skin)).lay({ row, much: has, size: Math.min(most, per * height ** grows), lag: [ails[lag[0]]!, ails[lag[1]]!], leap: ails[by]!, seed });
      }
    },
    finish() {
      for (const l of Object.values(made)) l.finish();
    },
    dispose() {
      for (const l of Object.values(made)) l.dispose();
    },
  };
}

/** All of it once, for the programs it is drawn with to be made ahead (`ailsAhead`). */
export const allOn = (parent: THREE.Object3D, skin: AilSkin): readonly THREE.Mesh[] => KINDS.flatMap((kind) => MAKE[kind](parent, skin).meshes);

/** The numbers of a row of `rows` that begins at `o`. */
export const ailsIn = (rows: Float32Array, o: number): Ails => rows.subarray(o + SKIN_AIL * 4, o + SKIN_AIL * 4 + 16);
