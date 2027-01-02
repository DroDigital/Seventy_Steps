/**
 * All that is seen and heard of those he stood by as he goes about (2027-01-02; docs/OUTSIDENESS.md 8.3 to 8.5; the rule: systems/company.ts): one place to hang it, for worldLife.ts. Render only.
 */

import * as THREE from 'three';
import type { Game } from '../../systems/components';
import type { GameAudio } from '../audio/gameAudio';
import { createKitten, type KittenView } from './kitten';
import { createWindowSigns, type WindowSigns } from './windowSigns';

export interface Company {
  /** Once a drawn frame, `seen`: whether the lens sees out of doors. */
  update(camera: THREE.Camera, time: number, seen: boolean): void;
  readonly kitten: KittenView;
  readonly windows: WindowSigns;
  /** What else than the small one there is to look at (tools/company_shots.mjs). */
  at(): { x: number; y: number; z: number } | null;
}

export function createCompany(scene: THREE.Scene, g: Game, audio: GameAudio): Company {
  const kitten = createKitten(scene, g, () => void audio);
  const windows = createWindowSigns(scene, g);
  const eye = new THREE.Vector3();
  return {
    kitten,
    windows,
    at: () => windows.at(),
    update(camera, time, seen) {
      kitten.update(camera, time, seen);
      windows.update(eye.setFromMatrixPosition(camera.matrixWorld), time, seen);
    },
  };
}
