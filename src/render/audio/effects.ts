/**
 * The recorded effects, heard once (2026-12-31; docs/SOUND.md "Every made sound recorded"). `playSound` (synth.ts) asks here first: a recipe
 * that is recorded (data/effectTag.ts) is one of its takes, drawn a little anew each time (data/effectLife.ts). While its recordings are still
 * on their way it is heard as soon as one comes, if that is at once, and else not at all; the recipe itself is made only where they could not be
 * read, and for what may never be silent (a warning, a blow). One for each engine, made when it is first asked for.
 */

import { EFFECT_SETS, type EffectId, type EffectSet } from '../../data/effectSets';
import type { Recorded } from '../../data/effectTag';
import { EFFECTS_FIRST, effectFiles, effectsIn, lifeOf, mustBeHeard, type EffectGroup } from '../../data/effectLife';
import type { SampleSet } from '../../data/samples';
import type { AudioEngine } from './engine';
import { createSampler, type Sampler, type SampleOptions } from './sampler';

export interface Effects {
  /** `played`; `busy`, too many sound already, or it is on its way; or `none`: it is the recipe that must be heard. */
  play(tag: Recorded, o: SampleOptions): 'played' | 'busy' | 'none';
  /** Fetches these; settles when all have loaded or failed. */
  load(ids: readonly EffectId[]): Promise<void>;
  loadGroup(group: EffectGroup): Promise<void>;
  /** Everything the game may need at once, the soonest first. */
  begin(): Promise<void>;
  /** The recordings of `id` that have loaded, with where each turns if it is held. */
  takes(id: EffectId): { buffer: AudioBuffer; turn: readonly [number, number] | null }[];
  /** Whether all of `id` has loaded, or failed to. */
  settled(id: EffectId): boolean;
  forget(ids: readonly EffectId[]): void;
}

const WAITS = 0.25; // seconds after its moment that a sound still on its way may be heard: later, it would belong to nothing

const between = (lo: number, hi: number): number => lo + (hi - lo) * Math.random();

function createEffects(e: AudioEngine): Effects {
  const sampler: Sampler = createSampler(e);
  const sets = new Map<EffectId, SampleSet>();
  const waiting = new Set<EffectId>(); // those with a play that waits for its recording: one each, or they would all sound at once when it came
  const setFor = (id: EffectId): SampleSet => {
    let set = sets.get(id);
    if (!set) {
      const { pitch } = lifeOf(id);
      sets.set(id, (set = { files: effectFiles(id), gain: EFFECT_SETS[id].gain, pitch: [1 - pitch, 1 + pitch] }));
    }
    return set;
  };
  const load = (ids: readonly EffectId[]): Promise<void> => sampler.load(ids.flatMap(effectFiles));
  const loadGroup = (group: EffectGroup): Promise<void> => load(effectsIn(group));
  let begun: Promise<void> | null = null;
  const settled = (id: EffectId): boolean => effectFiles(id).every((f) => sampler.settled(f));
  const effects: Effects = {
    load,
    loadGroup,
    begin: () => (begun ??= EFFECTS_FIRST.reduce((before, group) => before.then(() => loadGroup(group)), Promise.resolve())),
    play(tag, o) {
      const { id } = tag;
      const set = setFor(id);
      if (!set.files.some((f) => sampler.buffer(f))) {
        const { ctx } = e;
        if (!ctx || settled(id)) return 'none';
        const since = ctx.currentTime;
        const first = Promise.race(set.files.map((f) => sampler.load([f])));
        if (mustBeHeard(id)) return 'none';
        if (!waiting.has(id)) {
          waiting.add(id);
          void first.then(() => {
            waiting.delete(id);
            if (ctx.currentTime - since < WAITS && set.files.some((f) => sampler.buffer(f))) effects.play(tag, o);
          });
        }
        return 'busy';
      }
      const life = lifeOf(id);
      const second = life.second && Math.random() < life.second.chance ? life.second : null;
      const lowpass = Math.min(o.lowpass ?? Infinity, tag.lowpass ?? Infinity, between(...life.open));
      const level = 10 ** ((between(-1, 1) * life.level) / 20);
      const heard = sampler.play(set, {
        ...o,
        gain: (o.gain ?? 1) * tag.gain * level,
        pitch: (o.pitch ?? 1) * tag.pitch,
        lowpass,
        fit: o.fit ?? tag.fit,
        must: o.must ?? mustBeHeard(id),
        life: {
          late: Math.random() * life.late,
          ...(second && { under: { gain: second.gain * between(0.6, 1), delay: between(...second.delay), pitch: second.pitch * between(0.96, 1.04), tilt: 0.7, first: 1 / Math.sqrt(1 + second.gain ** 2) } }), // (the two together as loud as one is)
        },
      });
      return heard ? 'played' : 'busy';
    },
    takes(id) {
      const { loop }: EffectSet = EFFECT_SETS[id];
      return effectFiles(id).flatMap((file, k) => {
        const buffer = sampler.buffer(file);
        return buffer ? [{ buffer, turn: loop?.[k] ?? null }] : [];
      });
    },
    settled,
    forget(ids) {
      sampler.forget(ids.flatMap(effectFiles));
    },
  };
  return effects;
}

const made = new WeakMap<AudioEngine, Effects>();

/** The recorded effects of `e`. */
export function effectsOf(e: AudioEngine): Effects {
  let effects = made.get(e);
  if (!effects) made.set(e, (effects = createEffects(e)));
  return effects;
}
