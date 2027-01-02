/**
 * Which recording a recipe is heard as (2026-12-31, docs/SOUND.md "Every made sound recorded"). A recipe (data/sounds.ts) says what a sound is
 * to be, in oscillators and noise; since every one of them has been recorded, it is what stands in should its recording be missing. The tag is
 * kept beside the recipe, not in it, so a recipe stays the plain list of layers it was. Pure.
 */

import type { EffectId } from './effectSets';
import type { Sound } from './sounds';

export interface Recorded {
  id: EffectId;
  gain: number; // against its set's level: for a recipe that is louder or softer than the one the set was levelled to
  pitch: number;
  lowpass?: number; // Hz
  fit?: number; // seconds it is to last
}

const tags = new WeakMap<Sound, Recorded>();

/** `sound`, to be heard as the recordings of `id`. */
export function as<S extends Sound>(sound: S, id: EffectId, o: Partial<Omit<Recorded, 'id'>> = {}): S {
  tags.set(sound, { gain: 1, pitch: 1, ...o, id });
  return sound;
}

/** What `sound` is recorded as, if it has been told. */
export const recordedAs = (sound: Sound): Recorded | undefined => tags.get(sound);

/** `to`, a copy of `from` with something changed, is heard as the same recordings. */
export function carry<S extends Sound>(from: Sound, to: S): S {
  const tag = tags.get(from);
  if (tag) tags.set(to, tag);
  return to;
}
