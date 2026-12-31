/**
 * The motor car's engine, heard (2026-11-28; made real on 2026-12-23). Four loops of a recorded engine's own explosions at four speeds
 * (data/rideTuning.ts `ENGINE_LOOPS`) are read at the note asked for and crossed between the two nearest it (`engineBlend`), through a throat
 * that opens with the throttle; at a standstill the rate wanders a little, the lope of an old carburettor. Beneath them, for the weight a small
 * microphone lost, is a second engine heard from within, idling and driven (2026-12-31, held.ts; it was a loop of firings drawn in code), through the
 * iron manifold's resonance; it is the whole engine should the four not have come. The low gears whine faintly only when pulling hard. The
 * targets are mountBed.ts's.
 */
import { ENGINE_LOOPS } from '../../data/rideTuning';
import type { Effects } from './effects';
import { holdWhile } from './held';

export interface EngineTargets {
  engine: number;
  /** The firing rate (Hz) and how far its throat is open (Hz). */
  engineHz: number;
  engineOpen: number;
  /** Throttle (0..1). */
  engineLoad: number;
  /** How much the idle wanders (0..1). */
  engineLope: number;
  gearWhine: number;
  gearHz: number;
}

/** Each recorded loop's share at a note of `hz` firings a second: the two it lies between crossed at one loudness, by the ratio between them; the nearest alone past either end. */
export function engineBlend(hz: number): number[] {
  const at = ENGINE_LOOPS.files.map(([, own]) => own);
  const share = at.map(() => 0);
  if (hz <= at[0]!) share[0] = 1;
  else if (hz >= at.at(-1)!) share[at.length - 1] = 1;
  else {
    const k = at.findIndex((own) => own > hz) - 1;
    const u = Math.log(hz / at[k]!) / Math.log(at[k + 1]! / at[k]!);
    [share[k], share[k + 1]] = [Math.cos((u * Math.PI) / 2), Math.sin((u * Math.PI) / 2)];
  }
  return share;
}

/** The engine built in `ctx` into `out`; returns what follows its targets each frame. `recorded` gives a loop's recording once it has loaded, `effects` the held ones. */
export function createCarEngine(ctx: BaseAudioContext, out: AudioNode, recorded: (file: string) => AudioBuffer | null, effects: Effects): (t: EngineTargets) => void {
  const level = ctx.createGain();
  level.gain.value = 0;
  level.connect(out);
  const filter = (type: BiquadFilterType, hz: number, q: number, gain = 0): BiquadFilterNode => {
    const f = ctx.createBiquadFilter();
    [f.type, f.frequency.value, f.Q.value, f.gain.value] = [type, hz, q, gain];
    return f;
  };
  const manifold = filter('peaking', 185, 1.7, 5);
  const throat = filter('lowpass', 360, 0.85);
  const within = ctx.createGain(); // the whole engine, or the weight under the four
  manifold.connect(throat).connect(within).connect(level);
  const inner = ENGINE_LOOPS.within.map(([id, own]) => {
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(manifold);
    return { gain, own, held: holdWhile(ctx, effects, id, gain, { heads: 1 }) };
  });

  const mouth = filter('lowpass', 600, 0.6);
  const real = ctx.createGain();
  real.gain.value = 0;
  mouth.connect(real).connect(level);
  let loops: { src: AudioBufferSourceNode; gain: GainNode; own: number }[] | null = null;
  const start = (): void => { // (all four or none: a car is not to change engines as it takes a gear)
    const buffers = ENGINE_LOOPS.files.map(([file]) => recorded(`amb/${file}`));
    if (buffers.some((b) => !b)) return;
    loops = ENGINE_LOOPS.files.map(([, own], k) => {
      const [s, g] = [ctx.createBufferSource(), ctx.createGain()];
      [s.buffer, s.loop, g.gain.value] = [buffers[k]!, true, 0];
      s.connect(g).connect(mouth);
      s.start(0, Math.random() * buffers[k]!.duration);
      return { src: s, gain: g, own };
    });
  };

  const whineGain = ctx.createGain();
  whineGain.gain.value = 0;
  const soft = filter('lowpass', 1400, 0.7);
  soft.connect(whineGain).connect(level);
  const gears = holdWhile(ctx, effects, 'bed/gears', soft, { heads: 1 });

  let [lope, aim, next, last] = [0, 0, 0, ctx.currentTime];
  return (t) => {
    const at = ctx.currentTime;
    const dt = Math.min(0.25, Math.max(0, at - last));
    last = at;
    if (at >= next) [aim, next] = [Math.random() * 2 - 1, at + 0.22 + 0.5 * Math.random()]; // the idle's wander: a new aim now and then, eased toward
    lope += (aim - lope) * Math.min(1, dt * 4);
    const to = (p: AudioParam, v: number, tau: number): void => void p.setTargetAtTime(v, at, tau);
    to(level.gain, t.engine, 0.14);
    if (!loops && t.engine > 0) start();
    if (loops) {
      const wander = 1 + (0.03 * t.engineLope + 0.01) * lope;
      const share = engineBlend(t.engineHz);
      loops.forEach((l, k) => {
        to(l.gain.gain, share[k]!, 0.09);
        to(l.src.playbackRate, (t.engineHz / l.own) * wander, 0.075);
      });
      to(real.gain, ENGINE_LOOPS.level, 0.3);
      to(within.gain, ENGINE_LOOPS.under, 0.3);
      to(mouth.frequency, t.engineOpen * ENGINE_LOOPS.open * (1 + 0.06 * lope), 0.1);
    }
    const [low, high] = ENGINE_LOOPS.within.map(([, own]) => own) as [number, number];
    const u = Math.min(1, Math.max(0, Math.log(t.engineHz / low) / Math.log(high / low)));
    inner.forEach((l, k) => { // (under way too it wanders: no foot holds a throttle still)
      to(l.gain.gain, k ? Math.sin((u * Math.PI) / 2) : Math.cos((u * Math.PI) / 2), 0.09);
      l.held(t.engine > 0, Math.min(1.6, Math.max(0.7, t.engineHz / l.own)) * (1 + (0.045 * t.engineLope + 0.01) * lope), 0, 0.075);
    });
    to(manifold.frequency, 150 + (t.engineHz - 22) * 1.6, 0.12);
    to(throat.frequency, t.engineOpen * (1 + 0.06 * lope), 0.1);
    to(whineGain.gain, t.gearWhine, 0.14);
    gears(t.gearWhine > 0.0005, 0.8 + 0.7 * Math.min(1, Math.max(0, (t.gearHz - 155) / 255)), 0, 0.1);
  };
}
