/**
 * What is heard of a journey (2026-12-30; docs/VEIL.md, "What is heard"; the numbers: data/journeySounds.ts). The veil (ui/veil.ts) tells it, once each, when the world begins to come
 * apart, when nothing of it stands, and when the other place comes, and every frame how much of the world stands: by that the world's own sound goes under (deepBus.ts).
 * What is played here is of the journey itself and joins past that. It is all let go at once if the journey comes to nothing. Whoever walks on in a gate's window is heard to: the water's own clock says
 * when a boot comes down there (render/deep/walker.ts), and the ground is that of the land beyond.
 */

import { CLOSES_OVER, COMES, EYE_TURNS, GOES_DOWN, LEAP, LEAVES, SUNK, WALKS_ON, WATER_BED, type JourneySound, type JourneyWay } from '../../data/journeySounds';
import type { WayId } from '../../data/passage';
import { HOOF_FALLS } from '../../data/rideTuning';
import { setOf } from '../../data/samples';
import { STINGERS, type StingerId } from '../../data/sounds';
import { gatePlace } from '../../systems/checkpoints';
import type { Game } from '../../systems/components';
import { groundAt } from '../../world/groundKind';
import type { AudioEngine } from './engine';
import { STEPS, surfaceAt } from './foley';
import { footFeel, footPan, stepGain, stepLevel } from './footing';
import { createSampler, setFiles, type Sampler } from './sampler';
import { playSound } from './synth';

/** What the veil tells of a journey, for the ear. */
export interface JourneyEar {
  /** The world begins to come apart (or goes on with it, having turned back): nothing of it will stand in so many seconds. */
  closes(way: WayId | 'title', seconds: number): void;
  /** It turns back: nothing came of the journey. */
  turns(): void;
  /** Nothing of it stands any more. */
  shuts(): void;
  /** The other place comes. */
  opens(way: WayId | 'title'): void;
  /** The world is whole. */
  whole(): void;
  /** How far the world is under by now, 0 (whole) to 1 (nothing of it stands). */
  sinks(k: number): void;
  /** Whoever walked into a gate sets a boot down in its window: the right (1) or the left (-1), so many metres from the eye. */
  steps(foot: 1 | -1, far: number): void;
}

export interface JourneyAudio extends JourneyEar {
  /** How far the world is under, 0..1. */
  readonly under: number;
  /** Nothing of the world stood a moment ago, and it is not whole yet: what changes by now changes out of hearing. */
  readonly hidden: boolean;
}

/** What is heard under a foot in the land beyond the gate that is walked into. */
interface Tread {
  readonly sounds: readonly JourneySound[];
}

/** How they are heard to walk on out of `gate`'s twin: by the ground before it, and by what carries them. A motor car has no feet. */
export function treadBeyond(g: Game, gate: string): Tread | null {
  const twin = gatePlace(gatePlace(gate)?.to ?? '');
  const mount = g.player.mount.active;
  if (!twin || mount === 'automobile') return null;
  const { x, z } = twin.arrive;
  const y = g.world.ground(x, z, twin.y);
  const [surface, ground] = [surfaceAt(g, x, y, z), groundAt(g, x, y, z)];
  if (mount) {
    const { set, pitch, lowpass } = HOOF_FALLS[ground];
    const one = { set, pitch, lowpass: Math.min(lowpass, WALKS_ON.lowpass), gain: WALKS_ON.hoof.gain };
    return { sounds: [one, { ...one, gain: one.gain * 0.75, delay: WALKS_ON.hoof.second }] };
  }
  const feel = footFeel(surface, ground);
  return { sounds: [{ set: feel.set ?? STEPS[surface], gain: WALKS_ON.gain * feel.gain * stepGain(surface) * stepLevel(WALKS_ON.speed), pitch: feel.pitch, lowpass: Math.min(feel.lowpass ?? WALKS_ON.lowpass, WALKS_ON.lowpass) }] };
}

export function createJourneyAudio(e: AudioEngine, sampler: Sampler, g: Game, rand: () => number = Math.random): JourneyAudio {
  void sampler.load([WATER_BED.file]);
  let own: GainNode | null = null; // this journey's sounds: let go together if it turns back
  let water: { readonly level: GainNode; readonly src: AudioBufferSourceNode } | null = null;
  let way: JourneyWay = 'travel';
  let [under, hidden, journeys] = [0, false, 0];
  let tread: Tread | null = null;
  g.events.on('GateEntering', ({ gate }) => void (tread = treadBeyond(g, gate)));

  const play = (s: JourneySound, bus: AudioNode, o: { fit?: number; pan?: number; gain?: number } = {}): boolean =>
    sampler.play(setOf(s.set), { gain: s.gain * (o.gain ?? 1), pitch: s.pitch, lowpass: s.lowpass, delay: s.delay, fit: o.fit, pan: o.pan, bus });
  /** The recipe that stood here before there were recordings, while they load. */
  const instead = (id: StingerId, bus: AudioNode): void => void playSound(e, STINGERS[id], { gain: 0.7, bus });
  const letGo = (seconds: number): void => {
    const [was, ctx] = [own, e.ctx];
    own = null;
    if (!was || !ctx) return;
    was.gain.setTargetAtTime(0, ctx.currentTime, seconds / 3);
    setTimeout(() => was.disconnect(), seconds * 2000);
  };
  /** The water is heard (`on`), or goes. */
  const flood = (on: boolean): void => {
    const { ctx, deep } = e;
    if (!ctx || !deep) return;
    if (!on) {
      if (!water) return;
      const { level, src } = water;
      water = null;
      level.gain.setTargetAtTime(0, ctx.currentTime, WATER_BED.goes);
      src.stop(ctx.currentTime + WATER_BED.goes * 6);
      src.onended = () => level.disconnect();
      return;
    }
    const buffer = sampler.buffer(WATER_BED.file);
    if (water || !buffer) return;
    const [level, dull, src] = [ctx.createGain(), ctx.createBiquadFilter(), ctx.createBufferSource()];
    dull.type = 'lowpass';
    dull.frequency.value = WATER_BED.lowpass;
    level.gain.value = 0;
    level.gain.setTargetAtTime(WATER_BED.gain, ctx.currentTime, WATER_BED.comes);
    Object.assign(src, { buffer, loop: true });
    src.connect(dull).connect(level).connect(deep.node);
    src.start(0, rand() * WATER_BED.begins);
    water = { level, src };
  };

  return {
    get under() {
      return under;
    },
    get hidden() {
      return hidden;
    },
    closes(to, seconds) {
      way = to === 'fall' && g.player.falling?.water ? 'sea' : to;
      letGo(0.3);
      const { ctx, deep } = e;
      if (!ctx || !deep) return;
      own = ctx.createGain();
      own.connect(deep.node);
      const s = LEAVES[way];
      if (!play(s, own, { fit: s.fits ? seconds : undefined }) && way !== 'sea') instead('travel', own);
      flood(true);
      if (way === 'travel' && (journeys++ === 0 || rand() < EYE_TURNS.chance)) play(EYE_TURNS, own, { pan: (rand() * 2 - 1) * 0.3 });
    },
    turns() {
      letGo(0.35);
      flood(false);
    },
    shuts() {
      hidden = true;
      const s = CLOSES_OVER[way];
      if (s && own) play(s, own);
      flood(true); // (its recording may have come only now)
    },
    opens(to) {
      if (to !== 'fall' || way !== 'sea') way = to;
      flood(false);
      const bus = e.deep?.node;
      if (!bus) return;
      const heard = COMES[way].map((s) => play(s, bus)); // (not one of `own`: it rings on into the next)
      if (!heard.some(Boolean) && way !== 'title') instead('rise', bus);
    },
    whole() {
      hidden = false;
      flood(false);
      own = null; // (what still sounds of it dies away by itself)
      tread = null;
    },
    sinks(k) {
      under = k;
      e.deep?.sink(k);
    },
    steps(foot, far) {
      const bus = e.deep?.node;
      if (!tread || !bus) return;
      const near = Math.min(1, WALKS_ON.near / Math.max(0.1, far));
      for (const s of tread.sounds) play(s, bus, { gain: near, pan: footPan(foot) });
    },
  };
}

/** Down out of the title (ui/titleFlow.ts): there is no game yet, and so no sampler but this one. Nothing is heard where nothing has been let sound, or before its few recordings have come. */
export function createDescent(e: AudioEngine, sampler: Sampler = createSampler(e)): () => void {
  void sampler.load(setFiles(GOES_DOWN.map((s) => setOf(s.set))));
  return () => {
    const bus = e.deep?.node;
    if (!bus) return;
    for (const s of GOES_DOWN) sampler.play(setOf(s.set), { gain: s.gain, pitch: s.pitch, lowpass: s.lowpass, delay: s.delay, bus });
  };
}

/** Whether a land's beds are to change at once, out of hearing (`LEAP`), or as one who walks from one into another hears them. */
export const leaps = (j: Pick<JourneyAudio, 'hidden'>): number | undefined => (j.hidden ? LEAP : undefined);
/** How far the realm's music gives way to a journey. */
export const musicUnder = (j: Pick<JourneyAudio, 'under'>): number => j.under * SUNK.music;
