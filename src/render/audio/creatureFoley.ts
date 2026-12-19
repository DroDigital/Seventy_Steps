/**
 * A creature's own sounds heard on the frames its clips mark them (2026-12-19: a boss's change of phase with "specialized sound design";
 * data/creatureFoley.ts): each `snd_<name>` its model's clip has passed (render/models/modelMarks.ts feeds them) is played where the body
 * is, placed and walled as every placed sound is (gameAudio's `recorded`). A name its creature has no sound for is not heard (the test holds
 * every marker to one). Read-only on the simulation; writes only the sound.
 */

import type { V3 } from '../../core/geom';
import { CLIP_SOUNDS } from '../../data/creatureFoley';
import type { SampleSetId } from '../../data/samples';
import { markReader } from '../models/modelMarks';

export interface CreatureFoley {
  /** Each frame the world goes on: the marked sounds since the last, heard from their bodies. */
  update(seconds: number): void;
}

export function createCreatureFoley(recorded: (id: SampleSetId, at: V3, range: number, o: { gain: number }) => boolean): CreatureFoley {
  const marks = markReader();
  return {
    update(seconds) {
      for (const m of marks(seconds)) {
        const sound = CLIP_SOUNDS[m.owner]?.[m.name];
        if (sound) recorded(sound.set, { x: m.x, y: m.y, z: m.z }, sound.range, { gain: sound.gain });
      }
    },
  };
}
