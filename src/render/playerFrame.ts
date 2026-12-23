/**
 * The investigator's joints by name (2026-12-22): the frame of tools/player/frame.py as it is written to `data/player/playerIndex`, laid on the figure `skeleton` builds. He has
 * five more than a person: the ribs, which turn on the waist and carry the head and the collarbones, the collarbones, which carry the arms, and the toes.
 */

import * as THREE from 'three';
import { PLAYER_FRAME, PLAYER_JOINTS, type PlayerJoint } from '../data/player/playerIndex';
import type { Figure } from './figures';

/** Where each joint is in a pose of his clips (playerClips.ts). */
export const TRACK = Object.fromEntries(PLAYER_JOINTS.map((n, i) => [n, i])) as Readonly<Record<PlayerJoint, number>>;

/** The figure's own object for one of his joints. */
export function jointOf(f: Figure, name: PlayerJoint): THREE.Object3D | undefined {
  if (name === 'skirtR') return f.skirt[0];
  if (name === 'skirtL') return f.skirt[1];
  return f[name];
}

/** Everything he holds, looks and breathes with: what a guard or a swallow sets while the legs walk on. */
export const UPPER = (['torso', 'chest', 'head', 'clavR', 'armR', 'elbowR', 'handR', 'clavL', 'armL', 'elbowL', 'handL'] as const).map((n) => TRACK[n]);
/** What walks: the legs, the boots and the coat's tails (the lantern, which swings of itself, is neither). */
export const LOWER = (['legR', 'kneeR', 'footR', 'toeR', 'legL', 'kneeL', 'footL', 'toeL', 'skirtR', 'skirtL'] as const).map((n) => TRACK[n]);

/** Hangs a figure's joints as his frame has them, making those a person has not. */
export function hangPlayer(f: Figure): void {
  for (const name of PLAYER_JOINTS) {
    const { on, at } = PLAYER_FRAME[name];
    let j = jointOf(f, name);
    if (!j) {
      j = new THREE.Group();
      if (name === 'skirtR') f.skirt[0] = j as THREE.Group;
      else if (name === 'skirtL') f.skirt[1] = j as THREE.Group;
      else (f as unknown as Record<string, THREE.Object3D>)[name] = j;
    }
    j.position.set(...at);
    (on ? jointOf(f, on)! : f.root).add(j);
  }
}
