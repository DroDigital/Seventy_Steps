/** What every sight on the sea is given and gives back (2026-12-31; docs/HORIZON.md; render/seaSights.ts calls them on). Render only. */

import * as THREE from 'three';
import { WORLD } from '../../data/tuning';
import type { ParticleSpec } from '../particles';

/** Where one is seen from as it begins: whoever watches, the way they look (yaw), the hand it goes off to, and what tells it from the last one. */
export interface SightPlace { region: string; x: number; z: number; yaw: number; side: 1 | -1; seed: number }

export interface SightAir {
  time: number; // the game's seconds
  clock: number; // the water's (worldUniforms.uTime)
  dt: number;
  camera: THREE.Camera;
  /** The height of the sea at a place, as it is drawn now. */
  sea(x: number, z: number): number;
  water(x: number, z: number): boolean;
  spawn(p: ParticleSpec): void;
}

export interface Sight {
  /** Whether what it is made of has come. */
  readonly ready: boolean;
  /** Where all of it passes (metres of the world), to see that nothing stands there: none, and it needs only the water before the eye. */
  course?(p: SightPlace): (readonly [number, number])[];
  begin(p: SightPlace, water: (x: number, z: number) => boolean): void;
  /** Draws it `age` seconds after it began; false once it is over. */
  update(age: number, air: SightAir): boolean;
  end(): void;
}

/** The place `ahead` metres before a watcher and `right` to their right. */
export function placed(p: SightPlace, right: number, ahead: number): [number, number] {
  const [s, c] = [Math.sin(p.yaw), Math.cos(p.yaw)];
  return [p.x + s * ahead - c * right, p.z + c * ahead + s * right];
}
/** The yaw in the world of a way `heading` radians from straight away from a watcher, toward their right. */
export const turned = (p: SightPlace, heading: number): number => p.yaw - heading;

/** Numbers that are the same each time for the same seed. */
export function dice(seed: number): () => number {
  let s = Math.max(1, Math.floor(seed * 9973) % 2147483646);
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

export const SEA_LEVEL = WORLD.seaLevel;
