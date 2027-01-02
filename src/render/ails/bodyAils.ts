/**
 * All that wraps or grows on the bodies of one model in the hold of an affliction (2027-01-02, docs/AFFLICTION_LOOKS.md §3): which of it each body has, how much, and on which of the meshes it is drawn with. Made as it is first
 * needed (its programs are made before the menu: `ailsAhead`), and nothing is drawn while nobody is ill. What each is stands in its own file. Render only.
 */

import * as THREE from 'three';
import { AIL_LAYERS } from '../../data/ailLook';
import { SKIN_AIL } from '../shaders/skinRow';
import { createFireMantle } from './fire';
import type { AilSkin, Layers } from './layers';

/** What of each there is on a body, and what it does by them: the numbers of a row from `SKIN_AIL` on (render/ailShown.ts `layAils`). */
export type Ails = Float32Array;

export interface BodyAils {
  begin(): void;
  /** A body as it is drawn now: over `geo`, from the row `row` of its bones, `height` metres tall. */
  lay(geo: THREE.BufferGeometry, row: number, height: number, ails: Ails, seed: number): void;
  finish(): void;
  /** `geo` is gone for good. */
  drop(geo: THREE.BufferGeometry): void;
  dispose(): void;
}

type Kind = 'fire';
const MAKE: Record<Kind, (parent: THREE.Object3D, skin: AilSkin) => Layers> = { fire: createFireMantle };

/** What the bodies under `parent` that are placed by `uniforms` have. */
export function createBodyAils(parent: THREE.Object3D, skin: Omit<AilSkin, 'geo'>): BodyAils {
  const made = new Map<THREE.BufferGeometry, Partial<Record<Kind, Layers>>>();
  const of = (geo: THREE.BufferGeometry, kind: Kind): Layers => {
    const its = made.get(geo) ?? made.set(geo, {}).get(geo)!;
    return (its[kind] ??= MAKE[kind](parent, { ...skin, geo }));
  };
  return {
    begin() {
      for (const its of made.values()) for (const l of Object.values(its)) l.begin();
    },
    lay(geo, row, height, ails, seed) {
      const burn = ails[2]!;
      if (burn > AIL_LAYERS.least) {
        const { per, most, grows } = AIL_LAYERS.fire;
        of(geo, 'fire').lay({ row, much: burn, size: Math.min(most, per * height ** grows), lag: [ails[8]!, ails[9]!], leap: ails[10]!, seed });
      }
    },
    finish() {
      for (const its of made.values()) for (const l of Object.values(its)) l.finish();
    },
    drop(geo) {
      for (const l of Object.values(made.get(geo) ?? {})) l.dispose();
      made.delete(geo);
    },
    dispose() {
      for (const geo of [...made.keys()]) this.drop(geo);
    },
  };
}

/** The numbers of a row of `rows` that begins at `o`. */
export const ailsIn = (rows: Float32Array, o: number): Ails => rows.subarray(o + SKIN_AIL * 4, o + SKIN_AIL * 4 + 16);
