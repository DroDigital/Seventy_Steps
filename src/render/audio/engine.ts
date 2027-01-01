/**
 * The audio engine (Phase 6): one WebAudio graph. One-shot sounds and drones mix into a shared bus
 * that the sanity FX drives through a saturating waveshaper (the FX controller's audio half, spec §3A), then a
 * compressor and the volume setting. The title's theme joins after the compressor, under the volume
 * setting only (music.ts). The boss scores have a bus of their own beside the drones' (round 12), so
 * the music, effects and ambience settings each set one bus: music the theme's and the scores',
 * effects the one-shots', ambience the drones'. WebAudio starts on the first click or key press, as browsers require (or
 * sooner, `start`, where the browser already lets sound play); until then (or without WebAudio)
 * everything stays silent and nothing fails. Round 80: the one-shots (and a share of the bed) are also sent into a room
 * of convolution reverb (space.ts) that follows where the investigator stands; its answer joins before the shaper.
 * 2026-12-26: a film is heard on a bus of its own (`film`), which nothing of the world's touches, and the world is put by meanwhile (`setAside`).
 * 2026-12-28 (docs/IMPACT.md §6): the blows go through a bus of their own into the one-shots', which holds a pile of them together, so
 * five foes struck at once do not press the last compressor down on the sound that warns of the sixth; a blow to the head closes the
 * world's high end for a moment (`daze`), and under a shot the bed, what a place sounds of and the music give way (`duck`), never the one-shots.
 */

import { SPACE } from '../../data/acoustics';
import { BLOW_BUS, DAZE, DUCK } from '../../data/impactMix';
import { AUDIO } from '../../data/tuning';
import { createSpaceBus, type SpaceBus } from './space';
import { createDeepBus, type DeepBus } from './deepBus';

export interface AudioEngine {
  readonly ctx: AudioContext | null;
  readonly sfx: AudioNode | null; // one-shots in
  readonly blows?: AudioNode | null; // hits, falls and shots in: held together, then on into the one-shots' (absent where a test casts a fake engine)
  readonly bed: AudioNode | null; // drones and ambience in
  readonly film: AudioNode | null; // what is heard of a film's scenes in (filmTrack.ts): the ambience's level, there while the world's is put by, and past all that is done to the world's
  readonly placed?: AudioNode | null; // 2026-12-28: what a dungeon, a hall or an arena itself sounds of in: the ambience's level, a fuller share of the room's answer than the bed's, and heard on where the land has gone quiet before a horror (docs/PLACE_SOUND.md)
  readonly score: AudioNode | null; // the boss scores in (sanity FX, like the bed)
  readonly music: AudioNode | null; // the title's theme in: the volume setting only, no sanity FX
  readonly speech: AudioNode | null; // what the people and the horrors say in (the voices): the speech setting, and the volume; no sanity FX, no muffle
  readonly hushed: number; // how far the bed has given way (setHush), 0..1: the realm music follows it
  readonly deep?: DeepBus; // 2026-12-30: how the world's sound goes under as a journey takes the world apart, and where the journey's own joins, past that (deepBus.ts; absent as `space` is)
  readonly space?: SpaceBus; // round 80: the room the one-shots are heard in (audio/space.ts; absent until WebAudio runs, and where a test casts a fake engine)
  detune: number; // cents new one-shots start at: the sanity FX's sag and drift
  playing: number; // one-shots sounding now (synth.ts counts them against AUDIO.polyphony)
  setVolume(v: number): void;
  /** The speech setting (0..1): the level of the spoken lines' bus. */
  setSpeech(v: number): void;
  /** The music, effects and ambience settings (0..1), each its bus's level. */
  setLevels(l: Levels): void;
  /** The sanity waveshaper: 0 clean, 1 heavily driven. */
  setDistortion(amount: number): void;
  /** Near death the world's sound dulls (round 23): 0 not at all, 1 as far as AUDIO.muffle goes. Not the title's theme. */
  setMuffle(amount: number): void;
  /** The ambience and drones give way (round 26: the ground goes quiet before a horror): 0 not at all, 1 to almost nothing. Not the title's theme or the boss scores. */
  setHush(amount: number): void;
  /** The world's ambience and drones, what its places sound of, the scores and a journey's own are put by while a film is shown, and come back after it: they go on unheard. */
  setAside(on: boolean): void;
  /** A blow to the head (2026-12-28): the world's high end shut at once by `amount` (0..1), and open again within a second. The spoken lines are not touched. */
  daze(amount: number): void;
  /** Something louder than all else (a shot): the bed, what a place sounds of, the scores and the music give way by `amount` (0..1) for a moment. The one-shots do not, so no warning is lost under it. */
  duck(amount: number): void;
  /** Runs `fn` once WebAudio has started (at once if it has). */
  onStart(fn: (ctx: AudioContext) => void): void;
  /** Starts WebAudio now if it has not (a click or key press also starts it), or wakes it. */
  start(): void;
}

/**
 * The sanity saturation's curve: 0 is clean, 1 squashes loud sounds into grit. Its slope at silence
 * is always 1 and it never exceeds its input, so a failing mind never turns the ambience up (the
 * old soft clip's quiet-signal gain of 1 + 50 × amount did, by over 30 dB; playtest round 5).
 */
export function shaperCurve(amount: number): Float32Array<ArrayBuffer> {
  const g = 1 + 1.5 * amount;
  const curve = new Float32Array(1024);
  for (let i = 0; i < curve.length; i++) {
    const x = (i / (curve.length - 1)) * 2 - 1;
    curve[i] = (1 - amount) * x + (amount * Math.tanh(g * x)) / g;
  }
  return curve;
}

export interface Levels {
  music: number;
  sfx: number;
  ambience: number;
}

interface Graph {
  ctx: AudioContext;
  sfx: GainNode;
  bed: GainNode;
  film: GainNode;
  placed: GainNode;
  score: GainNode;
  music: GainNode;
  speech: GainNode;
  shaper: WaveShaperNode;
  muffle: BiquadFilterNode;
  dazed: BiquadFilterNode;
  under: readonly GainNode[]; // what gives way under a shot: the bed, the places' own sounds and the scores before the shaper, the music after the compressor, and what the room is sent of the bed and of the places
  blows: AudioNode;
  master: GainNode;
  space?: SpaceBus;
  deep?: DeepBus;
}

/** The blows' ceiling: straight to `straight`, then bending, and never past `ceiling` (data/impactMix.ts BLOW_BUS). Its range is four times full scale in. */
export function ceilingCurve(straight: number = BLOW_BUS.straight, ceiling: number = BLOW_BUS.ceiling): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(4097);
  for (let i = 0; i < curve.length; i++) {
    const x = ((i / (curve.length - 1)) * 2 - 1) * CEILING_IN;
    const a = Math.abs(x);
    curve[i] = Math.sign(x) * (a <= straight ? a : straight + (ceiling - straight) * Math.tanh((a - straight) / (ceiling - straight)));
  }
  return curve;
}
const CEILING_IN = 4; // times full scale the curve reads

/** The blows' own bus (data/impactMix.ts BLOW_BUS): a compressor, its automatic make-up gain taken off again, and a soft ceiling. */
export function createBlowBus(ctx: BaseAudioContext, sfx: AudioNode): AudioNode {
  try {
    const hold = ctx.createDynamicsCompressor();
    hold.threshold.value = BLOW_BUS.threshold;
    hold.knee.value = BLOW_BUS.knee;
    hold.ratio.value = BLOW_BUS.ratio;
    hold.attack.value = BLOW_BUS.attack;
    hold.release.value = BLOW_BUS.release;
    const level = ctx.createGain();
    level.gain.value = (10 ** (-BLOW_BUS.makeUp / 20) * BLOW_BUS.drive) / CEILING_IN;
    const roof = ctx.createWaveShaper();
    roof.curve = ceilingCurve();
    roof.oversample = '2x';
    hold.connect(level).connect(roof).connect(sfx);
    return hold;
  } catch {
    return sfx; // no bus of their own: they are heard as every one-shot is
  }
}

function build(volume: number, levels: Levels, speechLevel: number): Graph {
  const ctx = new AudioContext();
  const sfx = ctx.createGain();
  const bed = ctx.createGain();
  const film = ctx.createGain();
  const placed = ctx.createGain();
  const score = ctx.createGain();
  const shaper = ctx.createWaveShaper();
  shaper.curve = shaperCurve(0);
  const muffle = ctx.createBiquadFilter(); // near death (round 23): the world's high end closes...
  muffle.type = 'lowpass';
  muffle.frequency.value = AUDIO.muffle[0];
  muffle.Q.value = 0.5;
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -10;
  limiter.ratio.value = 8;
  const master = ctx.createGain();
  master.gain.value = volume;
  const music = ctx.createGain();
  const speech = ctx.createGain(); // spoken lines join before the compressor, past the sanity shaper and the muffle: a failing mind is still understood
  speech.gain.value = speechLevel * AUDIO.speech;
  const dazed = ctx.createBiquadFilter(); // a blow to the head (2026-12-28): the same, at once and for a moment
  dazed.type = 'lowpass';
  dazed.frequency.value = DAZE.open;
  dazed.Q.value = 0.5;
  const under = Array.from({ length: 4 }, () => ctx.createGain()); // [the bed, the places' own sounds and the scores; the music; what the room is sent of the bed, and of the places]: what gives way under a shot
  sfx.connect(shaper);
  bed.connect(under[0]!);
  placed.connect(under[0]!);
  score.connect(under[0]!);
  under[0]!.connect(shaper);
  const deep = createDeepBus(ctx, limiter, levels.sfx); // 2026-12-30: all of the world goes through it, and under with the world
  shaper.connect(muffle).connect(dazed).connect(deep.world);
  limiter.connect(master).connect(ctx.destination);
  music.connect(under[1]!).connect(master);
  speech.connect(limiter);
  film.connect(limiter); // as the lines do: it is seen with a clear eye (render/film/filmStage.ts), and what still settles in the world (its muffle, a daze, a journey) is none of the film's
  let space: SpaceBus | undefined;
  try {
    space = createSpaceBus(ctx, sfx, bed.connect(under[2]!), shaper); // round 80: the one-shots and a share of the bed are sent into the room the investigator stands in; its answer joins before the shaper
    const send = ctx.createGain(); // (a thing that sounds in a hall is heard in it as a blow is)
    send.gain.value = SPACE.placed;
    placed.connect(under[3]!).connect(send).connect(space.input);
  } catch {
    space = undefined; // no room: the sound is as it was
  }
  const graph = { ctx, sfx, bed, placed, film, score, music, speech, shaper, muffle, dazed, under, blows: createBlowBus(ctx, sfx), master, space };
  setBusLevels(graph, levels);
  return { ...graph, deep };
}

const HUSHED = 0.94; // the share of the bed a full hush takes away
const PLACED_HUSHED = 0.25; // ...and of what the place itself sounds of: the land falls still before a horror, and what is left to hear is its own ground

function setBusLevels(g: Graph, l: Levels, hush = 0, aside = false): void {
  g.deep?.level(aside ? 0 : l.sfx);
  const at = g.ctx.currentTime;
  for (const [node, v] of [[g.music, l.music], [g.score, aside ? 0 : l.music], [g.sfx, l.sfx], [g.film, l.ambience]] as const) node.gain.setTargetAtTime(v, at, 0.05);
  for (const [node, share] of [[g.bed, HUSHED], [g.placed, PLACED_HUSHED]] as const) node.gain.setTargetAtTime(aside ? 0 : l.ambience * (1 - share * hush), at, hush > 0 || aside ? 0.8 : 0.05);
}

export function createAudioEngine(volume: number, levels: Levels = { music: 1, sfx: 1, ambience: 1 }): AudioEngine {
  let speechLevel = 1; // the speech setting, kept for a graph not yet built
  let graph: Graph | null = null;
  let amount = 0;
  let muffled = 0; // how far the world's sound is dulled (setMuffle)
  let hushed = 0; // how far the bed has given way (setHush)
  let aside = false; // the world's own sound is put by (setAside)
  const waiting: ((ctx: AudioContext) => void)[] = [];
  const start = (): void => {
    if (graph) {
      if (graph.ctx.state === 'suspended') void graph.ctx.resume().catch(() => undefined);
      return;
    }
    try {
      graph = build(volume, levels, speechLevel);
      if (aside) setBusLevels(graph, levels, hushed, aside);
    } catch {
      return; // No WebAudio: the game stays silent.
    }
    for (const fn of waiting.splice(0)) fn(graph.ctx);
  };
  addEventListener('pointerdown', start, true);
  addEventListener('keydown', start, true);
  return {
    get ctx() {
      return graph?.ctx ?? null;
    },
    get sfx() {
      return graph?.sfx ?? null;
    },
    get blows() {
      return graph?.blows ?? null;
    },
    get bed() {
      return graph?.bed ?? null;
    },
    get film() {
      return graph?.film ?? null;
    },
    get placed() {
      return graph?.placed ?? null;
    },
    get score() {
      return graph?.score ?? null;
    },
    get music() {
      return graph?.music ?? null;
    },
    get speech() {
      return graph?.speech ?? null;
    },
    get hushed() {
      return aside ? 1 : hushed;
    },
    get space() {
      return graph?.space;
    },
    get deep() {
      return graph?.deep;
    },
    detune: 0,
    playing: 0,
    setSpeech(v) {
      speechLevel = v;
      graph?.speech.gain.setTargetAtTime(v * AUDIO.speech, graph.ctx.currentTime, 0.05);
    },
    setVolume(v) {
      volume = v;
      graph?.master.gain.setTargetAtTime(v, graph.ctx.currentTime, 0.05);
    },
    setLevels(l) {
      levels = { ...l };
      if (graph) setBusLevels(graph, levels, hushed, aside);
    },
    setHush(a) {
      const k = Math.min(1, Math.max(0, a));
      if (!graph || Math.abs(k - hushed) < 0.02) return; // asked every frame: told of a change
      hushed = k;
      setBusLevels(graph, levels, k, aside);
    },
    setAside(on) {
      if (on === aside) return;
      aside = on;
      if (graph) setBusLevels(graph, levels, hushed, aside);
    },
    setDistortion(a) {
      if (!graph || Math.abs(a - amount) <= 0.02) return;
      graph.shaper.curve = shaperCurve(a);
      amount = a;
    },
    setMuffle(a) {
      const k = Math.min(1, Math.max(0, a));
      if (!graph || (Math.abs(k - muffled) < 0.01 && !(k === 0 && muffled !== 0))) return; // asked every frame: the filter is told only of a change
      const [open, shut] = AUDIO.muffle;
      graph.muffle.frequency.setTargetAtTime(open * Math.pow(shut / open, k), graph.ctx.currentTime, 0.4);
      muffled = k;
    },
    daze(a) {
      const k = Math.min(1, Math.max(0, a));
      if (!graph || k <= 0) return;
      const now = graph.ctx.currentTime;
      const f = graph.dazed.frequency;
      f.cancelScheduledValues(now);
      f.setTargetAtTime(DAZE.open * Math.pow(DAZE.shut / DAZE.open, k), now, DAZE.down);
      f.setTargetAtTime(DAZE.open, now + DAZE.hold * k, DAZE.up);
    },
    duck(a) {
      const k = Math.min(1, Math.max(0, a));
      if (!graph || k <= 0) return;
      const now = graph.ctx.currentTime;
      for (const node of graph.under) {
        node.gain.cancelScheduledValues(now);
        node.gain.setTargetAtTime(1 - DUCK.most * k, now, DUCK.down);
        node.gain.setTargetAtTime(1, now + DUCK.hold, DUCK.up);
      }
    },
    onStart(fn) {
      if (graph) fn(graph.ctx);
      else waiting.push(fn);
    },
    start,
  };
}
