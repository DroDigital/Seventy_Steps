/**
 * Pure FX model (no Three.js): sanity, accessibility cap and debug toggles in,
 * per-effect parameters out. Every effect intensifies as sanity falls (spec §2, Phase 0), and so
 * does the audio's detune and distortion (the FX controller's audio half, spec §3A), but for the
 * low resolution and its vertex snap, which hold (playtest round 7: madness warps, it does not
 * coarsen the pixels). Round 22: the warping slows past FX.warpCap of the stress (the picture stayed
 * torn all the way to madness: `warpOf`); what a failing mind does besides is dread's: the edges of
 * sight lose their focus and the stars go wrong (round 23: no darkened edges and no eyes). Round 58: the warp is no longer a steady wobble
 * over the whole screen: it is flow at the edges (the middle holds), a lens that splits the colours outward, a faint second picture, and
 * at the edge of Unmoored now and then a tear, all of it in waves (`surge`, warpWaves.ts) and a ring sent out as a band is lost.
 */

import { AIL_MOVES } from '../data/ailPicture';
import { PRESSURE } from '../data/dreadPicture';
import { WRONG_STARS } from '../data/skyAir';
import type { AfflictionId } from '../data/afflictions';
import { STRUCK_VIEW } from '../data/struckTuning';
import { FX, RENDER, type Ramp } from '../data/tuning';
import type { AilPicture } from './ailPicture';
import { driftAt, ringAt, surgeAt } from './warpWaves';

export const EFFECTS = [
  'pixelate',
  'snap',
  'affine',
  'fog',
  'isolate',
  'quantize',
  'warp',
  'displace',
  'lens',
  'dread',
] as const;
export type EffectId = (typeof EFFECTS)[number];

export interface FxState {
  sanity: number; // 0..100
  cap: number; // 0..1, caps stress for accessibility
  anomalyProximity: number; // 0..1
  enabled: Record<EffectId, boolean>;
  pulse?: number; // 0..1: a band change for the worse, fading (fxController.ts)
  time?: number; // seconds of render time: the waves of the warp run on it (0 if none: a test's)
  pressure?: number; // 0..1 (round 80, pressure.ts): something presses on the mind; the picture's edges and the whispers lean toward madness by it, at any sanity
  daze?: number; // 0..1 (docs/IMPACT.md §4): how far his head swims from a blow on it (struckView.ts)
  ails?: AilPicture; // what ails the investigator, as far as it has his picture (ailPicture.ts, 2027-01-02)
  pulseScale?: number; // 0..1 (round 80): the share of a full band change's ring the pulse is (a sudden large loss sends half of one); 1 if none
}

export interface FxParams {
  stress: number;
  felt: number; // round 80: the stress as the edges of the picture feel it: `stress`, leaned toward madness by the pressure on the mind (never past the cap)
  heard: number; // ...and as the whispers hear it, leaning further (they begin at the Fractured): `stress` when nothing presses
  lowRes: boolean;
  snapPixels: number;
  affine: number;
  fogNear: number;
  fogFar: number;
  fogAmount: number;
  isolate: boolean;
  desaturate: number;
  anomalyProximity: number;
  anomalyStress: number;
  quantize: boolean;
  ditherSpread: number;
  ripple: number;
  chroma: number;
  displace: number;
  ghost: number; // 0..1: how much of a second picture, a little to one side, the mind sees double with (at a surge's height)
  tear: number; // 0..1: how likely the picture is to tear in slices now (the edge of Unmoored, at a surge's height)
  surge: number; // 0..1: how strong this moment of the warp is (warpWaves.ts): the picture swells and lulls
  shock: number; // UV units: how far the ring a band lost sends out of the middle pushes the picture as it passes (FX.shock at most)...
  shockAt: number; // ...and how far it has gone, in picture heights
  blur: number; // low-res pixels the edges blur by
  strange: number; // 0..1: how wrong the stars are
  spin: number; // radians a second the wrong stars spin about the pole (`spinOf`): by the true stress, wild only at the last
  fovBreatheDeg: number;
  skew: number;
  detune: number; // cents
  wobble: number; // cents of drift around the detune
  distortion: number; // 0..1
  shimmer: number; // UV units: how far the hot air about one who burns bends the picture
  swim: number; // UV units: how far its edges swim for one who is poisoned
  lean: number; // how far its uprights lean for one out of his mind
  throb: number; // the share by which it is pressed inward on a beat of a bleeding heart
  sick: number; // 0..1: how sallow its lights are
  pale: number; // 0..1: how far it has paled with the blood lost
  cold: number; // 0..1: how much of its colour the cold has taken
  second: number; // 0..1: how much of a second exposure lies over it (secondSight.ts)
  apart: number; // 0..1: the surge that throws the two apart
  mind: number; // 0..1: how far the creatures slip, a texel or two at a time, and their eyes swell (round 83: the warp's onset; shaders/sprite.ts)
}

/** The FxParams fields each effect drives (the sanity slider moves all but the STEADY ones'). */
export const EFFECT_PARAMS: Record<EffectId, readonly (keyof FxParams)[]> = {
  pixelate: ['lowRes'],
  snap: ['snapPixels'],
  affine: ['affine'],
  fog: ['fogNear', 'fogFar'],
  isolate: ['desaturate', 'anomalyStress'],
  quantize: ['ditherSpread'],
  warp: ['ripple', 'chroma', 'ghost', 'tear', 'shock', 'mind'], // (and what ails him, which no sanity moves: `ails`)
  displace: ['displace'],
  lens: ['fovBreatheDeg', 'skew'],
  dread: ['blur', 'strange', 'spin'],
};

/** The effects that hold at every sanity. */
export const STEADY: readonly EffectId[] = ['pixelate', 'snap'];

const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
const at = (r: Ramp, t: number): number => r[0] + (r[1] - r[0]) * t;
/** What ails him, as far as it moves the picture: within the cap, as all that a failing sight does. */
function ailing(a: AilPicture | undefined, k: number): Pick<FxParams, 'shimmer' | 'swim' | 'lean' | 'throb' | 'sick' | 'pale' | 'cold' | 'second' | 'apart'> & { blur: number; chroma: number; stills: number } {
  const { burn, poison, frost, bleed, delirium } = AIL_MOVES;
  const of = (kind: AfflictionId, surge = 0): number => (a ? a.seen[kind] * (1 - a.wash[kind]) * (1 + surge * a.took[kind]) * k : 0);
  const slow = 0.5 + 0.5 * Math.sin((a?.clock ?? 0) * 0.83); // (a sick man's sight goes out of focus and comes back)
  return {
    shimmer: burn.shimmer * of('burn', burn.takes),
    swim: poison.swim * of('poison', poison.takes),
    lean: delirium.lean * of('delirium', delirium.takes * 0.5),
    throb: bleed.throb * of('bleed', 0.8) * (a?.beat ?? 0),
    sick: poison.sick * of('poison'),
    pale: bleed.pale * of('bleed') * (a?.spent ?? 0),
    cold: frost.cold * of('frost'),
    second: delirium.second * of('delirium'),
    apart: (a?.took.delirium ?? 0) * k,
    blur: poison.blur * of('poison') * (0.35 + 0.65 * slow),
    chroma: delirium.chroma * of('delirium', delirium.takes),
    stills: 1 - frost.stills * of('frost'),
  };
}

const smooth = (a: number, b: number, x: number): number => {
  const k = clamp01((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};

export function allEffectsOn(): Record<EffectId, boolean> {
  return Object.fromEntries(EFFECTS.map((id) => [id, true])) as Record<EffectId, boolean>;
}

/** 0 when lucid, 1 at sanity 0; never above the accessibility cap. */
export function sanityStress(sanity: number, cap: number): number {
  return Math.min(clamp01(1 - sanity / 100), clamp01(cap));
}

/** How far the picture has taken up a failing mind's effects at `stress`: none until FX.calm of it is spent, easing in to the whole at FX.warpCap (round 32). */
export const onsetOf = (stress: number): number => smooth(FX.calm, FX.warpCap, stress);

/** How much the picture warps at `stress`: nothing until FX.calm, then in step with it up to FX.warpCap, past it only FX.warpSlope as fast (round 23). */
export const warpOf = (stress: number): number => onsetOf(stress) * (Math.min(stress, FX.warpCap) + Math.max(0, stress - FX.warpCap) * FX.warpSlope);

/**
 * How fast the wrong stars spin at `stress`, radians a second (2026-11-25): none until WRONG_STARS.from, then doubling for every `halving` of the stress lost,
 * to `most` at sanity 0, so the sky is still in a sound mind, turns slowly in an uneasy one and spins wildly only at the last. The true stress's alone.
 */
export const spinOf = (stress: number): number => {
  const t = clamp01(stress);
  return WRONG_STARS.most * 2 ** ((t - 1) / WRONG_STARS.halving) * smooth(WRONG_STARS.from, WRONG_STARS.from + WRONG_STARS.rise, t);
};

/**
 * The stress leaned toward madness by `pressure` (round 80): `lean` of the way to the whole of it at a pressure of 1, never past the cap. It is what the
 * soft edges (not the stars, which keep to the true stress), the second picture, the swimming of the edges and the lens take (and the whispers, leaning further: `heard`); the fog, the colour, the dither, the vertex displacement and
 * every sound's detune and grit stay on the true stress, so a horror's fight is no harder to read and its music is never made gritty by the approach.
 */
export const leant = (t: number, pressure: number, lean: number, cap: number): number => (pressure > 0 ? Math.min(clamp01(cap), t + lean * clamp01(pressure) * (1 - t)) : t);

export function computeFx(s: FxState): FxParams {
  const t = sanityStress(s.sanity, s.cap);
  const felt = leant(t, s.pressure ?? 0, PRESSURE.lean, s.cap);
  const feltDread = leant(t, s.pressure ?? 0, PRESSURE.leanDread, s.cap);
  const heard = leant(t, s.pressure ?? 0, PRESSURE.leanHeard, s.cap);
  const w = warpOf(t);
  const wf = warpOf(felt); // the warp the edges of the picture show: the true stress's, and more while the mind is pressed
  const seen = t * onsetOf(t); // the stress as the picture shows it: the fog, the colour drained, the hues boosted and the dither wait for it as the warp does
  const on = s.enabled;
  const scale = clamp01(s.pulseScale ?? 1);
  const pulse = clamp01(s.pulse ?? 0) * clamp01(s.cap) * scale;
  const surge = surgeAt(s.time ?? 0, felt);
  const ring = ringAt(clamp01(s.pulse ?? 0));
  const daze = clamp01(s.daze ?? 0) * clamp01(s.cap);
  const swim = STRUCK_VIEW.daze;
  const ails = ailing(on.warp ? s.ails : undefined, clamp01(s.cap));
  return {
    stress: t,
    felt,
    heard,
    lowRes: on.pixelate,
    snapPixels: on.snap ? FX.snapPixels : 0,
    affine: on.affine ? at(FX.affine, w) : 0,
    fogNear: at(FX.fogNear, seen),
    fogFar: at(FX.fogFar, seen),
    fogAmount: on.fog ? 1 : 0,
    isolate: on.isolate,
    desaturate: at(FX.desaturate, seen),
    anomalyProximity: clamp01(s.anomalyProximity),
    anomalyStress: at(FX.anomalyStress, seen),
    quantize: on.quantize,
    ditherSpread: at(FX.ditherSpread, seen),
    ripple: on.warp ? (at(FX.ripple, wf) + FX.pulseRipple * pulse + swim.ripple * daze) * ails.stills : 0, // (the cold stills it)
    chroma: on.warp ? at(FX.chroma, wf) + FX.pulseChroma * pulse + swim.chroma * daze + ails.chroma : 0,
    displace: on.displace ? at(FX.displace, w) : 0,
    ghost: on.warp ? Math.max(at(FX.ghost, wf), swim.ghost * daze) : 0,
    tear: on.warp ? smooth(FX.tearFrom, 1, t) * smooth(0.7, 1, surgeAt(s.time ?? 0, t)) : 0,
    surge,
    shock: on.warp ? ring.strength * clamp01(s.cap) * FX.shock * scale : 0,
    shockAt: ring.radius,
    blur: on.dread ? Math.max(at(FX.blur, smooth(FX.dreadFrom, 1, feltDread)), swim.blur * daze, ails.blur) : 0,
    strange: on.dread ? at(FX.strange, smooth(FX.dreadFrom, 1, t)) : 0, // the stars follow the mind itself, not the pressure on it: a blow at full sanity leaves them be (2026-11-23)
    spin: on.dread ? spinOf(t) : 0, // and so does their spin (2026-11-25)
    fovBreatheDeg: on.lens ? at(FX.fovBreatheDeg, wf) * ails.stills : 0,
    skew: on.lens ? at(FX.skew, wf) : 0,
    detune: at(FX.detune, t),
    wobble: at(FX.wobble, t),
    distortion: at(FX.distortion, t),
    shimmer: ails.shimmer,
    swim: ails.swim,
    lean: ails.lean,
    throb: ails.throb,
    sick: ails.sick,
    pale: ails.pale,
    cold: ails.cold,
    second: ails.second,
    apart: ails.apart,
    mind: on.warp ? onsetOf(t) : 0,
  };
}

/** Camera FOV "breathing" and projection skew at a moment in time: an uneven drift, not a sine, and strongest as the warp surges (round 58). */
export function lensAt(fx: FxParams, time: number, fov: number = RENDER.fovDeg): { fovDeg: number; skew: number } {
  const k = 0.35 + 0.65 * fx.surge;
  return {
    fovDeg: fov + fx.fovBreatheDeg * driftAt(time * FX.breatheHz * 4.3) * k,
    skew: fx.skew * driftAt(time * FX.skewHz * 9, 5) * k,
  };
}

/** 1 when within FX.anomalyNear metres of an anomaly, fading to 0 at FX.anomalyFar. */
export function anomalyProximity(distance: number): number {
  return clamp01(1 - (distance - FX.anomalyNear) / (FX.anomalyFar - FX.anomalyNear));
}
