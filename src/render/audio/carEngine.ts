/**
 * The motor car's engine, heard (2026-11-28; it was four oscillators and two steady noises, partials fixed to the note: a drone whose
 * loudness moved half a decibel in a minute, two thirds of it under 150 Hz). Now the loop of firings (rideTextures.ts) is read at the rate
 * the engine's note asks, so each firing is a little different and the four cylinders a little uneven, warmed through a soft
 * saturation, the iron manifold's resonance and a throat that opens with the throttle; the intake breathes in time with the firings
 * (the firings themselves move its gain); at a standstill the rate wanders a little, the lope of an old carburettor; and the low gears
 * whine faintly only when pulling hard. The targets are mountBed.ts's.
 */

import { RIDE_TEXTURE, engineTexture } from './rideTextures';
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

/** The engine built in `ctx` into `out`; returns what follows its targets each frame. */
export function createCarEngine(ctx: BaseAudioContext, out: AudioNode): (t: EngineTargets) => void {
  const level = ctx.createGain();
  level.gain.value = 0;
  level.connect(out);
  const filter = (type: BiquadFilterType, hz: number, q: number, gain = 0): BiquadFilterNode => {
    const f = ctx.createBiquadFilter();
    [f.type, f.frequency.value, f.Q.value, f.gain.value] = [type, hz, q, gain];
    return f;
  };
  const firings = engineTexture(1 + Math.floor(Math.random() * 4)); // (one of four drawings: no two sessions' engines alike)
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
  src.connect(into).connect(drive).connect(manifold).connect(throat).connect(level);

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
