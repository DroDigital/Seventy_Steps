/**
 * Round 80, atmosphere: the hub of what deepens the game's sound without touching its rules. Every part lives in
 * `audio/atm/` and is made once with the game's audio (audio/gameAudio.ts), then updated each frame. Parts only read the
 * simulation (`g`); a part that has nothing to do (paused, a cutscene) does it cheaply.
 */

import type * as THREE from 'three';
import type { V3 } from '../../core/geom';
import type { Game } from '../../systems/components';
import type { FxParams } from '../fx';
import type { AudioEngine } from './engine';
import type { GameAudio } from './gameAudio';
import type { Sampler } from './sampler';
import { createFooting } from './atm/footing';
import { createNightVoices } from './atm/voices';
import { createSpace } from './atm/space';
import { createMindEars } from './atm/dread';
import { createLanternVoice } from './lanternVoice';
import { createPlaces } from './atm/places';

/** How a recording is played: `lowpass`, Hz, if it is heard through something duller than the way there; `bus`, where to (the one-shots' unless told). */
export interface RecordedOptions { gain?: number; pitch?: number; delay?: number; fit?: number; pan?: number; lowpass?: number; bus?: AudioNode }

export interface AtmAudioContext {
  e: AudioEngine;
  g: Game;
  sampler: Sampler;
  /** The game's own recipe player (placed, dulled by the distance, varied). */
  recipe: GameAudio['recipe'];
  /** A recording where `at` is (null: in the head), fading with the distance to `range` metres. */
  recorded: (set: string, at: V3 | null, range: number, o?: RecordedOptions) => boolean;
  /** Where the listener is (the camera) and which way is right: live objects, updated before the parts. */
  listener: V3;
  right: V3;
  /** The realm's or the kit's own beds sink beneath what a place itself sounds of (audio/ambience.ts). */
  yieldBeds: (share: number, rarer: number) => void;
  /** 2026-12-30: while a journey hides the world, the seconds in which what is heard of a place gives way to what is heard of the next (audio/journeyAudio.ts `leaps`); undefined: as one who walks from one into the other hears them. */
  leap: () => number | undefined;
}

export interface AtmAudioPart {
  update(fx: FxParams, seconds: number, camera: THREE.Camera, paused: boolean): void;
}

export function createAtmosphereAudio(ctx: AtmAudioContext): AtmAudioPart {
  const parts: AtmAudioPart[] = [createSpace(ctx), createNightVoices(ctx), createFooting(ctx), createMindEars(ctx), createPlaces(ctx), createLanternVoice(ctx)];
  return {
    update(fx, seconds, camera, paused) {
      for (const p of parts) p.update(fx, seconds, camera, paused);
    },
  };
}
