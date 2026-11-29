/**
 * What the Brassbound Motor Car says beside its engine (moved out of data/mountSounds.ts on 2026-11-28, where the horse's voice is): the
 * crank and the catch, the stall, a pop of the exhaust as the foot lifts, a gear taken and the brakes. When each is heard is
 * render/audio/carAudio.ts's (data/rideTuning.ts `CAR_CUES`); the engine itself is a loop of firings (render/audio/rideTextures.ts).
 */
import type { Ground } from './mountSounds';
import { noise, tone, type Sound } from './sounds';

/** The car's exhaust easing off at speed: a staggered hollow pop and iron-pipe burble. */
export const EXHAUST_POP: Sound = [
  noise('lowpass', 540, 0.08, 0.52, { to: 160 }),
  tone('sine', 82, 0.13, 0.46, { to: 44 }),
  noise('bandpass', 640, 0.06, 0.34, { at: 0.095, to: 260, q: 1.4 }),
  tone('sine', 68, 0.11, 0.36, { at: 0.1, to: 40 }),
  noise('lowpass', 420, 0.08, 0.26, { at: 0.2, to: 140 }),
  tone('triangle', 56, 0.12, 0.22, { at: 0.205, to: 36, filter: { type: 'lowpass', hz: 220 } }),
];

/** Vintage sliding-mesh gearbox shift: iron dog-clutch engage clunk, brass lever snick and brief throttle transition. */
export function gearShift(up: boolean): Sound {
  return [
    tone('sine', up ? 118 : 132, 0.12, 0.52, { to: up ? 58 : 66 }),
    noise('bandpass', up ? 880 : 1020, 0.075, 0.38, { to: 380, q: 1.6 }),
    noise('lowpass', 520, 0.09, 0.3, { at: 0.055, to: 190 }),
    tone('sawtooth', up ? 76 : 48, 0.2, 0.26, { at: 0.06, to: up ? 46 : 68, filter: { type: 'lowpass', hz: 340, to: 220 } }),
    tone('triangle', 260, 0.055, 0.16, { at: 0.012, to: 170, filter: { type: 'lowpass', hz: 700 } }),
  ];
}

/** Hard braking in the Brassbound Motor Car: ground-aware rubber tyre scrub, mechanical brake band groan and nose-dive thud. */
export function carBrake(ground: Ground): Sound {
  if (ground === 'water') {
    return [
      noise('lowpass', 780, 0.34, 0.56, { to: 260, attack: 0.02 }),
      noise('bandpass', 1350, 0.26, 0.34, { to: 620, q: 0.8, attack: 0.03 }),
      tone('sine', 78, 0.22, 0.36, { to: 42 }),
    ];
  }
  const hard = ground === 'stone' ? 1 : ground === 'road' ? 0.6 : 0;
  return [
    noise('bandpass', 560 + 520 * hard, 0.34, 0.44, { to: 260 + 240 * hard, q: 0.9, attack: 0.025 }),
    noise('lowpass', 420, 0.3, 0.4, { to: 140, attack: 0.02 }),
    tone('triangle', 138, 0.28, 0.24, { to: 82, vibrato: [11, 22], attack: 0.03, filter: { type: 'lowpass', hz: 460 } }), // damped brake band groan
    tone('sine', 74, 0.22, 0.42, { to: 40, at: 0.02 }), // front leaf-spring dive thud
  ];
}

/** The Brassbound Motor Car brought to life: magneto click, three rising compression crank turns, intake cough, and a proud inline-4 catch settling into idle (< 1.25 s). */
export const ENGINE_START: Sound = [
  // Magneto brass switch click
  noise('bandpass', 1650, 0.028, 0.26, { q: 2.2 }),
  // Three rhythmic crank/starter compression turns climbing in pace
  tone('sawtooth', 54, 0.14, 0.34, { at: 0.04, to: 68, filter: { type: 'lowpass', hz: 360 } }),
  noise('bandpass', 880, 0.12, 0.2, { at: 0.04, to: 1050, q: 1.8 }),
  tone('sawtooth', 62, 0.14, 0.38, { at: 0.2, to: 78, filter: { type: 'lowpass', hz: 400 } }),
  noise('bandpass', 960, 0.12, 0.22, { at: 0.2, to: 1150, q: 1.8 }),
  tone('sawtooth', 70, 0.14, 0.42, { at: 0.36, to: 92, filter: { type: 'lowpass', hz: 450 } }),
  // Carburetor cough & rich inline-4 ignition catch settling into warm idle
  noise('bandpass', 560, 0.1, 0.44, { at: 0.5, to: 240, q: 1.1 }),
  tone('sawtooth', 78, 0.58, 0.46, { at: 0.54, to: 42, attack: 0.03, filter: { type: 'lowpass', hz: 540, to: 260 } }),
  tone('sine', 52, 0.62, 0.48, { at: 0.54, to: 28, attack: 0.025 }),
  noise('lowpass', 360, 0.52, 0.4, { at: 0.55, to: 140, attack: 0.03 }),
];
/** ...and cut off: magneto click, two stumbling compression dies, hollow exhaust sigh and a tiny hot-iron manifold tick (< 1.0 s). */
export const ENGINE_STOP: Sound = [
  noise('bandpass', 1550, 0.025, 0.24, { q: 2.2 }),
  tone('sawtooth', 46, 0.48, 0.48, { at: 0.02, to: 22, filter: { type: 'lowpass', hz: 280, to: 110 } }),
  tone('sine', 44, 0.46, 0.44, { at: 0.02, to: 24 }),
  noise('lowpass', 250, 0.42, 0.42, { at: 0.02, to: 75 }),
  // Final compression stumble + hollow exhaust puff
  tone('sawtooth', 32, 0.18, 0.32, { at: 0.26, to: 19, filter: { type: 'lowpass', hz: 190 } }),
  noise('bandpass', 560, 0.08, 0.36, { at: 0.38, to: 210, q: 1.3 }),
  tone('triangle', 1650, 0.04, 0.035, { at: 0.62, to: 1320 }),
];
