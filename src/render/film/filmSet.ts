/** What a film's set is to its stage (2026-12-25; data/film.ts, render/film/filmStage.ts). Render only. */

import type { Cast } from './filmCast';
import type * as THREE from 'three';
import { clockAt, markAt, type FilmScene, type V3 } from '../../data/film';
import type { FilmLight } from './filmLight';
import type { FilmPane } from './filmPane';

/** A moment of a scene, as its set is told of it. */
export interface Moment {
  scene: FilmScene;
  t: number; // seconds into the scene
  time: number; // the scene's own clock (breath, flames, dust)
  dt: number;
  shot: number;
  /** How far a mark of the scene has gone, 0 to 1. */
  k(mark: string): number;
  /** The seconds since a mark began: below 0 before it, and far below where the scene has none such. */
  since(mark: string): number;
}

export const momentOf = (scene: FilmScene, t: number, dt: number, shot: number): Moment => ({
  scene, t, time: clockAt(t), dt, shot,
  k: (mark) => markAt(scene, mark, t),
  since: (mark) => t - (scene.marks?.[mark]?.[0] ?? 1e4),
});

export interface FilmSet {
  readonly root: THREE.Object3D;
  readonly light: FilmLight;
  /** How high its floor lies (0, if it is not said): what stands on it keeps a shade there (filmGround.ts). */
  readonly floor?: number;
  /** Its windows by night, that have the room in them. */
  readonly panes?: readonly FilmPane[];
  /** Its people, whose clothes fall as they will once they are posed. */
  readonly cast?: Cast;
  /** Under an open sky, or none: a wind goes through their clothes. */
  readonly windy?: boolean;
  /** The way to a light that burns in its first picture, from the lens: what the light before a film becomes (ui/filmPlayer.ts `Water`). */
  readonly beacon?: V3;
  /** Sets everything as it is at a moment: the same moment, the same picture. */
  tick(m: Moment): void;
  dispose(): void;
}
