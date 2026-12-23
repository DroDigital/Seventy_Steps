/**
 * Everything that makes a boss's attacks readable (render only, spec §3E): the ground telegraphs,
 * the beams and the attack particles, and the fog closed about an engaged ring (round 12), updated
 * together each frame. Read-only on the simulation.
 */

import type * as THREE from 'three';
import type { Game } from '../systems/components';
import { createAttackFx } from './attackFx';
import { createAzathothFloor } from './azathothFloor';
import { createBeams, type Beams } from './beams';
import { createBurntGround } from './burntGround';
import { createDecals } from './decals';
import { createFlaskFx } from './flaskFx';
import { createFogGates } from './fogGates';
import { createFoeFx } from './foeFx';
import type { GroundFx } from './groundFx';
import { createGroundLie } from './groundLie';
import { createMatterFx } from './matterFx';
import { createMeleeFx } from './meleeFx';
import type { Particles } from './particles';
import { createPoolFire, type PoolFire } from './poolFire';
import { createStrikeTentacles } from './strikeTentacles';
import { createRifts } from './rifts';
import { createSurgeView } from './surgeView';
import { createTelegraphs } from './telegraphs';

export interface BossFx {
  update(alpha: number, time: number, camera: THREE.Camera): void;
  /** The beams, whose ribbons also draw a bolt of lightning (render/worldLife.ts). */
  beams: Beams;
  /** The pools that burn, where a death may leave one (render/bossDeathFx.ts). */
  pools: PoolFire;
}

export function createBossFx(scene: THREE.Scene, g: Game, particles: Particles, ground: GroundFx): BossFx {
  const telegraphs = createTelegraphs(g, createDecals(scene, createGroundLie(g)), ground);
  const floor = createAzathothFloor(scene, g);
  const beams = createBeams(scene, g);
  const fx = createAttackFx(g, particles, ground);
  const burnt = createBurntGround(scene, (x, z) => g.world.ground(x, z)); // 2026-12-22: what a fire leaves of the ground it stood on
  const matter = createMatterFx(g, particles, ground, beams, burnt); // round 70: falling stars, lightning, flame and clouds
  const tentacles = createStrikeTentacles(scene, g); // the tentacles that rise from marked ground
  const rifts = createRifts(scene, g);
  const surge = createSurgeView(scene, g, particles); // the wall of water of a tidal surge
  const melee = createMeleeFx(g, particles, ground);
  const foes = createFoeFx(g, particles, ground); // round 90: every creature that is not a horror draws its blow quietly, in a mark of its own
  const fog = createFogGates(g, particles);
  const flasks = createFlaskFx(scene, g, particles); // round 29: a flask of lamp oil, in flight and as it breaks
  const pools = createPoolFire(g, particles, burnt); // 2026-12-22: the pools that burn, a flask's and a horror's
  return {
    beams,
    pools,
    update(alpha, time, camera) {
      floor.update(time);
      telegraphs.update(alpha, time);
      beams.update(alpha, time, camera);
      fx.update(alpha);
      matter.update(alpha, time);
      tentacles.update(time);
      rifts.update(time, camera);
      surge.update(alpha);
      melee.update(alpha);
      foes.update(alpha);
      fog.update(time);
      flasks.update(alpha, time);
      pools.update(time);
      burnt.update(time);
    },
  };
}
