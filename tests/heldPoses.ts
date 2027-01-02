/**
 * Every move of the investigator's as a run of poses. He is `held` for as long as the simulation has him so, in one of eight ways (data/holdStyles.ts): there it is each of them, from the
 * frame he is caught to the end of its loop. For the tests that go through all he does.
 */

import { HOLD_STYLES, type HeldPose, type HoldStyle } from '../src/data/holdStyles';
import type { MoveDef } from '../src/data/moves';
import { armedMoves, type WeaponId } from '../src/data/weapons';
import { playerClip } from '../src/render/playerClips';
import type { PoseInput } from '../src/render/poses';

export interface Played {
  name: string;
  move: string;
  def: MoveDef;
  frames: number;
  at: (frame: number) => Partial<PoseInput>; // what the pose is told besides
}

/** The ways out of a hold. */
export const WAYS_OUT = ['tear', 'kickoff', 'flung', 'dropped'] as const;

/** A hold as it is at a frame, with no wrench, no hurt and his boots on the ground, or as `more` has it. */
export const heldAt = (style: HoldStyle, t: number, more: Partial<HeldPose> = {}): HeldPose => ({ style, t, wrench: 0, hurt: 1000, lift: 0, ...more });

export function playedMoves(weapon: WeaponId): Played[] {
  return Object.entries(armedMoves(weapon) as Record<string, MoveDef>).flatMap(([move, def]): Played[] =>
    move === 'held'
      ? HOLD_STYLES.map((style) => ({ name: `held.${style}`, move, def, frames: playerClip(`held.${style}`)!.frames, at: (frame) => ({ held: heldAt(style, frame) }) }))
      : [{ name: move, move, def, frames: def.frames, at: () => ({}) }]);
}
