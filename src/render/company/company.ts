/**
 * All that is seen and heard of those he stood by as he goes about (2027-01-02; docs/OUTSIDENESS.md 8.3 to 8.5; the rule: systems/company.ts): one place to hang it, for worldLife.ts. Render only.
 */

import type * as THREE from 'three';
import type { Game } from '../../systems/components';
import type { GameAudio } from '../audio/gameAudio';
import { createKitten, type KittenView } from './kitten';

export interface Company {
  /** Once a drawn frame, `seen`: whether the lens sees out of doors. */
  update(camera: THREE.Camera, time: number, seen: boolean): void;
  readonly kitten: KittenView;
}

export function createCompany(scene: THREE.Scene, g: Game, audio: GameAudio): Company {
  const kitten = createKitten(scene, g, () => void audio);
  return {
    kitten,
    update(camera, time, seen) {
      kitten.update(camera, time, seen);
    },
  };
}
