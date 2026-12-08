/**
 * How a creature's footfall sounds, and how often a picture's comes (2026-12-02; data/creatureSteps.ts): the ground's recorded step as the
 * investigator's is taken on it (footing.ts `footFeel`, `stepGain`, `stepLowpass`, `stepLevel`), louder, lower and duller by the body's
 * heft, softer for a hand, closed at the top as a pad, a claw or a hoof is; and the metres between a picture's footfalls by its build's
 * feet and its height. The same voice for a body drawn as its model and one drawn as its picture. Pure: no Three.js, no sound played.
 */

import { CREATURE_STEPS, FEET, type Feet, type OWN_STEP } from '../../data/creatureSteps';
import type { SampleSetId } from '../../data/samples';
import type { EntityDef } from '../../data/schema';
import type { GroundKind } from '../../world/groundKind';
import { STEPS, type Surface } from './foley';
import { footFeel, stepGain, stepLevel, stepLowpass } from './footing';

export interface Tread {
  set: SampleSetId;
  gain: number; // against its set's own level, before where it is heard from
  pitch: number;
  lowpass: number; // Hz
}

type OwnStep = (typeof OWN_STEP)[string];

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/** The feet a creature walks on, by its build (null: it has none to fall: a serpent, a mass, a swarm, a spectre, an assembly). */
export const feetOf = (def: Pick<EntityDef, 'sprite'>): Feet | null => (def.sprite ? FEET[def.sprite.silhouette] : null);

/** How heavy a body is heard as: its height times its girth against the investigator's, within the lightest and the heaviest. */
export const heftOf = (height: number, radius: number): number => clamp((height / CREATURE_STEPS.man.height) * (radius / CREATURE_STEPS.man.radius), CREATURE_STEPS.heft[0], CREATURE_STEPS.heft[1]);

/** One footfall of a body of `heft`: a hand's or a forefoot's (`fore`), `soft` under a hem or a wet flop, at `speed` m/s, on `surface` and `ground`, on a dungeon room's floor (`indoors`); a body with its `own` sound is heard by it instead (OWN_STEP). */
export function treadOf(heft: number, o: { fore: boolean; soft?: boolean; speed: number; surface: Surface; ground: GroundKind; indoors: boolean; own?: OwnStep }): Tread {
  const S = CREATURE_STEPS;
  if (o.own) return { set: o.own.set, gain: S.level * o.own.gain * stepLevel(o.speed) * stepGain(o.surface, o.indoors), pitch: o.own.pitch, lowpass: S.tread.most * 4 };
  const feel = footFeel(o.surface, o.ground);
  const limb = o.fore ? S.fore : { gain: 1, pitch: 1 };
  const soft = o.soft ? S.soft : { gain: 1, tread: 1 };
  const tread = clamp(S.tread.hz * heft ** -S.tread.by, S.tread.least, S.tread.most) * soft.tread;
  const own = stepLowpass(o.surface, feel.lowpass);
  return {
    set: feel.set ?? STEPS[o.surface],
    gain: S.level * (1 - S.heavier + S.heavier * Math.sqrt(heft)) * limb.gain * soft.gain * stepLevel(o.speed) * feel.gain * stepGain(o.surface, o.indoors),
    pitch: clamp(heft ** -S.lower, S.pitch[0], S.pitch[1]) * feel.pitch * limb.pitch,
    lowpass: own === undefined ? tread : Math.min(own, tread),
  };
}

/** Metres between a picture's footfalls at `pace` (m/s): a cycle of its build's walk becoming its run, in its `height`s, over the feet that come down in it. */
export function strideOf(feet: Feet, height: number, pace: number): number {
  const run = clamp((pace - CREATURE_STEPS.run[0]) / (CREATURE_STEPS.run[1] - CREATURE_STEPS.run[0]), 0, 1);
  return (height * (feet.walk + (feet.run - feet.walk) * run)) / Math.max(1, feet.hind + feet.fore);
}

/** Whether the `k`th footfall of a picture is a hand or a forefoot: hind and fore in turn, where it has both. */
export const foreAt = (feet: Feet, k: number): boolean => feet.fore > 0 && feet.hind > 0 && k % 2 === 1;
