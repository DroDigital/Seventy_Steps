/** What a film's set is to its stage (2026-12-25; data/film.ts, render/film/filmStage.ts). Render only. */

import type { Cast } from './filmCast';
import type * as THREE from 'three';
import type { FilmScene } from '../../data/film';
import type { FilmLight } from './filmLight';

/** A moment of a scene, as its set is told of it. */
export interface Moment {
  scene: FilmScene;
  t: number; // seconds into the scene
  time: number; // a clock that never goes back (breath, flames, dust)
  dt: number;
  shot: number;
  /** How far a mark of the scene has gone, 0 to 1. */
  k(mark: string): number;
}

export interface FilmSet {
  readonly root: THREE.Object3D;
  readonly light: FilmLight;
  /** How high its floor lies (0, if it is not said): what stands on it keeps a shade there (filmGround.ts). */
  readonly floor?: number;
  /** Its people, whose clothes fall as they will once they are posed. */
  readonly cast?: Cast;
  /** Under an open sky, or none: a wind goes through their clothes. */
  readonly windy?: boolean;
  /** Sets everything as it is at a moment: the same moment, the same picture. */
  tick(m: Moment): void;
  dispose(): void;
}
