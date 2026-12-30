/**
 * The motor car's engine, heard (2026-11-28; it was four oscillators and two steady noises, partials fixed to the note: a drone whose
 * loudness moved half a decibel in a minute, two thirds of it under 150 Hz). Now the loop of firings (rideTextures.ts) is read at the rate
 * the engine's note asks, so each firing is a little different and the four cylinders a little uneven, warmed through a soft
 * saturation, the iron manifold's resonance and a throat that opens with the throttle; the intake breathes in time with the firings
 * (the firings themselves move its gain); at a standstill the rate wanders a little, the lope of an old carburettor; and the low gears
 * whine faintly only when pulling hard. The targets are mountBed.ts's.
 * 2026-12-23: a real one. Four loops of a recorded engine's own explosions at four speeds (data/rideTuning.ts `ENGINE_LOOPS`) are read at
 * the note asked for and crossed between the two nearest it (`engineBlend`), through the same throat, a little wider; the firings made in
 * code stay under them for weight, and are the whole engine until the recordings have loaded.
 */
import { ENGINE_LOOPS } from '../../data/rideTuning';
import { soundOf } from './drawnSounds';
import { RIDE_TEXTURE } from './rideTextures';
import { noiseSource } from './synth';

export interface EngineTargets {
  engine: number;
  /** The firing rate (Hz) and how far its throat is open (Hz). */
  engineHz: number;
  engineOpen: number;
  /** Throttle (0..1): the intake's breath and the throat. */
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

/** Soft asymmetric tanh saturation curve that warms the firings into cast-iron cylinder compression. */
function warmSaturationCurve(): Float32Array<ArrayBuffer> {
  const n = 256;
  const curve = new Float32Array(new ArrayBuffer(n * 4));
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / (n - 1) - 1;
    curve[i] = Math.tanh(x * 2.25 + 0.12 * x * x);
  }
  return curve;
}

/** The engine built in `ctx` into `out`; returns what follows its targets each frame. `recorded` gives a loop's recording once it has loaded. */
export function createCarEngine(ctx: BaseAudioContext, out: AudioNode, recorded: (file: string) => AudioBuffer | null = () => null): (t: EngineTargets) => void {
  const level = ctx.createGain();
  level.gain.value = 0;
  level.connect(out);
  const filter = (type: BiquadFilterType, hz: number, q: number, gain = 0): BiquadFilterNode => {
    const f = ctx.createBiquadFilter();
    [f.type, f.frequency.value, f.Q.value, f.gain.value] = [type, hz, q, gain];
    return f;
  };
  const [firings] = soundOf(`engine:${([1, 2, 3, 4] as const)[Math.floor(Math.random() * 4)]}`); // (one of four drawings: no two sessions' engines alike)
  const buffer = ctx.createBuffer(1, firings.length, RIDE_TEXTURE.rate);
  buffer.copyToChannel(firings, 0);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  src.playbackRate.value = 22 / RIDE_TEXTURE.fire;
  const drive = ctx.createWaveShaper();
  drive.curve = warmSaturationCurve();
  drive.oversample = '2x';
  const into = ctx.createGain();
  into.gain.value = 2.2; // (the texture is at the recordings' level: brought up to where the saturation warms its peaks)
  const manifold = filter('peaking', 185, 1.7, 5);
  const throat = filter('lowpass', 360, 0.85);
  const made = ctx.createGain(); // the code's firings: the whole engine, or the weight under a recorded one
  src.connect(into).connect(drive).connect(manifold).connect(throat).connect(made).connect(level);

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

  const intakeBand = filter('bandpass', 420, 1.4);
  const intake = ctx.createGain();
  intake.gain.value = 0.05;
  const breath = noiseSource(ctx);
  breath.connect(intakeBand).connect(intake).connect(level);
  const pulse = ctx.createGain(); // the firings move the intake's gain: it breathes with them
  pulse.gain.value = 0.4;
  src.connect(pulse).connect(intake.gain);

  const whine = ctx.createOscillator();
  whine.type = 'triangle';
  whine.frequency.value = 180;
  const whineGain = ctx.createGain();
  whineGain.gain.value = 0;
  whine.connect(filter('lowpass', 820, 1.1)).connect(whineGain).connect(level);

  src.start(0, Math.random() * buffer.duration);
  breath.start(0, Math.random() * 1.9);
  whine.start();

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
      to(made.gain, ENGINE_LOOPS.synth, 0.3);
      to(mouth.frequency, t.engineOpen * ENGINE_LOOPS.open * (1 + 0.06 * lope), 0.1);
    }
    to(src.playbackRate, (t.engineHz / RIDE_TEXTURE.fire) * (1 + (0.045 * t.engineLope + 0.01) * lope), 0.075); // (under way too: no foot holds a throttle still)
    to(manifold.frequency, 150 + (t.engineHz - 22) * 1.6, 0.12);
    to(throat.frequency, t.engineOpen * (1 + 0.06 * lope), 0.1);
    to(intake.gain, 0.04 + t.engineLoad * 0.2, 0.12);
    to(pulse.gain, 0.3 + t.engineLoad * 0.9, 0.12);
    to(intakeBand.frequency, 280 + t.engineLoad * 440, 0.14);
    to(whineGain.gain, t.gearWhine, 0.14);
    to(whine.frequency, t.gearHz, 0.1);
  };
}
