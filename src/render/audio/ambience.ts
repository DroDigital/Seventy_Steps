/**
 * Recorded ambience (playtest round 6): where the investigator stands, its beds (data/samples.ts)
 * loop under the drone. Each bed is read twice, half a loop apart and panned apart, so one mono
 * recording surrounds the listener without repeating in step. Another place's beds crossfade in over
 * AUDIO.fade as the last ones fade, once they have loaded; faded, the last place's beds are let go (a
 * decoded bed is megabytes). Spot sounds come now and then, far off: panned anywhere, dulled, each at
 * random within its interval.
 *
 * Round 80: the night is heard and the place is placed. Outdoors in the open world each reader has a gain of the hour (the insects
 * thin as the night deepens and sink in the Still, the wind lifts toward the last grey: data/ambienceHours.ts), and, by the
 * land about the investigator (render/audio/exposure.ts), the sea beds are loud, bright and drawn toward the water on the shore and
 * far and dull inland, the wind beds rise and brighten on a height and drop in a lee (render/audio/bedShape.ts). The spots come
 * oftener or rarer by the hour, hold through the Still, and the hull and the gurgle come from the water.
 *
 * Round 124: what no recording was found for has a bed of its own (`gen_`: it was made in code; since 2026-12-31 a recording made for it,
 * public/audio/made/bed), a spot may be a recipe (data/roomSounds.ts) at its own level and through its own wall, and a seep comes again from
 * the same place at the same pitch a few times (`run`) before it is still.
 */

import { birdStill } from '../company/birds';
import { hourOf, phaseOf } from '../../systems/clock';
import { spotHour, stillLeft, stillOf } from '../../data/ambienceHours';
import { SEA_PLACE } from '../../data/ambienceRoles';
import { EFFECT_SETS } from '../../data/effectSets';
import { ROOM_SOUNDS } from '../../data/roomSounds';
import { AMBIENCE, BED_MANNER, BED_TRIM, effectBedOf, SAMPLE_SETS, SPOT_TRIM, type Ambience, type Spot } from '../../data/samples';
import { AUDIO } from '../../data/tuning';
import { shapeBed, spotPlace, type BedWorld } from './bedShape';
import { effectsOf } from './effects';
import type { AudioEngine } from './engine';
import { CLAIM_QUIET, HIS_QUIET } from '../claimQuiet';
import { PLACED } from './exposure';
import type { Sampler } from './sampler';
import { playSound } from './synth';
import { createVarier } from './vary';

export interface AmbienceBeds {
  /** Holds `a` (null: silence). Its beds start once they have loaded. `leap` (2026-12-30): the land changes out of hearing, under a journey: the last beds go in so many seconds, whether the next have loaded or not, and those come in as many. */
  set(a: Ambience | null, leap?: number): void;
  /** Spot sounds, on the game's clock (seconds). */
  update(seconds: number): void;
  /** 2026-12-28: the beds sink to `share` of their level beneath what the place itself sounds of (render/audio/atm/places.ts), and the spots come `rarer` times as far apart. */
  yield(share: number, rarer: number): void;
}

const EDGE = 0.06; // seconds of each end a loop skips: an MP3's encoder padding, where a browser keeps it
const WIDTH = 0.6; // how far apart a bed's two readers are panned

/** One reading of a bed: the nodes the hour and the place shape (round 80). */
interface Reader {
  file: string;
  side: number;
  base: number | undefined; // its own cutoff (BED_MANNER)
  hour: GainNode;
  there: GainNode; // what a silence leaves of it...
  left: number; // ...as it was last told
  soft: BiquadFilterNode | null;
  pan: StereoPannerNode;
  lean: number; // how far toward the water it was last drawn
}

interface Playing {
  a: Ambience;
  readers: Reader[];
  stop(): void;
}

/** Which part of a night's sound a bed is, for the silence about the thing in the night sky (data/claimHush.ts): whatever is not named is far off. */
const PART: Readonly<Record<string, 'insects' | 'wind'>> = { crickets: 'insects', frogs: 'insects', wind: 'wind', wind_cold: 'wind', wind_ghost: 'wind', leaves: 'wind' };
const partOf = (file: string): 'insects' | 'wind' | 'far' => PART[file] ?? 'far';
/** What is left of it now: in the silence about the thing in the night sky, and where the tall man stands. */
const leftOf = (part: 'insects' | 'wind' | 'far'): number => CLAIM_QUIET[part] * (part === 'insects' ? HIS_QUIET.insects : 1);
/** How quickly each is heard to follow it: the insects stop as if at a word. */
const PART_TAU = { insects: 0.02, wind: 0.25, far: 0.25 } as const;

const SHAPE_EVERY = 0.5; // seconds between the hour and the place being told to the beds...
const SHAPE_TAU = 3; // ...which follow them over this long
const YIELD_TAU = 1.4; // the time constant of the beds' sinking beneath a place's own air, and rising again
const PAN_TAU = 0.15; // and the stereo, which a turning head asks for every frame, this quickly

/** When a spot next sounds: `now` plus a wait drawn from its interval. */
export const nextSpot = (s: Spot, now: number, rand: () => number): number => now + s.every[0] + (s.every[1] - s.every[0]) * rand();

/** The same, the oftener the more `weight` (the hour's: data/ambienceHours.ts `SPOT_HOURS`). */
export const nextSpotAt = (s: Spot, now: number, rand: () => number, weight: number): number => now + (nextSpot(s, 0, rand)) / Math.max(0.1, weight);

/** Whether the hour applies to these beds: outdoors in the open world (a roof, the arena and the title have their own). */
const hourly = (a: Ambience): boolean => !a.roofed && a !== AMBIENCE.arena && a !== AMBIENCE.title;

const between = ([lo, hi]: readonly [number, number]): number => lo + (hi - lo) * Math.random();
const bare = (file: string): string => file.replace(/\.\w+$/, '');
/** The beds of `a` that are files under audio/amb, and those that are held effects (public/audio/made/bed). */
const fetched = (a: Ambience): string[] => a.beds.map(([file]) => file).filter((f) => !effectBedOf(bare(f)));
const heldOf = (a: Ambience): NonNullable<ReturnType<typeof effectBedOf>>[] => a.beds.flatMap(([file]) => effectBedOf(bare(file)) ?? []);

/** What the beds are told of the world at `seconds`. */
const worldOf = (a: Ambience, seconds: number): BedWorld => ({ hourly: hourly(a), placed: PLACED.on && hourly(a), phase: phaseOf(seconds), shore: PLACED.shore, pan: PLACED.pan, exposure: PLACED.exposure });

/** A reader's pan: apart on its side, drawn toward the water's bearing by `lean`. */
const panOf = (side: number, lean: number): number => side * WIDTH * (1 - lean) + lean * PLACED.pan * SEA_PLACE.reach;

export function createAmbience(e: AudioEngine, sampler: Sampler): AmbienceBeds {
  let want: Ambience | null = null;
  let playing: Playing | null = null;
  let spots: { spot: Spot; next: number }[] = [];
  let seeping: { at: number; play: () => void }[] = []; // the drops still to come of a seep (round 124)
  const vary = createVarier();
  let fade: number = AUDIO.fade; // seconds in which one land's beds give way to the next's (`set`)
  let clock = 0;
  let asked: Ambience | null = null; // whose beds are loading
  let under: GainNode | null = null; // between every place's beds and the bus: how far they have sunk beneath the place's own air
  let [share, rarer] = [1, 1];
  let shaped = -Infinity; // the seconds the beds were last told of the hour and the place

  /** The hour and the place told to the beds (every SHAPE_EVERY, followed over SHAPE_TAU), and the stereo of the sea's, which follows a turning head every frame. */
  function shape(seconds: number): void {
    const { ctx } = e;
    if (!ctx || !playing) return;
    const t = ctx.currentTime;
    for (const r of playing.readers) {
      const part = partOf(r.file);
      const left = leftOf(part);
      if (left === r.left) continue;
      r.there.gain.setTargetAtTime((r.left = left), t, PART_TAU[part]);
    }
    if (seconds - shaped >= SHAPE_EVERY || seconds < shaped) {
      shaped = seconds;
      const world = worldOf(playing.a, seconds);
      for (const r of playing.readers) {
        const s = shapeBed(r.file, r.base, world);
        r.hour.gain.setTargetAtTime(s.gain, t, SHAPE_TAU);
        if (r.soft && s.cutoff) r.soft.frequency.setTargetAtTime(s.cutoff, t, SHAPE_TAU);
        r.lean = s.lean;
        r.pan.pan.setTargetAtTime(panOf(r.side, s.lean), t, PAN_TAU);
      }
    } else for (const r of playing.readers) if (r.lean > 0) r.pan.pan.setTargetAtTime(panOf(r.side, r.lean), t, PAN_TAU); // (the sea's, toward the water, as the head turns)
  }

  function start(ctx: AudioContext, out: AudioNode, a: Ambience): Playing {
    const now = ctx.currentTime;
    const level = ctx.createGain();
    level.gain.setValueAtTime(0, now);
    level.gain.linearRampToValueAtTime(1, now + fade);
    level.connect(out);
    const sources: (AudioBufferSourceNode | OscillatorNode)[] = [];
    const readers: Reader[] = [];
    const world = worldOf(a, clock);
    for (const [file, gain] of a.beds) {
      const name = bare(file);
      const manner = BED_MANNER[name] ?? {};
      const effect = effectBedOf(name);
      const whole = effect ? null : sampler.buffer(`amb/${file}`);
      const takes = effect ? effectsOf(e).takes(effect) : whole ? [{ buffer: whole, turn: null }] : [];
      if (!takes.length || takes[0]!.buffer.duration < 4 * EDGE) continue;
      for (const [k, side] of [-1, 1].entries()) {
        const { buffer: buf, turn } = takes[k % takes.length]!; // (each side its own take, where there are two)
        const [from, to] = turn ?? [EDGE, buf.duration - EDGE];
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        [src.loopStart, src.loopEnd] = [from, to];
        const g = ctx.createGain();
        const top = gain * (effect ? EFFECT_SETS[effect].gain : 1) * (BED_MANNER[name] ? BED_TRIM.eased : BED_TRIM.rest) * Math.SQRT1_2; // two unrelated readers sum to the bed's level
        const breath = manner.breath ?? 0;
        g.gain.value = top * (1 - breath / 2);
        if (breath > 0) { // it swells and falls back, never above the bed's level, each reader on its own slow round
          const lfo = ctx.createOscillator();
          const [lo, hi] = manner.every ?? [40, 80];
          lfo.frequency.value = 1 / (lo + (hi - lo) * Math.random());
          const depth = ctx.createGain();
          depth.gain.value = (top * breath) / 2;
          lfo.connect(depth).connect(g.gain);
          lfo.start(now + Math.random() * 20); // from anywhere in its round
          sources.push(lfo);
        }
        const pan = ctx.createStereoPanner();
        const shaped = shapeBed(name, manner.lowpass, world);
        pan.pan.value = panOf(side, shaped.lean);
        const hour = ctx.createGain(); // round 80: the hour's and the place's share of the bed, after its own breath
        hour.gain.value = shaped.gain;
        let soft: BiquadFilterNode | null = null;
        let chain: AudioNode = src.connect(g);
        if (manner.lowpass) {
          soft = ctx.createBiquadFilter();
          soft.type = 'lowpass';
          soft.frequency.value = shaped.cutoff ?? manner.lowpass;
          chain = chain.connect(soft);
        }
        const there = ctx.createGain();
        const left = leftOf(partOf(name));
        there.gain.value = left;
        chain.connect(hour).connect(there).connect(pan).connect(level);
        src.start(now, side < 0 ? from : (from + to) / 2);
        sources.push(src);
        readers.push({ file: name, side, base: manner.lowpass, hour, there, left, soft, pan, lean: shaped.lean });
      }
    }
    return {
      a,
      readers,
      stop() {
        const t = ctx.currentTime;
        level.gain.cancelScheduledValues(t);
        level.gain.setValueAtTime(level.gain.value, t);
        level.gain.linearRampToValueAtTime(0, t + fade);
        for (const s of sources) s.stop(t + fade + 0.1);
        setTimeout(() => {
          const keep = new Set(want?.beds.map(([file]) => file));
          sampler.forget(fetched(a).filter((f) => !keep.has(f)).map((f) => `amb/${f}`)); // decoded, a bed is megabytes
          const held = new Set(want ? heldOf(want) : []);
          effectsOf(e).forget(heldOf(a).filter((id) => !held.has(id)));
        }, (fade + 0.5) * 1000);
      },
    };
  }

  function reconcile(): void {
    const { ctx, bed } = e;
    if (!ctx || !bed || playing?.a === want) return;
    const a = want;
    if (a === null) {
      playing?.stop();
      playing = null;
      spots = [];
      seeping = [];
      return;
    }
    if (!fetched(a).every((file) => sampler.settled(`amb/${file}`)) || !heldOf(a).every((id) => effectsOf(e).settled(id))) {
      if (asked !== a) void Promise.all([sampler.load(fetched(a).map((file) => `amb/${file}`)), effectsOf(e).load(heldOf(a))]).then(() => want === a && reconcile()); // until then the last beds play on
      asked = a;
      return;
    }
    playing?.stop();
    if (!under) {
      under = ctx.createGain();
      under.gain.value = share;
      under.connect(bed);
    }
    playing = start(ctx, under, a);
    asked = null; // (their files may be let go by then: the next time they are wanted they are asked for anew)
    spots = a.spots.map((spot) => ({ spot, next: nextSpot(spot, clock, Math.random) }));
    seeping = [];
  }

  /** One spot, where `at` says: a recording or a recipe, at its own level and through its own wall (else dulled as far off); a seep's further drops are kept to come. */
  function sound(spot: Spot, at: { pan: number; gain: number }, seconds: number): void {
    const gain = SPOT_TRIM * at.gain * (spot.gain ?? 1);
    const lowpass = spot.lowpass ?? 2500 + 3500 * Math.random();
    const bus = e.bed ?? undefined;
    const play = (k: number, pitch: number | undefined): boolean =>
      spot.recipe ? playSound(e, vary(`room:${spot.recipe}`, ROOM_SOUNDS[spot.recipe], spot.run ? 0.35 : 1), { gain: gain * k, pan: at.pan, pitch, lowpass, bus }) : !!spot.set && sampler.play(SAMPLE_SETS[spot.set], { gain: gain * k, pan: at.pan, pitch, lowpass, bus });
    const pitch = spot.pitch ? between(spot.pitch) : undefined;
    play(1, pitch);
    if (!spot.run) return;
    const [drops, gap] = [Math.round(between(spot.run.count)), between(spot.run.gap)];
    for (let k = 1; k < drops; k++) seeping.push({ at: seconds + k * gap * (1 + 0.05 * (Math.random() * 2 - 1)), play: () => void play(0.8 + 0.2 * Math.random(), pitch && pitch * (1 + 0.008 * (Math.random() * 2 - 1))) }); // (the same drop from the same place, near enough the same each time)
  }

  return {
    set(a, leap) {
      if (a === want) return;
      want = a;
      fade = leap ?? AUDIO.fade;
      if (leap !== undefined && playing && playing.a !== a) { // (nothing of the land that was left is heard in the one come to, however long that one's take to load)
        playing.stop();
        playing = null;
        [spots, seeping] = [[], []];
      }
      reconcile();
    },
    yield(to, far) {
      rarer = far;
      if (Math.abs(to - share) < 0.01) return; // (asked every look: told of a change)
      share = to;
      if (under && e.ctx) under.gain.setTargetAtTime(share, e.ctx.currentTime, YIELD_TAU);
    },
    update(seconds) {
      clock = seconds;
      reconcile();
      shape(seconds);
      for (const s of spots) {
        if (seconds < s.next || !playing) continue;
        if (CLAIM_QUIET.calls < 1 || !HIS_QUIET.calls) { // (nothing calls in that silence, nor for some while after it; nor where he stands)
          s.next = seconds + 6 + s.spot.every[0] * Math.random();
          continue;
        }
        if (birdStill(s.spot.set)) {
          s.next = seconds + 3 + 5 * Math.random(); // (they begin again one after another)
          continue;
        }
        const world = worldOf(playing.a, seconds);
        if (world.hourly && stillOf(world.phase) > 0.2) { // the world holds its breath: the spots hold with it
          s.next = seconds + stillLeft(world.phase) + 4 + s.spot.every[0] * Math.random() * 0.5; // (not all at once as it ends)
          continue;
        }
        s.next = world.hourly && s.spot.set ? nextSpotAt(s.spot, seconds, Math.random, spotHour(s.spot.set, hourOf(world.phase)) / rarer) : seconds + nextSpot(s.spot, 0, Math.random) * rarer;
        sound(s.spot, spotPlace(s.spot.set ?? '', world, Math.random() * 2 - 1), seconds);
      }
      if (seeping.some((d) => d.at <= seconds)) {
        const due = seeping.filter((d) => d.at <= seconds);
        seeping = seeping.filter((d) => d.at > seconds);
        if (playing) for (const d of due) d.play();
      }
    },
  };
}
