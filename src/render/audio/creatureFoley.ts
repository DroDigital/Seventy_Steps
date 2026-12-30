/**
 * A creature's own sounds heard on the frames its clips mark them (2026-12-19: a boss's change of phase with "specialized sound design";
 * data/creatureFoley.ts): each `snd_<name>` its model's clip has passed (render/models/modelMarks.ts feeds them) is played where the body
 * is, placed and walled as every placed sound is (gameAudio's `recorded`). A name its creature has no sound for is not heard (the test holds
 * every marker to one). 2026-12-24, the weight pass: what a body does of itself at rest or on its way (`under`: a breath, a slither) gives
 * way to the blows and cries when the voices are busy, and one that many bodies make is heard once in its `gap`; and where a great body's
 * weight comes down (`land<k>_<bone>`), the thump of it (data/landings.ts), with the body's own sound over it. 2026-12-25: what its
 * standing loop marks comes round every few seconds, so it is played softer than the same sound in a blow or an act (`AT_REST`) and gives
 * way as well. Read-only on the simulation; writes only the sound.
 */

import type { V3 } from '../../core/geom';
import { AT_REST, CLIP_SOUNDS } from '../../data/creatureFoley';
import type { CreatureSetId } from '../../data/creatureSets';
import { LAND_FLESH, LAND_VOICE, thumpOf, voiceGain } from '../../data/landings';
import type { SampleSetId } from '../../data/samples';
import { landReader, markReader } from '../models/modelMarks';

export interface CreatureFoley {
  /** Each frame the world goes on: the marked sounds since the last, heard from their bodies. */
  update(seconds: number): void;
}

type Recorded = (id: SampleSetId | CreatureSetId, at: V3, range: number, o: { gain: number; pitch?: number }) => boolean;

/** `busy`: whether the one-shot voices are too taken for what a body does under its breath. `carried`: whether the physics of the fallen has the body at a place, whose own knocks are then its fall (2026-12-28). */
export function createCreatureFoley(recorded: Recorded, busy: () => boolean = () => false, carried: (at: V3) => boolean = () => false): CreatureFoley {
  const marks = markReader();
  const landed = landReader();
  const last = new Map<string, number>(); // when a sound with a `gap` was last heard, by its creature and its name
  return {
    update(seconds) {
      for (const m of marks(seconds)) {
        const sound = CLIP_SOUNDS[m.owner]?.[m.name];
        if (!sound || ((sound.under || m.rest) && busy())) continue;
        const key = `${m.owner}:${m.name}`;
        const since = seconds - (last.get(key) ?? -Infinity);
        if (sound.gap && since >= 0 && since < sound.gap) continue;
        if (recorded(sound.set, { x: m.x, y: m.y, z: m.z }, sound.range, { gain: m.rest && !sound.under ? sound.gain * AT_REST : sound.gain, ...(sound.pitch && { pitch: sound.pitch * (0.96 + 0.08 * Math.random()) }) }) && sound.gap) last.set(key, seconds);
      }
      for (const l of landed(seconds)) {
        const at = { x: l.x, y: l.y, z: l.z };
        const thump = thumpOf(l.height, l.hard);
        recorded('greatThump', at, thump.range, { gain: thump.gain, pitch: thump.pitch * (0.96 + 0.08 * Math.random()) });
        const voice = LAND_VOICE[l.owner] === undefined ? LAND_FLESH : LAND_VOICE[l.owner];
        const gain = voiceGain(l.hard);
        if (voice && gain > 0 && !(voice === LAND_FLESH && carried(at))) recorded(voice.set, at, thump.range, { gain: gain * voice.gain });
      }
    },
  };
}
