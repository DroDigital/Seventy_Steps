/**
 * Horrors whose own kind sit about their fight and keep time with them (2026-12-24, Phase 20c: "They sway when it sways, all in the same
 * inexplicable rhythm, and their sceptres come up when its does", docs/creature_models/ancient_ones.md). Where such a horror is drawn as its
 * model, those its place seats (world/enclosurePlace.ts `seats`) are drawn as that model too, in place of the still figures its place stands there
 * for its sprite's sake, and each does what the fought one does, a little after the one before it (render/models/modelSeated.ts). Struck, felled
 * or thrown, it is alone: they go on with the rite. With none there to follow they sway by themselves; when it is slain they sleep.
 */

export interface KeepingTime {
  lag: number; // seconds each is behind the one before it, the first behind the one that is fought
  near: number; // metres from the lens past which they are not drawn
  asleep: number; // the phase of the fight whose clips they keep once it is over
}

export const KEEPING_TIME: Readonly<Record<string, KeepingTime>> = __DEMO__ ? {} : { ancient_ones: { lag: 0.24, near: 130, asleep: 1 } };
