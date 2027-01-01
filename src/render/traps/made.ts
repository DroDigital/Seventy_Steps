/**
 * What every trap's drawing is given and gives (2026-12-31; render/trapViews.ts stands them, one file here to a kind). Render only.
 */

import type * as THREE from 'three';
import type { V3 } from '../../core/geom';
import type { Game } from '../../systems/components';
import type { LiveTrap } from '../../systems/dungeonTraps';
import type { DungeonKit } from '../../data/kits';
import type { GroundFx } from '../groundFx';
import type { Rgb } from '../palette';
import type { Particles } from '../particles';

/** What a trap is built and played in. */
export interface TrapStage {
  g: Game;
  particles: Particles;
  ground: GroundFx;
  /** The camera's jolt from a blow of `strength` metres at `p`, felt within `reach` metres (render/presence.ts). */
  felt(p: V3, strength: number, reach: number): void;
  dungeon: string;
  piece: number; // which of its dungeon's (render/traps/plates.ts)
  kit: DungeonKit; // what its room is built of
  dust: Rgb; // what is shaken loose of its floor
  rug: boolean; // whether what is seen over it is a rug, not the floor
  seed: number; // its own, the same each time
}

/** One picture of it. */
export interface TrapMoment {
  time: number; // render seconds
  dt: number; // since the last picture
  near: boolean; // near enough for its particles to be worth throwing
  warn: number; // 0..1 through its warning; 0 otherwise
  /** Whether it has come, since the last picture, to frame `t` of `state` (a stroke's landing: `passed('on', TRAP.crusher.fall)`). A watcher's `on` lasts no longer than the step it strikes in: ask for its `rest`. */
  passed(state: LiveTrap['state'], t: number): boolean;
}

export interface TrapMade {
  root: THREE.Object3D; // it is stood at the piece's `at`, unturned; its geometries are let go with it
  step(m: TrapMoment): void;
  /** Lets go of what it laid outside its root: a light (looseFires `kindle`), a material of its own. */
  drop?(): void;
}

export type MakeTrap = (l: LiveTrap, s: TrapStage) => TrapMade;
